const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
const getToken = () => typeof window !== 'undefined' ? localStorage.getItem('deploy_token') : null;

async function req(path, opts = {}) {
  const token = getToken();
  const res = await fetch(`${API}${path}`, {
    ...opts,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const auth = {
  login: (email, password) => req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => req('/api/auth/me'),
  logout: () => { localStorage.removeItem('deploy_token'); window.location.href = '/login'; },
};

export const projects = {
  list: () => req('/api/projects'),
  get: (id) => req(`/api/projects/${id}`),
  create: (data) => req('/api/projects', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => req(`/api/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id) => req(`/api/projects/${id}`, { method: 'DELETE' }),
  getEnv: (id) => req(`/api/projects/${id}/env`),
  setEnv: (id, envVars) => req(`/api/projects/${id}/env`, { method: 'PUT', body: JSON.stringify({ envVars }) }),
};

export const deployments = {
  trigger: (projectId, data = {}) => req('/api/deployments/trigger', { method: 'POST', body: JSON.stringify({ projectId, ...data }) }),
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return req(`/api/deployments${qs ? '?' + qs : ''}`);
  },
  get: (id) => req(`/api/deployments/${id}`),
  cancel: (id) => req(`/api/deployments/${id}/cancel`, { method: 'PUT' }),
  stats: () => req('/api/deployments/stats/overview'),
};
