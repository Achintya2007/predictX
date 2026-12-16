import { ArrowUpRight, Activity } from 'lucide-react';
import type { MachineRecord } from '../data/machines';
import { formatTemperature } from '../utils/predictionLogic';
import { useApp } from '../context/AppContext';

interface MachineTableProps {
  machines: MachineRecord[];
  selectedId?: string | null;
  onSelectMachine?: (machine: MachineRecord) => void;
  onPredictMachine?: (machine: MachineRecord) => void;
  compactView?: boolean;
}

export function getStatusColorClass(status: MachineRecord['status']): string {
  if (status === 'High Risk') return 'text-rose-600 dark:text-rose-400 font-semibold';
  if (status === 'Warning') return 'text-amber-600 dark:text-amber-400 font-semibold';
  return 'text-emerald-600 dark:text-emerald-400 font-medium';
}

export default function MachineTable({
  machines,
  selectedId,
  onSelectMachine,
  onPredictMachine,
  compactView,
}: MachineTableProps) {
  const { settings } = useApp();
  const isCompact = compactView ?? settings.compactTables;
  const rowPad = isCompact ? 'py-2.5' : 'py-3.5';

  if (machines.length === 0) {
    return (
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
        <p className="text-sm font-medium text-[var(--text-primary)]">
          No machines match your current filters
        </p>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Try clearing the search query or selecting a different machine type or health status.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-xs font-medium text-[var(--text-secondary)]">
              <th className="px-4 py-3">Machine</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Operating Temp</th>
              <th className="px-4 py-3 text-right">Air / Process</th>
              <th className="px-4 py-3 text-right">Speed (RPM)</th>
              <th className="px-4 py-3 text-right">Torque</th>
              <th className="px-4 py-3 text-right">Tool Wear</th>
              <th className="px-4 py-3">Health Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {machines.map((machine) => {
              const isSelected = selectedId === machine.id;
              return (
                <tr
                  key={machine.id}
                  onClick={() => onSelectMachine?.(machine)}
                  className={`transition-colors duration-150 ${
                    onSelectMachine ? 'cursor-pointer' : ''
                  } ${
                    isSelected
                      ? 'bg-cyan-500/8'
                      : 'hover:bg-[var(--bg-surface-subtle)]/70'
                  }`}
                >
                  <td className={`px-4 ${rowPad}`}>
                    <div className="font-mono text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                      {machine.id}
                    </div>
                    <div className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">
                      {machine.name}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {machine.location} · Grade {machine.qualityGrade}
                    </div>
                  </td>
                  <td className={`px-4 ${rowPad} text-xs text-[var(--text-secondary)] whitespace-nowrap`}>
                    {machine.machineType}
                  </td>
                  <td className={`px-4 ${rowPad} text-right font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap`}>
                    {formatTemperature(machine.temperature, settings.tempUnit)}
                  </td>
                  <td className={`px-4 ${rowPad} text-right font-mono text-xs tabular-nums text-[var(--text-secondary)] whitespace-nowrap`}>
                    {formatTemperature(machine.airTemperature, settings.tempUnit)} /{' '}
                    {formatTemperature(machine.processTemperature, settings.tempUnit)}
                  </td>
                  <td className={`px-4 ${rowPad} text-right font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap`}>
                    {machine.rotationalSpeed.toLocaleString()}
                  </td>
                  <td className={`px-4 ${rowPad} text-right font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap`}>
                    {machine.torque.toFixed(1)} Nm
                  </td>
                  <td className={`px-4 ${rowPad} text-right font-mono text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap`}>
                    {machine.toolWear} min
                  </td>
                  <td className={`px-4 ${rowPad} whitespace-nowrap`}>
                    <div className={`text-xs ${getStatusColorClass(machine.status)}`}>
                      {machine.status}
                    </div>
                    <div className="mt-0.5 font-mono text-xs tabular-nums text-[var(--text-muted)]">
                      Health {machine.healthScore}% · Risk {machine.failureProbability}%
                    </div>
                  </td>
                  <td
                    className={`px-4 ${rowPad} text-right whitespace-nowrap`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-2">
                      {onSelectMachine && (
                        <button
                          type="button"
                          onClick={() => onSelectMachine(machine)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        </button>
                      )}
                      {onPredictMachine && (
                        <button
                          type="button"
                          onClick={() => onPredictMachine(machine)}
                          className="inline-flex items-center gap-1 rounded-md bg-cyan-600/12 px-2.5 py-1.5 text-xs font-medium text-cyan-700 dark:text-cyan-300 hover:bg-cyan-600/20 transition-colors whitespace-nowrap"
                        >
                          <Activity className="h-3.5 w-3.5" />
                          <span>Predict</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
