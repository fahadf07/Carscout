async function request(path, options) {
  let res;
  try {
    res = await fetch(`/api${path}`, options);
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Cannot reach the server. Is the backend running?');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? 'Cannot reach the server. Is the backend running?');
  return data;
}

export const getFacets = () => request('/facets');
export const getVehicles = (query, signal) => request(`/vehicles?${query}`, { signal });
export const getVehicle = (id, signal) => request(`/vehicles/${encodeURIComponent(id)}`, { signal });
export const sendChat = (body) =>
  request('/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
