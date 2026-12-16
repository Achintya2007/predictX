import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatCard from '../components/StatCard';
import AlertCard from '../components/AlertCard';
import MachineTable from '../components/MachineTable';
import FailureTrendChart, {
  type FleetTrendPoint,
} from '../components/Charts/FailureTrendChart';
import HealthDistributionChart from '../components/Charts/HealthDistributionChart';
import { getDateStamp, triggerCsvDownload } from '../utils/exportUtils';

export default function Dashboard() {
  const { machines, alerts, toggleAcknowledgeAlert, settings } = useApp();
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const total = machines.length;
    const healthy = machines.filter((m) => m.status === 'Healthy').length;
    const warning = machines.filter((m) => m.status === 'Warning').length;
    const highRisk = machines.filter((m) => m.status === 'High Risk').length;
    const avgHealth = Math.round(
      machines.reduce((acc, m) => acc + m.healthScore, 0) / Math.max(1, total)
    );
    return { total, healthy, warning, highRisk, avgHealth };
  }, [machines]);

  const fleetTrends: FleetTrendPoint[] = useMemo(() => {
    const windowDays = 14;
    const sampleHistory = machines[0]?.history.slice(-windowDays) ?? [];
    return sampleHistory.map((point, idx) => {
      let riskSum = 0;
      let healthSum = 0;
      machines.forEach((m) => {
        const slice = m.history.slice(-windowDays);
        const day = slice[idx];
        if (day) {
          riskSum += day.failureProbability;
          healthSum += day.healthScore;
        }
      });
      return {
        label: point.label,
        avgFailureRisk: Math.round(riskSum / Math.max(1, machines.length)),
        avgHealthScore: Math.round(healthSum / Math.max(1, machines.length)),
      };
    });
  }, [machines]);

  const distributionData = useMemo(
    () => [
      { name: 'Healthy', count: stats.healthy, color: '#10b981' },
      { name: 'Attention', count: stats.warning, color: '#f59e0b' },
      { name: 'High Risk', count: stats.highRisk, color: '#f43f5e' },
    ],
    [stats]
  );

  const priorityMachines = useMemo(
    () =>
      machines
        .filter((m) => m.status !== 'Healthy')
        .sort((a, b) => b.failureProbability - a.failureProbability),
    [machines]
  );

  const recentAlerts = useMemo(() => alerts.slice(0, 4), [alerts]);

  const handleExportFleet = () => {
    triggerCsvDownload(
      `predictx-fleet-summary-${getDateStamp()}.csv`,
      [
        'Machine_ID',
        'Machine_Name',
        'Machine_Type',
        'Quality_Grade',
        'Location',
        'Operating_Temp_C',
        'Air_Temp_C',
        'Process_Temp_C',
        'RPM',
        'Torque_Nm',
        'Tool_Wear_min',
        'Health_Score_Pct',
        'Demo_Failure_Risk_Pct',
        'Status',
      ],
      machines.map((m) => [
        m.id,
        m.name,
        m.machineType,
        m.qualityGrade,
        m.location,
        m.temperature,
        m.airTemperature,
        m.processTemperature,
        m.rotationalSpeed,
        m.torque,
        m.toolWear,
        m.healthScore,
        m.failureProbability,
        m.status,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Top heading row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Plant Fleet Overview
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Live demonstration telemetry across {stats.total} industrial machines · Rule-driven risk scoring
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportFleet}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span>Export Fleet CSV</span>
        </button>
      </div>

      {/* 5 KPI Cards */}
      <section aria-label="Key fleet metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Monitored Machines"
          value={stats.total}
          subtext="6 industrial equipment classes"
        />
        <StatCard
          label="Healthy Machines"
          value={stats.healthy}
          subtext={`${Math.round((stats.healthy / Math.max(1, stats.total)) * 100)}% operating nominally`}
          tone="healthy"
        />
        <StatCard
          label="Requiring Attention"
          value={stats.warning}
          subtext="Preventive inspection advised"
          tone="warning"
        />
        <StatCard
          label="High-Risk Machines"
          value={stats.highRisk}
          subtext="Elevated failure probability"
          tone="danger"
        />
        <StatCard
          label="Overall Fleet Health"
          value={`${stats.avgHealth}%`}
          subtext="Composite rule-engine index"
          tone="accent"
        />
      </section>

      {/* Primary Charts Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-8">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Machine Failure Prediction Trends (14 Days)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Fleet average health index vs. rule-based failure risk probability
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-cyan-500" />
                Health Score
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-rose-500" />
                Failure Risk
              </span>
            </div>
          </div>
          <FailureTrendChart data={fleetTrends} height={265} />
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-4">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Machine Health Distribution
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Current fleet segmentation by health state
            </p>
          </div>
          <HealthDistributionChart data={distributionData} height={220} />
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3 text-center">
            <div>
              <p className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {stats.healthy}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Healthy</p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                {stats.warning}
              </p>
              <p className="text-xs text-[var(--text-muted)]">Attention</p>
            </div>
            <div>
              <p className="font-mono text-sm font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                {stats.highRisk}
              </p>
              <p className="text-xs text-[var(--text-muted)]">High Risk</p>
            </div>
          </div>
        </div>
      </section>

      {/* Priority Machines Watchlist */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Priority Equipment Watchlist
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Machines currently flagged as High Risk or Requiring Attention
            </p>
          </div>
          <Link
            to="/machines"
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
          >
            <span>View all {stats.total} machines</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <MachineTable
          machines={priorityMachines}
          onSelectMachine={(m) => navigate(`/machines?machine=${encodeURIComponent(m.id)}`)}
          onPredictMachine={(m) => navigate(`/prediction?machine=${encodeURIComponent(m.id)}`)}
        />
      </section>

      {/* Recent Maintenance Alerts */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Recent Maintenance Alerts
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Latest sensor threshold notifications from the demonstration monitor
            </p>
          </div>
          <Link
            to="/alerts"
            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline whitespace-nowrap"
          >
            <span>Manage all alerts</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {recentAlerts.map((alert) => (
            <AlertCard
              key={alert.id}
              alert={alert}
              onToggleAcknowledge={toggleAcknowledgeAlert}
              highlightCritical={settings.highlightCriticalAlerts}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
