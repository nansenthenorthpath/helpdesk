import { useSyncExternalStore } from 'react';
import { token } from '../../shared/api-client';
import type { SessionUser } from './auth.api';

const USER_KEY = 'helpdesk.user';
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export function signIn(accessToken: string, user: SessionUser) {
  token.set(accessToken);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  notify();
}

export function signOut() {
  token.clear();
  localStorage.removeItem(USER_KEY);
  notify();
}

export function useSession() {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(USER_KEY));
  return { user: raw ? (JSON.parse(raw) as SessionUser) : null, signOut };
}
