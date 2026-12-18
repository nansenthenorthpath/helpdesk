import { useMutation } from '@tanstack/react-query';
import { ErrorText } from '../../shared/ui';
import { createTicket } from './portal.api';

export function NewTicketPage() {
  const mutation = useMutation({ mutationFn: createTicket });

  return (
    <>
      <h1>Contact support</h1>
      {mutation.data && <p role="status">Ticket {mutation.data.number} created.</p>}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = Object.fromEntries(new FormData(form)) as Parameters<typeof createTicket>[0];
          mutation.mutate(data, { onSuccess: () => form.reset() });
        }}
      >
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Name
          <input name="name" required />
        </label>
        <label>
          Subject
          <input name="subject" required />
        </label>
        <label>
          Message
          <textarea name="message" rows={5} required />
        </label>
        <ErrorText error={mutation.error} />
        <button disabled={mutation.isPending}>Send</button>
      </form>
    </>
  );
}
