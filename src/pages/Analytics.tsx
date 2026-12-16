import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';
import { Download } from 'lucide-react';
import { useApp, type DefaultTimeframe } from '../context/AppContext';
import { MACHINE_TYPES } from '../data/machines';
import { formatTemperature } from '../utils/predictionLogic';
import { getDateStamp, triggerCsvDownload } from '../utils/exportUtils';

const TIMEFRAME_DAYS: Record<DefaultTimeframe, number> = {
  '7d': 7,
  '14d': 14,
  '30d': 30,
};

export default function Analytics() {
  const { machines, settings } = useApp();
  const [selectedMachineId, setSelectedMachineId] = useState<string>('ALL');
  const [timeframe, setTimeframe] = useState<DefaultTimeframe>(settings.defaultTimeframe);

  const daysCount = TIMEFRAME_DAYS[timeframe];

  // Build time-series for either a single machine or the fleet average
  const timeSeries = useMemo(() => {
    if (selectedMachineId !== 'ALL') {
      const target = machines.find((m) => m.id === selectedMachineId);
      return target ? target.history.slice(-daysCount) : [];
    }

    const base = machines[0]?.history.slice(-daysCount) ?? [];
    return base.map((point, idx) => {
      let air = 0;
      let proc = 0;
      let temp = 0;
      let rpm = 0;
      let torque = 0;
      let wear = 0;
      let risk = 0;
      let health = 0;

      machines.forEach((m) => {
        const pt = m.history.slice(-daysCount)[idx];
        if (pt) {
          air += pt.airTemperature;
          proc += pt.processTemperature;
          temp += pt.temperature;
          rpm += pt.rotationalSpeed;
          torque += pt.torque;
          wear += pt.toolWear;
          risk += pt.failureProbability;
          health += pt.healthScore;
        }
      });

      const n = Math.max(1, machines.length);
      return {
        date: point.date,
        label: point.label,
        airTemperature: Number((air / n).toFixed(1)),
        processTemperature: Number((proc / n).toFixed(1)),
        temperature: Number((temp / n).toFixed(1)),
        rotationalSpeed: Math.round(rpm / n),
        torque: Number((torque / n).toFixed(1)),
        toolWear: Math.round(wear / n),
        failureProbability: Math.round(risk / n),
        healthScore: Math.round(health / n),
      };
    });
  }, [machines, selectedMachineId, daysCount]);

  // Failure risk distribution across equipment classes
  const riskByMachineType = useMemo(() => {
    return MACHINE_TYPES.map((type) => {
      const group = machines.filter((m) => m.machineType === type);
      const avgRisk = group.length
        ? Math.round(group.reduce((s, m) => s + m.failureProbability, 0) / group.length)
        : 0;
      const highOrWarn = group.filter((m) => m.status !== 'Healthy').length;
      return {
        type: type.replace('Centrifugal ', '').replace('Industrial ', ''),
        fullType: type,
        avgRisk,
        flaggedCount: highOrWarn,
      };
    });
  }, [machines]);

  // Machine health comparison sorted ascending so critical units stand out first
  const healthComparison = useMemo(() => {
    return [...machines]
      .sort((a, b) => a.healthScore - b.healthScore)
      .map((m) => ({
        id: m.id,
        name: m.name,
        healthScore: m.healthScore,
        failureProbability: m.failureProbability,
        color:
          m.status === 'High Risk'
            ? '#f43f5e'
            : m.status === 'Warning'
            ? '#f59e0b'
            : '#06b6d4',
      }));
  }, [machines]);

  const handleExportSeries = () => {
    const scopeLabel = selectedMachineId === 'ALL' ? 'fleet-average' : selectedMachineId;
    triggerCsvDownload(
      `predictx-analytics-${scopeLabel}-${timeframe}-${getDateStamp()}.csv`,
      [
        'Date',
        'Scope',
        'Air_Temp_C',
        'Process_Temp_C',
        'Operating_Temp_C',
        'Rotational_Speed_RPM',
        'Torque_Nm',
        'Tool_Wear_min',
        'Health_Score_Pct',
        'Failure_Risk_Pct',
      ],
      timeSeries.map((pt) => [
        pt.date,
        selectedMachineId === 'ALL' ? 'Fleet Average' : selectedMachineId,
        pt.airTemperature,
        pt.processTemperature,
        pt.temperature,
        pt.rotationalSpeed,
        pt.torque,
        pt.toolWear,
        pt.healthScore,
        pt.failureProbability,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Filters */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Health Analytics
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Historical sensor telemetry, thermal trends, torque load curves, and cross-fleet health comparisons
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Machine selector */}
          <select
            aria-label="Filter analytics by machine"
            value={selectedMachineId}
            onChange={(e) => setSelectedMachineId(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
          >
            <option value="ALL">All Machines (Fleet Average)</option>
            {machines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.id} — {m.name}
              </option>
            ))}
          </select>

          {/* Date range filter */}
          <div className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
            {(['7d', '14d', '30d'] as const).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  timeframe === tf
                    ? 'bg-cyan-600 text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Last {tf.replace('d', ' Days')}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportSeries}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Row 1: Temperature Monitoring & RPM Trends */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Temperature Monitoring
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Operating housing, process core, and ambient bay air temperatures (°C)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="°C" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px', color: '#f8fafc' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Line type="monotone" dataKey="temperature" name="Operating Temp" stroke="#f59e0b" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="processTemperature" name="Process Temp" stroke="#06b6d4" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="airTemperature" name="Air Temp" stroke="#64748b" strokeWidth={1.75} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Rotational Speed (RPM) Trends
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Spindle velocity tracking across the selected {daysCount}-day window
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeries} margin={{ top: 8, right: 12, left: -6, bottom: 0 }}>
                <defs>
                  <linearGradient id="rpmGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px', color: '#f8fafc' }}
                  formatter={(v) => [`${Number(v ?? 0).toLocaleString()} RPM`, 'Rotational Speed']}
                />
                <Area type="monotone" dataKey="rotationalSpeed" stroke="#3b82f6" strokeWidth={2} fill="url(#rpmGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Torque & Tool Wear Analysis + Failure Risk Distribution by Machine Type */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Torque &amp; Tool Wear Analysis
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Mechanical torque load (Nm) correlated with cumulative tool wear (min)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={timeSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} minTickGap={16} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px', color: '#f8fafc' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                <Bar yAxisId="right" dataKey="toolWear" name="Tool Wear (min)" fill="rgba(6, 182, 212, 0.28)" radius={[3, 3, 0, 0]} />
                <Line yAxisId="left" type="monotone" dataKey="torque" name="Torque (Nm)" stroke="#f43f5e" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Failure Risk Distribution by Equipment Class
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Average demonstration failure probability (%) grouped by machine category
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={riskByMachineType} margin={{ top: 8, right: 12, left: -12, bottom: 0 }} barSize={32}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
                <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="%" />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px', color: '#f8fafc' }}
                  formatter={(v) => [`${v ?? 0}%`, 'Avg Risk Probability']}
                />
                <Bar dataKey="avgRisk" radius={[5, 5, 0, 0]}>
                  {riskByMachineType.map((item) => (
                    <Cell
                      key={item.type}
                      fill={item.avgRisk >= 60 ? '#f43f5e' : item.avgRisk >= 35 ? '#f59e0b' : '#3b82f6'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Fleet Machine Health Comparison */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Machine Health Comparison (All {machines.length} Units)
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Sorted from lowest to highest composite health score to highlight maintenance priorities
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={healthComparison}
              margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
              barSize={26}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
              <XAxis dataKey="id" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} unit="%" />
              <Tooltip
                cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px', color: '#f8fafc' }}
                formatter={(v) => [`${v ?? 0}%`, 'Health Score']}
                labelFormatter={(label) => {
                  const found = healthComparison.find((h) => h.id === label);
                  return found ? `${found.id} · ${found.name}` : String(label);
                }}
              />
              <Bar dataKey="healthScore" radius={[5, 5, 0, 0]}>
                {healthComparison.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 4: Historical Sensor Readings Table */}
      <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Historical Sensor Readings ({selectedMachineId === 'ALL' ? 'Fleet Average' : selectedMachineId})
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Daily snapshots from the demonstration dataset over the past {daysCount} days
          </p>
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full min-w-[760px] border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium text-right">Operating Temp</th>
                <th className="px-4 py-3 font-medium text-right">Air Temp</th>
                <th className="px-4 py-3 font-medium text-right">Process Temp</th>
                <th className="px-4 py-3 font-medium text-right">RPM</th>
                <th className="px-4 py-3 font-medium text-right">Torque</th>
                <th className="px-4 py-3 font-medium text-right">Tool Wear</th>
                <th className="px-4 py-3 font-medium text-right">Health / Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
              {[...timeSeries].reverse().map((row) => (
                <tr key={row.date} className="hover:bg-[var(--bg-surface-subtle)]/60">
                  <td className="px-4 py-2.5 text-[var(--text-primary)]">{row.date}</td>
                  <td className="px-4 py-2.5 text-right text-[var(--text-primary)]">
                    {formatTemperature(row.temperature, settings.tempUnit)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[var(--text-secondary)]">
                    {formatTemperature(row.airTemperature, settings.tempUnit)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[var(--text-secondary)]">
                    {formatTemperature(row.processTemperature, settings.tempUnit)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[var(--text-primary)]">
                    {row.rotationalSpeed.toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[var(--text-primary)]">
                    {row.torque.toFixed(1)} Nm
                  </td>
                  <td className="px-4 py-2.5 text-right text-[var(--text-primary)]">
                    {row.toolWear} min
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <span className="text-cyan-600 dark:text-cyan-400">{row.healthScore}%</span>
                    <span className="text-[var(--text-muted)]"> / </span>
                    <span
                      className={
                        row.failureProbability >= 65
                          ? 'text-rose-600 dark:text-rose-400'
                          : row.failureProbability >= 35
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }
                    >
                      {row.failureProbability}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
