const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

export async function api(path, { method = 'GET', token, body, signal } = {}) {
  const response = await fetch(baseUrl + path, {
    method,
    signal,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(data.errors?.join(' ') || data.message || 'Request failed.'), {
      status: response.status,
    });
  }
  return data;
}
