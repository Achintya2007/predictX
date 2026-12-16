import { useState } from 'react';
import { RotateCcw, Check } from 'lucide-react';
import {
  useApp,
  type DefaultTimeframe,
  type TempUnit,
  type ThemeMode,
} from '../context/AppContext';

export default function Settings() {
  const { settings, updateSettings, resetDemoData } = useApp();
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleReset = () => {
    resetDemoData();
    setConfirmReset(false);
    setResetDone(true);
    window.setTimeout(() => setResetDone(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Settings
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Configure workspace theme, telemetry display units, notification filters, and local storage
        </p>
      </div>

      {/* 1. Theme Preferences */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Theme Preferences</h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Choose the surface palette for your control room environment
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(
            [
              {
                id: 'navy',
                title: 'Dark Navy',
                desc: 'Deep industrial navy canvas with cyan & electric blue accents',
                swatch: 'bg-[#090e1a] border-[#1f2b3e]',
              },
              {
                id: 'charcoal',
                title: 'Charcoal Slate',
                desc: 'Neutral dark charcoal surfaces optimized for long monitoring shifts',
                swatch: 'bg-[#0d1015] border-[#28303f]',
              },
              {
                id: 'light',
                title: 'Light Industrial',
                desc: 'High-legibility daylight workspace with crisp slate dividers',
                swatch: 'bg-[#f8fafc] border-[#cbd5e1]',
              },
            ] as Array<{ id: ThemeMode; title: string; desc: string; swatch: string }>
          ).map((option) => {
            const active = settings.theme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => updateSettings({ theme: option.id })}
                className={`text-left rounded-md border p-4 transition-colors ${
                  active
                    ? 'border-cyan-500 bg-cyan-500/8'
                    : 'border-[var(--border-subtle)] hover:bg-[var(--bg-surface-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {option.title}
                  </span>
                  <span className={`h-4 w-4 rounded-xs border ${option.swatch}`} />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {option.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Dashboard Preferences */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Dashboard Preferences
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Customize temperature units, analytics windows, and table spacing
          </p>
        </div>

        <div className="space-y-4 divide-y divide-[var(--border-subtle)]">
          {/* Temperature Unit */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Temperature Unit</p>
              <p className="text-xs text-[var(--text-muted)]">
                Displayed across Machine Monitoring and Health Analytics tables
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-md bg-[var(--bg-surface-subtle)] p-1 self-start">
              {(['C', 'K'] as TempUnit[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => updateSettings({ tempUnit: u })}
                  className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.tempUnit === u
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {u === 'C' ? 'Celsius (°C)' : 'Kelvin (K)'}
                </button>
              ))}
            </div>
          </div>

          {/* Default Analytics Timeframe */}
          <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Default Analytics Timeframe
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Initial historical window loaded on the Health Analytics page
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-md bg-[var(--bg-surface-subtle)] p-1 self-start">
              {(['7d', '14d', '30d'] as DefaultTimeframe[]).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => updateSettings({ defaultTimeframe: tf })}
                  className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.defaultTimeframe === tf
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tf.replace('d', ' Days')}
                </button>
              ))}
            </div>
          </div>

          {/* Compact Table Density */}
          <div className="flex items-center justify-between gap-4 pt-4">
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">Compact Table Rows</p>
              <p className="text-xs text-[var(--text-muted)]">
                Reduce vertical padding in Machine Monitoring and Maintenance History tables
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.compactTables}
              onClick={() => updateSettings({ compactTables: !settings.compactTables })}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                settings.compactTables ? 'bg-cyan-600' : 'bg-slate-600/50'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.compactTables ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* 3. Notification Settings */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Notification Settings
          </h3>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Control how alert severities are highlighted and displayed
          </p>
        </div>

        <div className="space-y-4 divide-y divide-[var(--border-subtle)]">
          {[
            {
              key: 'highlightCriticalAlerts' as const,
              title: 'Highlight Unacknowledged Critical Alerts',
              desc: 'Emphasize unreviewed critical machine alerts with a subtle crimson border',
            },
            {
              key: 'warningThresholdAlerts' as const,
              title: 'Include Warning Threshold Alerts in Default Feed',
              desc: 'Show medium-severity sensor drift notices on the Alerts & Notifications page',
            },
            {
              key: 'showNormalLogsByDefault' as const,
              title: 'Show Normal Verification Logs by Default',
              desc: 'Display routine nominal status confirmations alongside active alerts',
            },
          ].map((item, idx) => (
            <div
              key={item.key}
              className={`flex items-center justify-between gap-4 ${idx > 0 ? 'pt-4' : ''}`}
            >
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">{item.title}</p>
                <p className="text-xs text-[var(--text-muted)]">{item.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings[item.key]}
                onClick={() => updateSettings({ [item.key]: !settings[item.key] })}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  settings[item.key] ? 'bg-cyan-600' : 'bg-slate-600/50'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    settings[item.key] ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Local Data & Application Info */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Local Browser Storage
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              Reset maintenance records, alert acknowledgements, prediction logs, and preferences to defaults
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {resetDone && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" />
                <span>Restored</span>
              </span>
            )}
            {confirmReset ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                <span>Reset Demo Data</span>
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Application Information
          </h3>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[var(--text-muted)]">Platform</dt>
              <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                PredictX — Industrial Predictive Maintenance Platform
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Architecture</dt>
              <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                Frontend-only React + Vite + Tailwind CSS + Recharts
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Prediction Engine</dt>
              <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                Isolated Rule-Driven Demonstration Module (Ready for ML REST API)
              </dd>
            </div>
            <div>
              <dt className="text-[var(--text-muted)]">Data Persistence</dt>
              <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                Browser LocalStorage (Zero Backend / No External Database)
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
