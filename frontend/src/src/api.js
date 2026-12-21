const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export async function apiRequest(
  path,
  { method = "GET", token, body } = {}
) {
  const headers = {};
  let requestBody;

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body instanceof FormData) {
    requestBody = body;
    // The browser sets the multipart Content-Type and boundary for uploads.
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: requestBody,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}