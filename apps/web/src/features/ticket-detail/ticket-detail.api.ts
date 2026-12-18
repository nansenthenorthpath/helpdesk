import { api } from '../../shared/api-client';
import type { Ticket, TicketPriority, TicketStatus } from '../tickets';

export interface Message {
  id: string;
  authorType: 'CUSTOMER' | 'AGENT' | 'SYSTEM';
  type: 'PUBLIC' | 'INTERNAL';
  body: string;
  createdAt: string;
}

export const getTicket = (ref: string) => api<Ticket & { messages: Message[] }>(`/tickets/${ref}`);

export const addMessage = (ref: string, body: { body: string; type: Message['type'] }) =>
  api<Message>(`/tickets/${ref}/messages`, { method: 'POST', body });

export const changeStatus = (ref: string, status: TicketStatus) =>
  api<Ticket>(`/tickets/${ref}/status`, { method: 'PATCH', body: { status } });

export const changePriority = (ref: string, priority: TicketPriority) =>
  api<Ticket>(`/tickets/${ref}/priority`, { method: 'PATCH', body: { priority } });
