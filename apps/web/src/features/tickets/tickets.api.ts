import { api } from '../../shared/api-client';
import type { Ticket } from './tickets.types';

export const listTickets = (params: { status: string; priority: string; page: number }) => {
  const query = new URLSearchParams({ page: String(params.page), limit: '20' });
  if (params.status) query.set('status', params.status);
  if (params.priority) query.set('priority', params.priority);
  return api<{ items: Ticket[]; total: number; page: number; limit: number }>(`/tickets?${query}`);
};
