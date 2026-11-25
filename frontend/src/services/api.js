export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
const TOKEN_KEY = 'roam_auth_token';
const ACCOUNT_KEY = 'roam_account';

export function saveSession(session) {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(session.account));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ACCOUNT_KEY);
}

export function getSavedSession() {
  const token = localStorage.getItem(TOKEN_KEY);
  const rawAccount = localStorage.getItem(ACCOUNT_KEY);
  if (!token || !rawAccount) return null;
  try {
    const account = JSON.parse(rawAccount);
    if (!account?.user_id || !account?.role) throw new Error('Invalid saved session');
    return { token, account };
  } catch {
    clearSession();
    return null;
  }
}

export class ApiError extends Error {
  constructor(body, status) {
    super(body.error || `Request failed (${status}).`);
    this.name = 'ApiError';
    this.status = status;
    this.details = body;
  }
}

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const body = await response.json().catch(() => ({}));
  if (response.status === 401 && token) {
    clearSession();
    window.dispatchEvent(new Event('roam:session-expired'));
  }
  if (!response.ok) throw new ApiError(body, response.status);
  return body;
}

export async function loginAccount(login, password) {
  const session = await apiRequest('/api/auth/login', {
    method: 'POST', body: JSON.stringify({ login, password })
  });
  saveSession(session);
  return session;
}

export async function signupAccount(values) {
  const session = await apiRequest('/api/auth/signup', {
    method: 'POST', body: JSON.stringify(values)
  });
  saveSession(session);
  return session;
}
