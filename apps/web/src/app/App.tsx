import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router';
import { LoginPage, useSession } from '../features/auth';
import { NewTicketPage } from '../features/customer-portal';
import { TicketPage } from '../features/ticket-detail';
import { TicketListPage } from '../features/tickets';

function StaffLayout() {
  const { user, signOut } = useSession();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <>
      <p className="who">
        {user.name} · {user.role} <button onClick={signOut}>Sign out</button>
      </p>
      <Outlet />
    </>
  );
}

export function AppRoutes() {
  return (
    <>
      <nav>
        <strong>Helpdesk</strong>
        <Link to="/">Contact support</Link>
        <Link to="/tickets">Agent desk</Link>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<NewTicketPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<StaffLayout />}>
            <Route path="/tickets" element={<TicketListPage />} />
            <Route path="/tickets/:ref" element={<TicketPage />} />
          </Route>
          <Route path="*" element={<p>Page not found</p>} />
        </Routes>
      </main>
    </>
  );
}

export function App() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
