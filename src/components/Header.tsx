import { Link, useLocation } from 'react-router-dom';
import { Menu, Activity } from 'lucide-react';

interface HeaderProps {
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/machines': 'Machine Monitoring',
  '/prediction': 'Predictive Maintenance',
  '/analytics': 'Health Analytics',
  '/alerts': 'Alerts & Notifications',
  '/maintenance': 'Maintenance History',
  '/model-info': 'Model Information',
  '/settings': 'Settings',
};

export default function Header({ onOpenMobileMenu }: HeaderProps) {
  const location = useLocation();
  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Overview';
  const isPredictionPage = location.pathname === '/prediction';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 sm:px-6 lg:px-8 backdrop-blur-sm">
      {/* Left: Mobile menu button + breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-md p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <Link
            to="/"
            className="hidden sm:inline font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            PredictX
          </Link>
          <span aria-hidden="true" className="hidden sm:inline text-[var(--text-muted)]">
            /
          </span>
          <h1 className="font-semibold text-[var(--text-primary)] truncate whitespace-nowrap">
            {pageTitle}
          </h1>
        </nav>
      </div>

      {/* Right: Single primary contextual action */}
      <div className="flex items-center gap-3 shrink-0">
        {!isPredictionPage && (
          <Link
            to="/prediction"
            className="inline-flex items-center gap-2 rounded-md bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500"
          >
            <Activity className="h-3.5 w-3.5" />
            <span>Run Prediction</span>
          </Link>
        )}
      </div>
    </header>
  );
}
