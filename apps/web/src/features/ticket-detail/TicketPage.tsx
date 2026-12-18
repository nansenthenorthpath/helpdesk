import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router';
import { ErrorText, Loading } from '../../shared/ui';
import { PRIORITIES, STATUSES, type TicketPriority, type TicketStatus } from '../tickets';
import { addMessage, changePriority, changeStatus, getTicket, type Message } from './ticket-detail.api';

export function TicketPage() {
  const ref = useParams().ref!;
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['ticket', ref] });
  const query = useQuery({ queryKey: ['ticket', ref], queryFn: () => getTicket(ref) });
  const status = useMutation({ mutationFn: (value: TicketStatus) => changeStatus(ref, value), onSuccess: refresh });
  const priority = useMutation({ mutationFn: (value: TicketPriority) => changePriority(ref, value), onSuccess: refresh });
  const [body, setBody] = useState('');
  const [type, setType] = useState<Message['type']>('PUBLIC');
  const reply = useMutation({
    mutationFn: () => addMessage(ref, { body, type }),
    onSuccess: () => {
      setBody('');
      return refresh();
    },
  });

  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorText error={query.error} />;
  const ticket = query.data;

  return (
    <>
      <h1>
        {ticket.number} · {ticket.subject}
      </h1>
      <p className="muted">
        {ticket.customer.name} ({ticket.customer.email}) · {ticket.group.name} · {ticket.assignee?.name ?? 'Unassigned'}
      </p>
      <div className="filters">
        <label>
          Status
          <select value={ticket.status} onChange={(e) => status.mutate(e.target.value as TicketStatus)}>
            {STATUSES.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
        <label>
          Priority
          <select value={ticket.priority} onChange={(e) => priority.mutate(e.target.value as TicketPriority)}>
            {PRIORITIES.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <ErrorText error={status.error ?? priority.error} />

      {ticket.messages.map((message) => (
        <article key={message.id} className={message.type === 'INTERNAL' ? 'message internal' : 'message'}>
          <p className="muted">
            {message.authorType} {message.type === 'INTERNAL' && '· internal note'}
          </p>
          <p>{message.body}</p>
        </article>
      ))}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          reply.mutate();
        }}
      >
        <label>
          Message
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} required />
        </label>
        <label>
          Visibility
          <select value={type} onChange={(e) => setType(e.target.value as Message['type'])}>
            <option value="PUBLIC">Public reply</option>
            <option value="INTERNAL">Internal note</option>
          </select>
        </label>
        <ErrorText error={reply.error} />
        <button disabled={reply.isPending}>Send</button>
      </form>
    </>
  );
}
