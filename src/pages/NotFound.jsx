import { Link } from 'react-router-dom';
import Icon from '../components/Icon';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas p-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-brand/15 bg-brand/10 text-brand">
        <Icon name="search_off" size="26px" />
      </div>
      <h1 className="text-xl text-text">Page not found</h1>
      <p className="text-sm text-text-muted">The page you are looking for does not exist.</p>
      <Link to="/" className="btn-primary mt-2">Go home</Link>
    </main>
  );
}
