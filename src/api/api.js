const BASE = import.meta.env.VITE_API_URL;

export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const isForm = body instanceof FormData;
  const headers = {};
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });
  const json = await res.json().catch(() => ({}));

  if (res.status === 401 && token) window.dispatchEvent(new Event('auth:expired'));
  if (!res.ok) throw new Error(json.message || 'Request failed');
  return json.data;
}

// for the admin certificate download (returns a blob URL)
export async function apiBlobUrl(path) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
  });
  if (!res.ok) throw new Error('Could not load the file');
  return URL.createObjectURL(await res.blob());
}
