import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Cpu,
  Activity,
  BarChart3,
  Bell,
  Wrench,
  BookOpen,
  Settings,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/machines', label: 'Machine Monitoring', icon: Cpu },
  { to: '/prediction', label: 'Predictive Maintenance', icon: Activity },
  { to: '/analytics', label: 'Health Analytics', icon: BarChart3 },
  { to: '/alerts', label: 'Alerts & Notifications', icon: Bell, showCount: true },
  { to: '/maintenance', label: 'Maintenance History', icon: Wrench },
  { to: '/model-info', label: 'Model Information', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { alerts } = useApp();
  const activeAlertCount = alerts.filter(
    (a) => !a.acknowledged && (a.severity === 'Critical' || a.severity === 'Warning')
  ).length;

  const navContent = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)] border-r border-[var(--border-subtle)]">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-cyan-600 text-white font-mono text-sm font-semibold">
            PX
          </div>
          <span className="text-base font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            PredictX
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden rounded-md p-2 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation links */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end, showCount }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `group flex items-center justify-between rounded-md px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive
                        ? 'text-cyan-600 dark:text-cyan-400'
                        : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                    }`}
                  />
                  <span className="truncate whitespace-nowrap">{label}</span>
                </span>
                {showCount && activeAlertCount > 0 && (
                  <span className="font-mono tabular-nums text-xs font-semibold text-amber-600 dark:text-amber-400">
                    {activeAlertCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Quiet demo dataset disclaimer */}
      <div className="border-t border-[var(--border-subtle)] px-5 py-4 text-xs leading-relaxed text-[var(--text-muted)]">
        <p className="font-medium text-[var(--text-secondary)]">Demonstration Mode</p>
        <p className="mt-1">
          Simulated industrial dataset · Rule-based risk logic (local browser storage).
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 max-w-[80vw]">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
