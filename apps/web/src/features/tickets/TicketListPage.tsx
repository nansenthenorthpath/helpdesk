import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { Empty, ErrorText, Loading } from '../../shared/ui';
import { listTickets } from './tickets.api';
import { PRIORITIES, STATUSES } from './tickets.types';

export function TicketListPage() {
  const [filters, setFilters] = useState({ status: '', priority: '', page: 1 });
  const query = useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => listTickets(filters),
    placeholderData: keepPreviousData,
  });
  const pages = query.data ? Math.max(1, Math.ceil(query.data.total / query.data.limit)) : 1;

  return (
    <>
      <h1>Tickets</h1>
      <div className="filters">
        {(
          [
            ['status', 'Status', STATUSES],
            ['priority', 'Priority', PRIORITIES],
          ] as const
        ).map(([key, label, options]) => (
          <label key={key}>
            {label}
            <select value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value, page: 1 })}>
              <option value="">All</option>
              {options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        ))}
      </div>

      {query.isPending && <Loading />}
      <ErrorText error={query.error} />
      {query.data?.items.length === 0 && <Empty text="No tickets" />}
      {!!query.data?.items.length && (
        <>
          <table>
            <thead>
              <tr>
                <th>Number</th>
                <th>Subject</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Assignee</th>
              </tr>
            </thead>
            <tbody>
              {query.data.items.map((ticket) => (
                <tr key={ticket.id}>
                  <td>
                    <Link to={`/tickets/${ticket.number}`}>{ticket.number}</Link>
                  </td>
                  <td>{ticket.subject}</td>
                  <td>{ticket.status}</td>
                  <td>{ticket.priority}</td>
                  <td>{ticket.assignee?.name ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="filters">
            <button disabled={filters.page <= 1} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>
              Previous
            </button>
            <span>
              Page {filters.page} of {pages}
            </span>
            <button disabled={filters.page >= pages} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>
              Next
            </button>
          </div>
        </>
      )}
    </>
  );
}
