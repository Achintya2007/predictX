import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Download, Activity, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MACHINE_TYPES, type HealthStatus, type MachineRecord } from '../data/machines';
import MachineTable, { getStatusColorClass } from '../components/MachineTable';
import MachineSensorChart from '../components/Charts/MachineSensorChart';
import { formatTemperature, predictMachineFailure } from '../utils/predictionLogic';
import { getDateStamp, triggerCsvDownload } from '../utils/exportUtils';

const STATUS_FILTERS: Array<'All' | HealthStatus> = [
  'All',
  'Healthy',
  'Warning',
  'High Risk',
];

export default function Machines() {
  const { machines, settings } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | HealthStatus>('All');
  const [selectedMachine, setSelectedMachine] = useState<MachineRecord | null>(() => {
    const paramId = searchParams.get('machine');
    return paramId ? machines.find((m) => m.id === paramId) ?? machines[0] : machines[0];
  });
  const [chartMetric, setChartMetric] = useState<'temperature' | 'rpm' | 'torqueWear'>('temperature');

  useEffect(() => {
    const paramId = searchParams.get('machine');
    if (paramId) {
      const match = machines.find((m) => m.id === paramId);
      if (match) setSelectedMachine(match);
    }
  }, [searchParams, machines]);

  const filteredMachines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return machines.filter((m) => {
      if (typeFilter !== 'All' && m.machineType !== typeFilter) return false;
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (
        q &&
        !m.id.toLowerCase().includes(q) &&
        !m.name.toLowerCase().includes(q) &&
        !m.location.toLowerCase().includes(q) &&
        !m.machineType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [machines, searchQuery, typeFilter, statusFilter]);

  const selectedEvaluation = useMemo(() => {
    if (!selectedMachine) return null;
    return predictMachineFailure({
      machineId: selectedMachine.id,
      type: selectedMachine.qualityGrade,
      airTemperature: selectedMachine.airTemperature,
      processTemperature: selectedMachine.processTemperature,
      rotationalSpeed: selectedMachine.rotationalSpeed,
      torque: selectedMachine.torque,
      toolWear: selectedMachine.toolWear,
    });
  }, [selectedMachine]);

  const handleSelectMachine = (machine: MachineRecord) => {
    setSelectedMachine(machine);
    setSearchParams({ machine: machine.id }, { replace: true });
  };

  const handleExportMachines = () => {
    triggerCsvDownload(
      `predictx-machines-${getDateStamp()}.csv`,
      [
        'Machine_ID',
        'Machine_Name',
        'Type',
        'Quality_Grade',
        'Location',
        'Operating_Temp_C',
        'Air_temperature',
        'Process_temperature',
        'Rotational_speed',
        'Torque',
        'Tool_wear',
        'Health_Score',
        'Health_Status',
      ],
      filteredMachines.map((m) => [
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
        m.status,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Machine Monitoring
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Inspect sensor parameters, filter equipment status, and review 30-day telemetry profiles
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportMachines}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span>Export Machines ({filteredMachines.length})</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Search input */}
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Machine ID, name, or bay..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-cyan-500 focus:outline-none"
            />
          </div>

          {/* Machine Type select */}
          <select
            aria-label="Filter by machine type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
          >
            <option value="All">All Machine Types</option>
            {MACHINE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Status segmented filter */}
        <div className="flex items-center gap-1 rounded-md bg-[var(--bg-surface-subtle)] p-1 overflow-x-auto">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Individual Machine Detail Inspection Panel */}
      {selectedMachine && selectedEvaluation && (
        <section
          aria-label="Selected machine telemetry details"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5"
        >
          <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                  {selectedMachine.id}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedMachine.machineType}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedMachine.location}</span>
                <span aria-hidden="true">·</span>
                <span className={getStatusColorClass(selectedMachine.status)}>
                  {selectedMachine.status}
                </span>
              </div>
              <h3 className="mt-1 text-lg font-bold text-[var(--text-primary)]">
                {selectedMachine.name}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Demonstration profile · Last telemetry snapshot {selectedMachine.lastUpdated} ·{' '}
                {selectedMachine.operatingHours.toLocaleString()} cumulative hours
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  navigate(`/prediction?machine=${encodeURIComponent(selectedMachine.id)}`)
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors whitespace-nowrap"
              >
                <Activity className="h-3.5 w-3.5" />
                <span>Evaluate Failure Risk</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedMachine(null)}
                aria-label="Close detail panel"
                className="rounded-md border border-[var(--border-subtle)] p-2 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Live Sensor Readout Grid (flat dividers, no nested cards) */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Operating Temp</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {formatTemperature(selectedMachine.temperature, settings.tempUnit)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Air / Process Temp</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {formatTemperature(selectedMachine.airTemperature, settings.tempUnit)} /{' '}
                {formatTemperature(selectedMachine.processTemperature, settings.tempUnit)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Rotational Speed</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {selectedMachine.rotationalSpeed.toLocaleString()} RPM
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Torque Load</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {selectedMachine.torque.toFixed(1)} Nm
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Tool Wear</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {selectedMachine.toolWear} min
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Rule Risk / Health</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {selectedMachine.failureProbability}% / {selectedMachine.healthScore}%
              </p>
            </div>
          </div>

          {/* 30-day sensor chart with metric selector */}
          <div className="border-t border-[var(--border-subtle)] pt-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-3">
              <div>
                <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                  30-Day Sensor History ({selectedMachine.id})
                </h4>
                <p className="text-xs text-[var(--text-muted)]">
                  Primary risk driver: {selectedEvaluation.primaryFailureMode}
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-md bg-[var(--bg-surface-subtle)] p-1 self-start">
                {(
                  [
                    { id: 'temperature', label: 'Temperatures' },
                    { id: 'rpm', label: 'RPM' },
                    { id: 'torqueWear', label: 'Torque & Wear' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setChartMetric(tab.id)}
                    className={`rounded-sm px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      chartMetric === tab.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <MachineSensorChart history={selectedMachine.history} metric={chartMetric} height={240} />
          </div>
        </section>
      )}

      {/* Main Machines Table */}
      <MachineTable
        machines={filteredMachines}
        selectedId={selectedMachine?.id ?? null}
        onSelectMachine={handleSelectMachine}
        onPredictMachine={(m) => navigate(`/prediction?machine=${encodeURIComponent(m.id)}`)}
      />
    </div>
  );
}
