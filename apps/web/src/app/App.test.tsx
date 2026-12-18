import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { MemoryRouter } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AppRoutes } from './App';

const user = { id: 'u1', email: 'agent1@helpdesk.local', name: 'Agent 1', role: 'AGENT' };
const ticket = {
  id: 't1',
  number: 'HD-000001',
  subject: 'Payment failed',
  status: 'OPEN',
  priority: 'NORMAL',
  customer: { email: 'kate@example.com', name: 'Kate' },
  group: { id: 'g1', name: 'Billing' },
  assignee: null,
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());

function open(path: string, signedIn = false) {
  if (signedIn) {
    localStorage.setItem('helpdesk.token', 'jwt');
    localStorage.setItem('helpdesk.user', JSON.stringify(user));
  }
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const page = (items: unknown[]) => HttpResponse.json({ items, total: items.length, page: 1, limit: 20 });

describe('web', () => {
  it('sends the public form and shows the ticket number', async () => {
    let sent: unknown;
    server.use(
      http.post('*/api/v1/tickets', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ number: 'HD-000007' }, { status: 201 });
      }),
    );
    const actor = open('/');
    await actor.type(screen.getByLabelText('Email'), 'kate@example.com');
    await actor.type(screen.getByLabelText('Name'), 'Kate');
    await actor.type(screen.getByLabelText('Subject'), 'Help');
    await actor.type(screen.getByLabelText('Message'), 'Broken');
    await actor.click(screen.getByRole('button', { name: 'Send' }));
    expect((await screen.findByRole('status')).textContent).toContain('HD-000007');
    expect(sent).toEqual({ email: 'kate@example.com', name: 'Kate', subject: 'Help', message: 'Broken' });
  });

  it('redirects a guest to login, signs in and lists tickets', async () => {
    let auth: string | null = null;
    server.use(
      http.post('*/api/v1/auth/login', () => HttpResponse.json({ accessToken: 'jwt', user })),
      http.get('*/api/v1/tickets', ({ request }) => {
        auth = request.headers.get('authorization');
        return page([ticket]);
      }),
    );
    const actor = open('/tickets');
    await actor.type(screen.getByLabelText('Email'), user.email);
    await actor.type(screen.getByLabelText('Password'), 'password123');
    await actor.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('HD-000001')).toBeTruthy();
    expect(auth).toBe('Bearer jwt');
  });

  it('signs in with one click on a demo account', async () => {
    let sent: unknown;
    server.use(
      http.post('*/api/v1/auth/login', async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ accessToken: 'jwt', user });
      }),
      http.get('*/api/v1/tickets', () => page([ticket])),
    );
    const actor = open('/login');
    await actor.click(screen.getByRole('button', { name: 'Sign in as lead' }));
    expect(await screen.findByText('HD-000001')).toBeTruthy();
    expect(sent).toEqual({ email: 'demo.lead@helpdesk.local', password: 'password123' });
  });

  it('shows the empty state', async () => {
    server.use(http.get('*/api/v1/tickets', () => page([])));
    open('/tickets', true);
    expect(await screen.findByText('No tickets')).toBeTruthy();
  });

  it('shows the server error message', async () => {
    server.use(http.get('*/api/v1/tickets', () => HttpResponse.json({ code: 'X', message: 'Server is down' }, { status: 500 })));
    open('/tickets', true);
    expect((await screen.findByRole('alert')).textContent).toBe('Server is down');
  });

  it('keeps the typed reply when sending fails and reports an invalid transition', async () => {
    server.use(
      http.get('*/api/v1/tickets/HD-000001', () => HttpResponse.json({ ...ticket, messages: [] })),
      http.post('*/api/v1/tickets/HD-000001/messages', () => HttpResponse.json({ message: 'Conflict' }, { status: 409 })),
      http.patch('*/api/v1/tickets/HD-000001/status', () =>
        HttpResponse.json({ message: 'Invalid transition' }, { status: 409 }),
      ),
    );
    const actor = open('/tickets/HD-000001', true);
    const input = await screen.findByLabelText('Message');
    await actor.type(input, 'my reply');
    await actor.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Conflict')).toBeTruthy();
    expect((input as HTMLTextAreaElement).value).toBe('my reply');
    await actor.selectOptions(screen.getByLabelText('Status'), 'CLOSED');
    expect(await screen.findByText('Invalid transition')).toBeTruthy();
  });
});
