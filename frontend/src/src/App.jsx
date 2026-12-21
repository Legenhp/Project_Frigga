import { useEffect, useState } from "react";
import FilesAndFolders from "./FilesAndFolders.jsx";
import "./App.css";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

function idOf(value) {
  if (value && typeof value === "object") {
    return String(value._id || "");
  }
  return value ? String(value) : "";
}

function getFolderPath(folderId, folders) {
  const names = [];
  let currentId = String(folderId || "");
  let steps = 0;

  while (currentId && steps < folders.length) {
    const folder = folders.find((item) => String(item._id) === currentId);
    if (!folder) break;

    names.unshift(folder.name);
    currentId = idOf(folder.parentFolderId);
    steps += 1;
  }

  return names.join(" → ");
}

function SearchSuggestions({ token, notes, searchText }) {
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const search = searchText.trim().toLowerCase();

  useEffect(() => {
    let cancelled = false;

    if (!search) {
      setLoading(false);
      setError("");
      return undefined;
    }

    setLoading(true);
    setError("");

    const timer = window.setTimeout(async () => {
      try {
        const [savedFolders, savedFiles] = await Promise.all([
          request("/api/folders", { token }),
          request("/api/files", { token }),
        ]);

        if (!cancelled) {
          setFolders(savedFolders);
          setFiles(savedFiles);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [search, token]);

  if (!search) return null;

  const noteResults = notes
    .filter((note) => {
      const title = String(note.title || "").toLowerCase();
      const content = String(note.content || "").toLowerCase();
      return title.includes(search) || content.includes(search);
    })
    .map((note) => {
      const folderId = idOf(note.folderId);
      const folderPath = folderId ? getFolderPath(folderId, folders) : "";
      const path = folderPath
        ? `${folderPath} → Notes → ${note.title}`
        : `Notes → ${note.title}`;

      return {
        id: `note-${note._id}`,
        type: "Note",
        path,
      };
    });

  const fileResults = files
    .filter((file) =>
      String(file.originalName || file.name || "")
        .toLowerCase()
        .includes(search)
    )
    .map((file) => {
      const folderId = idOf(file.folderId);
      const folderPath = folderId ? getFolderPath(folderId, folders) : "";
      const name = file.originalName || file.name || "Unnamed file";

      return {
        id: `file-${file._id}`,
        type: "File",
        path: folderPath ? `${folderPath} → ${name}` : `Root folder → ${name}`,
      };
    });

  const folderResults = folders
    .filter((folder) =>
      String(folder.name || "")
        .toLowerCase()
        .includes(search)
    )
    .map((folder) => ({
      id: `folder-${folder._id}`,
      type: "Folder",
      path: getFolderPath(folder._id, folders),
    }));

  const results = [...noteResults, ...fileResults, ...folderResults].slice(0, 10);

  return (
    <div className="search-suggestions" aria-live="polite">
      {loading ? (
        <p>Searching...</p>
      ) : error ? (
        <p>Search failed: {error}</p>
      ) : results.length === 0 ? (
        <p>No files or notes found.</p>
      ) : (
        <ul>
          {results.map((result) => (
            <li key={result.id}>
              <span className="suggestion-type">{result.type}</span>
              <span className="suggestion-path">{result.path}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [searchText, setSearchText] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const search = searchText.trim().toLowerCase();
  const visibleNotes = notes.filter((note) => {
    const noteTitle = String(note.title || "").toLowerCase();
    const noteContent = String(note.content || "").toLowerCase();
    return noteTitle.includes(search) || noteContent.includes(search);
  });

  async function handleAuth(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    const cleanEmail = email.trim();

    try {
      if (mode === "register") {
        await request("/api/auth/register", {
          method: "POST",
          body: { name: name.trim(), email: cleanEmail, password },
        });
      }

      const result = await request("/api/auth/login", {
        method: "POST",
        body: { email: cleanEmail, password },
      });

      setToken(result.token);
      setMessage("Signed in.");

      const savedNotes = await request("/api/notes", {
        token: result.token,
      });
      setNotes(savedNotes);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAddNote(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    try {
      const note = await request("/api/notes", {
        method: "POST",
        token,
        body: { title: title.trim(), content },
      });

      setNotes((currentNotes) => [note, ...currentNotes]);
      setTitle("");
      setContent("");
      setSearchText("");
      setMessage("Note created.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteNote(note) {
    if (!window.confirm(`Delete the note "${note.title}"?`)) return;

    setError("");
    setMessage("");
    setBusy(true);

    try {
      await request(`/api/notes/${note._id}`, {
        method: "DELETE",
        token,
      });

      setNotes((currentNotes) =>
        currentNotes.filter((item) => item._id !== note._id)
      );
      setMessage("Note deleted.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    setToken("");
    setNotes([]);
    setPassword("");
    setSearchText("");
    setMessage("");
    setError("");
    setMode("login");
  }

  return (
    <main className="app">
      <header className="app-header">
        <p className="eyebrow">FRIGGA · API TEST</p>
        <h1>Your notes, in one place.</h1>
        <p>Save notes and organize your files into folders.</p>
      </header>

      {error && <p className="notice error">{error}</p>}
      {message && <p className="notice success">{message}</p>}

      {!token ? (
        <section className="panel">
          <div className="tabs">
            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => setMode("register")}
            >
              Register
            </button>
            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
            >
              Log in
            </button>
          </div>

          <form onSubmit={handleAuth} className="form">
            {mode === "register" && (
              <label>
                Name
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </label>
            )}

            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                required
              />
            </label>

            <button className="primary" disabled={busy}>
              {busy
                ? "Please wait..."
                : mode === "register"
                  ? "Create account"
                  : "Log in"}
            </button>
          </form>
        </section>
      ) : (
        <>
          <section className="global-search">
            <label htmlFor="search-all">
              Search your notes, files, and folders
            </label>
            <input
              id="search-all"
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Type a note, file, or folder name..."
            />
            <SearchSuggestions
              token={token}
              notes={notes}
              searchText={searchText}
            />
          </section>

          <section className="panel">
            <div className="notes-heading">
              <div>
                <h2>Create a note</h2>
                <p>Signed in as {email.trim()}</p>
              </div>
              <button type="button" onClick={handleLogout}>
                Log out
              </button>
            </div>

            <form onSubmit={handleAddNote} className="form">
              <label>
                Title
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                />
              </label>

              <label>
                Content
                <textarea
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  rows={4}
                />
              </label>

              <button className="primary" disabled={busy}>
                {busy ? "Please wait..." : "Create note"}
              </button>
            </form>
          </section>

          <section className="notes-list" aria-live="polite">
            <h2>Notes</h2>
            {visibleNotes.length === 0 ? (
              <p>
                {search
                  ? "No notes match your search."
                  : "No notes yet. Create one above."}
              </p>
            ) : (
              visibleNotes.map((note) => (
                <article className="note" key={note._id}>
                  <div className="note-heading">
                    <h3>{note.title}</h3>
                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => handleDeleteNote(note)}
                      disabled={busy}
                    >
                      Delete
                    </button>
                  </div>
                  <p>{note.content || "No content"}</p>
                </article>
              ))
            )}
          </section>

          <FilesAndFolders token={token} searchText={searchText} />
        </>
      )}
    </main>
  );
}