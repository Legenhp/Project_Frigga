import { useEffect, useState } from "react";
import { apiRequest } from "./api";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

const PREVIEW_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
];

function idOf(value) {
  if (value && typeof value === "object") {
    return String(value._id || "");
  }
  return value ? String(value) : "";
}

function fileName(file) {
  return file.originalName || file.name || "Unnamed file";
}

async function fetchFileBlob(path, token) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return response.blob();
}

function buildTree(folders, files, search, parentId = "") {
  return folders
    .filter((folder) => idOf(folder.parentFolderId) === parentId)
    .map((folder) => {
      const folderId = String(folder._id);
      const folderMatches = String(folder.name || "")
        .toLowerCase()
        .includes(search);

      const visibleFiles = files.filter(
        (file) =>
          idOf(file.folderId) === folderId &&
          (!search ||
            folderMatches ||
            fileName(file).toLowerCase().includes(search))
      );

      const children = buildTree(folders, files, search, folderId);

      if (
        search &&
        !folderMatches &&
        visibleFiles.length === 0 &&
        children.length === 0
      ) {
        return null;
      }

      return { ...folder, visibleFiles, children };
    })
    .filter(Boolean);
}

function FileList({ files, onView, onDownload, onDelete, busyAction }) {
  return (
    <ul className="item-list">
      {files.map((file) => {
        const canPreview = PREVIEW_TYPES.includes(file.mimeType);

        return (
          <li key={file._id}>
            <div className="file-details">
              <span>{fileName(file)}</span>
              <small>{(file.size / (1024 * 1024)).toFixed(1)} MB</small>
            </div>

            <div className="file-actions">
              {canPreview && (
                <button
                  type="button"
                  className="file-action"
                  disabled={Boolean(busyAction)}
                  onClick={() => onView(file)}
                >
                  {busyAction === `view:${file._id}` ? "Loading..." : "View"}
                </button>
              )}

              <button
                type="button"
                className="file-action"
                disabled={Boolean(busyAction)}
                onClick={() => onDownload(file)}
              >
                {busyAction === `download:${file._id}`
                  ? "Loading..."
                  : "Download"}
              </button>

              <button
                type="button"
                className="file-action delete-button"
                disabled={Boolean(busyAction)}
                onClick={() => onDelete(file)}
              >
                {busyAction === `delete:${file._id}`
                  ? "Deleting..."
                  : "Delete"}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function FolderTreeNode({
  folder,
  depth,
  search,
  expandedFolders,
  toggleFolder,
  selectFolder,
  selectedFolder,
  onDeleteFolder,
  busyAction,
}) {
  const folderId = String(folder._id);
  const expanded = Boolean(search) || expandedFolders.has(folderId);

  return (
    <li>
      <div
        className={`tree-row ${
          selectedFolder === folderId ? "selected" : ""
        }`}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
      >
        <button
          type="button"
          className="tree-toggle"
          aria-label={expanded ? "Collapse folder" : "Expand folder"}
          aria-expanded={expanded}
          onClick={() => {
            toggleFolder(folderId);
            selectFolder(folderId);
          }}
        >
          {expanded ? "▾" : "▸"}
        </button>

        <button
          type="button"
          className="tree-name"
          onClick={() => selectFolder(folderId)}
        >
          📁 {folder.name}
        </button>

        <button
          type="button"
          className="tree-delete"
          title={`Delete ${folder.name}`}
          aria-label={`Delete folder ${folder.name}`}
          disabled={Boolean(busyAction)}
          onClick={() => onDeleteFolder(folder)}
        >
          Delete
        </button>
      </div>

      {expanded && (
        <ul className="tree-list">
          {folder.children.map((child) => (
            <FolderTreeNode
              key={child._id}
              folder={child}
              depth={depth + 1}
              search={search}
              expandedFolders={expandedFolders}
              toggleFolder={toggleFolder}
              selectFolder={selectFolder}
              selectedFolder={selectedFolder}
              onDeleteFolder={onDeleteFolder}
              busyAction={busyAction}
            />
          ))}

          {folder.visibleFiles.map((file) => (
            <li
              className="tree-file"
              key={file._id}
              style={{ paddingLeft: `${30 + depth * 16}px` }}
            >
              📄 {fileName(file)}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function FilesAndFolders({ token, searchText = "" }) {
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [folderName, setFolderName] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("");
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadItems() {
      try {
        const [savedFolders, savedFiles] = await Promise.all([
          apiRequest("/api/folders", { token }),
          apiRequest("/api/files", { token }),
        ]);

        if (active) {
          setFolders(savedFolders);
          setFiles(savedFiles);
        }
      } catch (err) {
        if (active) setError(err.message);
      }
    }

    loadItems();

    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const search = searchText.trim().toLowerCase();
  const tree = buildTree(folders, files, search);

  const rootFiles = files.filter(
    (file) =>
      !idOf(file.folderId) &&
      (!search || fileName(file).toLowerCase().includes(search))
  );

  const selectedFolderName =
    folders.find((folder) => String(folder._id) === selectedFolder)?.name ||
    "Root folder";

  const visibleFiles = files.filter(
    (file) =>
      idOf(file.folderId) === selectedFolder &&
      (!search || fileName(file).toLowerCase().includes(search))
  );

  function toggleFolder(folderId) {
    setExpandedFolders((current) => {
      const next = new Set(current);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  }

  async function handleCreateFolder(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);

    try {
      const parentFolder = selectedFolder;

      const folder = await apiRequest("/api/folders", {
        method: "POST",
        token,
        body: {
          name: folderName.trim(),
          parentFolderId: parentFolder || null,
        },
      });

      setFolders((current) => [...current, folder]);

      if (parentFolder) {
        setExpandedFolders((current) => new Set(current).add(parentFolder));
      }

      setSelectedFolder(String(folder._id));
      setFolderName("");
      setMessage("Folder created.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteFolder(folder) {
    if (
      !window.confirm(
        `Delete folder "${folder.name}"? Only empty folders can be deleted.`
      )
    ) {
      return;
    }

    setError("");
    setMessage("");
    setBusyAction(`delete-folder:${folder._id}`);

    try {
      await apiRequest(`/api/folders/${folder._id}`, {
        method: "DELETE",
        token,
      });

      setFolders((current) =>
        current.filter((item) => String(item._id) !== String(folder._id))
      );

      setExpandedFolders((current) => {
        const next = new Set(current);
        next.delete(String(folder._id));
        return next;
      });

      if (selectedFolder === String(folder._id)) {
        setSelectedFolder(idOf(folder.parentFolderId));
      }

      setMessage("Folder deleted.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction("");
    }
  }

  async function handleUpload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    if (selectedFolder) {
      formData.set("folderId", selectedFolder);
    }

    setError("");
    setMessage("");
    setBusy(true);

    try {
      const uploadedFile = await apiRequest("/api/files/upload", {
        method: "POST",
        token,
        body: formData,
      });

      setFiles((current) => [uploadedFile, ...current]);
      form.reset();
      setMessage("File uploaded.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleView(file) {
    setError("");
    setMessage("");
    setBusyAction(`view:${file._id}`);

    try {
      const blob = await fetchFileBlob(
        `/api/files/${file._id}/preview`,
        token
      );
      const url = URL.createObjectURL(blob);

      setPreview({
        url,
        name: fileName(file),
        mimeType: file.mimeType,
        text: file.mimeType === "text/plain" ? await blob.text() : "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction("");
    }
  }

  async function handleDownload(file) {
    setError("");
    setMessage("");
    setBusyAction(`download:${file._id}`);

    try {
      const blob = await fetchFileBlob(
        `/api/files/${file._id}/download`,
        token
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = fileName(file);
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction("");
    }
  }

  async function handleDeleteFile(file) {
    if (!window.confirm(`Permanently delete "${fileName(file)}"?`)) return;

    setError("");
    setMessage("");
    setBusyAction(`delete:${file._id}`);

    try {
      await apiRequest(`/api/files/${file._id}`, {
        method: "DELETE",
        token,
      });

      setFiles((current) =>
        current.filter((item) => String(item._id) !== String(file._id))
      );
      setMessage("File deleted.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyAction("");
    }
  }

  return (
    <section className="file-workspace">
      <aside className="file-sidebar">
        <h2>Explorer</h2>

        <form onSubmit={handleCreateFolder} className="folder-create">
          <input
            value={folderName}
            onChange={(event) => setFolderName(event.target.value)}
            placeholder="New folder name"
            aria-label="New folder name"
            required
          />
          <button type="submit" disabled={busy} title="Create folder">
            +
          </button>
        </form>

        <ul className="tree-list">
          <li>
            <div
              className={`tree-row ${selectedFolder === "" ? "selected" : ""}`}
            >
              <span className="tree-toggle">▾</span>
              <button
                type="button"
                className="tree-name"
                onClick={() => setSelectedFolder("")}
              >
                📁 Root folder
              </button>
            </div>

            <ul className="tree-list">
              {rootFiles.map((file) => (
                <li className="tree-file" key={file._id}>
                  📄 {fileName(file)}
                </li>
              ))}

              {tree.map((folder) => (
                <FolderTreeNode
                  key={folder._id}
                  folder={folder}
                  depth={0}
                  search={search}
                  expandedFolders={expandedFolders}
                  toggleFolder={toggleFolder}
                  selectFolder={setSelectedFolder}
                  selectedFolder={selectedFolder}
                  onDeleteFolder={handleDeleteFolder}
                  busyAction={busyAction}
                />
              ))}

              {search && rootFiles.length === 0 && tree.length === 0 && (
                <li className="tree-empty">
                  No matching files or folders.
                </li>
              )}
            </ul>
          </li>
        </ul>
      </aside>

      <div className="file-content">
        {error && <p className="notice error">{error}</p>}
        {message && <p className="notice success">{message}</p>}

        <div className="file-content-heading">
          <h2>{selectedFolderName}</h2>
          <p>Upload destination: {selectedFolderName}</p>
        </div>

        <form onSubmit={handleUpload} className="upload-form">
          <label>
            Choose a PDF or file (up to 20 MB)
            <input
              type="file"
              name="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.docx"
              required
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Please wait..." : "Upload file"}
          </button>
        </form>

        <h3>Files in {selectedFolderName}</h3>

        {visibleFiles.length === 0 ? (
          <p>
            {search
              ? "No matching files in this folder."
              : "This folder is empty."}
          </p>
        ) : (
          <FileList
            files={visibleFiles}
            onView={handleView}
            onDownload={handleDownload}
            onDelete={handleDeleteFile}
            busyAction={busyAction}
          />
        )}
      </div>

      {preview && (
        <div
          className="preview-backdrop"
          onClick={() => setPreview(null)}
          role="presentation"
        >
          <section
            className="preview-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`Preview ${preview.name}`}
            onClick={(event) => event.stopPropagation()}
          >
            <header className="preview-header">
              <h2>{preview.name}</h2>
              <button type="button" onClick={() => setPreview(null)}>
                Close
              </button>
            </header>

            {preview.mimeType.startsWith("image/") ? (
              <img src={preview.url} alt={preview.name} />
            ) : preview.mimeType === "text/plain" ? (
              <pre>{preview.text}</pre>
            ) : (
              <iframe src={preview.url} title={preview.name} />
            )}
          </section>
        </div>
      )}
    </section>
  );
}