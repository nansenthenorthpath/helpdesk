import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { ErrorText } from '../../shared/ui';
import { login } from './auth.api';
import { signIn } from './auth.store';

const DEMO_ROLES = ['admin', 'lead', 'agent'];
const DEMO_PASSWORD = 'password123';

export function LoginPage() {
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: login,
    onSuccess: ({ accessToken, user }) => {
      signIn(accessToken, user);
      navigate('/tickets');
    },
  });

  return (
    <>
      <h1>Sign in</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          mutation.mutate({ email: String(data.get('email')), password: String(data.get('password')) });
        }}
      >
        <label>
          Email
          <input name="email" type="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" required />
        </label>
        <ErrorText error={mutation.error} />
        <button disabled={mutation.isPending}>Sign in</button>
      </form>
      <p className="muted">Demo accounts</p>
      <div className="filters">
        {DEMO_ROLES.map((role) => (
          <button
            key={role}
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ email: `demo.${role}@helpdesk.local`, password: DEMO_PASSWORD })}
          >
            Sign in as {role}
          </button>
        ))}
      </div>
    </>
  );
}
