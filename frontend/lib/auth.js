'use client';

export function getUser() {
  if (typeof window === 'undefined') return null;
  const u = localStorage.getItem('user');
  try { return u ? JSON.parse(u) : null; } catch { return null; }
}

export function setAuth(user) {
  localStorage.setItem('user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('user');
}

export function isAdmin() {
  const u = getUser();
  return u?.role === 'admin';
}
