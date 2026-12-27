const API_URL = import.meta.env.VITE_APP_RUNNING_SCHEDULER_API_URL;
if (!API_URL)
  throw new Error("API URL is required, are you missing a .env file?");

export const apiUrl = (path) => `${API_URL}${path}`;

// Sends a request to the backend and returns the parsed JSON response.
// body: object (sent as JSON) or FormData
export const request = async (path, { method = "GET", body, signal } = {}) => {
  const isForm = body instanceof FormData;
  const res = await fetch(apiUrl(path), {
    method,
    signal,
    credentials: "include",
    headers: body && !isForm ? { "Content-Type": "application/json" } : {},
    body: isForm ? body : body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data;
};

// list, get, create, update and remove for one resource of the API
export const createResource = (path) => ({
  list: () => request(path),
  get: (id) => request(`${path}/${id}`),
  create: (values, signal) =>
    request(path, { method: "POST", body: values, signal }),
  update: (id, values, signal) =>
    request(`${path}/${id}`, { method: "PATCH", body: values, signal }),
  remove: (id) => request(`${path}/${id}`, { method: "DELETE" }),
});
