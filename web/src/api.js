async function request(path, options) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `Erro ${res.status}`);
  return res.status === 204 ? null : res.json();
}

const q = (classroom) => `classroom=${encodeURIComponent(classroom)}`;

export const api = {
  listPrograms: (classroom) => request(`/api/programs?${q(classroom)}`),
  getProgram: (classroom, id) => request(`/api/programs/${id}?${q(classroom)}`),
  saveProgram: (classroom, body) => request(`/api/programs?${q(classroom)}`, { method: 'POST', body: JSON.stringify(body) }),
  deleteProgram: (classroom, id) => request(`/api/programs/${id}?${q(classroom)}`, { method: 'DELETE' }),
  hint: (body) => request('/api/ai/hint', { method: 'POST', body: JSON.stringify(body) }),
  places: () => request('/api/places'),
  missions: () => request('/api/missions'),
  listProgress: (classroom) => request(`/api/progress?${q(classroom)}`),
  saveProgress: (classroom, body) => request(`/api/progress?${q(classroom)}`, { method: 'POST', body: JSON.stringify(body) }),
};
