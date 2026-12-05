import { AlertTriangle, Loader2, Inbox } from 'lucide-react';

// One component for loading, empty and error states, so every page looks consistent.
export default function StateBox({ loading, error, empty, message, onRetry, action }) {
  if (loading) {
    return (
      <div className="state-box" role="status" aria-live="polite">
        <Loader2 size={22} className="spin" aria-hidden="true" />
        <p>{message || 'Loading...'}</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="state-box state-error" role="alert">
        <AlertTriangle size={22} aria-hidden="true" />
        <p>{error}</p>
        {onRetry && <button type="button" className="btn btn--secondary" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  if (empty) {
    return (
      <div className="state-box">
        <Inbox size={22} aria-hidden="true" />
        <p>{message || 'Nothing here yet.'}</p>
        {action}
      </div>
    );
  }
  return null;
}
