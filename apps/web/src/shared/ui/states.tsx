export const Loading = () => <p className="muted">Loading…</p>;

export const Empty = ({ text }: { text: string }) => <p className="muted">{text}</p>;

export const ErrorText = ({ error }: { error: Error | null }) =>
  error ? (
    <p role="alert" className="error">
      {error.message}
    </p>
  ) : null;
