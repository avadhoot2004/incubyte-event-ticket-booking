import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function MainLayout({ children }) {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-5xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="text-lg font-semibold text-slate-900 tracking-tight">
            Incubyte Event Ticket Booking
          </Link>

          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-4 text-sm">
            {isAuthenticated ? (
              <>
                <Link to="/" className="text-slate-700 hover:text-slate-900 font-medium">
                  Events
                </Link>
                <Link to="/my-bookings" className="text-slate-700 hover:text-slate-900 font-medium">
                  My Bookings
                </Link>
                {user?.role === 'admin' && (
                  <Link to="/admin" className="text-slate-700 hover:text-slate-900 font-medium">
                    Admin
                  </Link>
                )}
                {user?.name && (
                  <span className="text-slate-600 border-l border-slate-200 pl-4">
                    {user.name}
                  </span>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-slate-700 hover:text-slate-900 font-medium">
                  Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-slate-900 px-3 py-1.5 font-medium text-white hover:bg-slate-800"
                >
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
