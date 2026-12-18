import { api } from '../../shared/api-client';

export const createTicket = (body: { email: string; name: string; subject: string; message: string }) =>
  api<{ number: string }>('/tickets', { method: 'POST', body });
