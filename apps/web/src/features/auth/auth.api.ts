import { api } from '../../shared/api-client';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: 'AGENT' | 'LEAD' | 'ADMIN';
}

export const login = (body: { email: string; password: string }) =>
  api<{ accessToken: string; user: SessionUser }>('/auth/login', { method: 'POST', body });
