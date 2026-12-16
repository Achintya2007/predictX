import React, { useMemo, useState } from 'react';
import { Plus, Search, Download, Pencil, Trash2, X, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MaintenanceRecord, MaintenanceType } from '../data/maintenance';
import StatCard from '../components/StatCard';
import { getDateStamp, triggerCsvDownload } from '../utils/exportUtils';

const MAINTENANCE_TYPES: MaintenanceType[] = [
  'Preventive',
  'Corrective',
  'Predictive',
  'Calibration',
];

interface FormState {
  machineId: string;
  previousMaintenanceDate: string;
  maintenanceType: MaintenanceType;
  issueDescription: string;
  maintenanceCost: string;
  nextMaintenanceRecommendation: string;
}

const EMPTY_FORM: FormState = {
  machineId: 'MCH-1001',
  previousMaintenanceDate: new Date().toISOString().slice(0, 10),
  maintenanceType: 'Preventive',
  issueDescription: '',
  maintenanceCost: '',
  nextMaintenanceRecommendation: '',
};

export default function Maintenance() {
  const {
    machines,
    maintenanceRecords,
    addMaintenanceRecord,
    updateMaintenanceRecord,
    deleteMaintenanceRecord,
    settings,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | MaintenanceType>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return maintenanceRecords.filter((rec) => {
      if (typeFilter !== 'All' && rec.maintenanceType !== typeFilter) return false;
      if (
        q &&
        !rec.machineId.toLowerCase().includes(q) &&
        !rec.id.toLowerCase().includes(q) &&
        !rec.issueDescription.toLowerCase().includes(q) &&
        !rec.nextMaintenanceRecommendation.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [maintenanceRecords, searchQuery, typeFilter]);

  const summary = useMemo(() => {
    const totalCost = maintenanceRecords.reduce((sum, r) => sum + r.maintenanceCost, 0);
    const correctiveCount = maintenanceRecords.filter(
      (r) => r.maintenanceType === 'Corrective'
    ).length;
    const predictiveCount = maintenanceRecords.filter(
      (r) => r.maintenanceType === 'Predictive'
    ).length;
    return {
      totalRecords: maintenanceRecords.length,
      totalCost,
      correctiveCount,
      predictiveCount,
    };
  }, [maintenanceRecords]);

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      machineId: machines[0]?.id ?? 'MCH-1001',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (record: MaintenanceRecord) => {
    setEditingId(record.id);
    setForm({
      machineId: record.machineId,
      previousMaintenanceDate: record.previousMaintenanceDate,
      maintenanceType: record.maintenanceType,
      issueDescription: record.issueDescription,
      maintenanceCost: String(record.maintenanceCost),
      nextMaintenanceRecommendation: record.nextMaintenanceRecommendation,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.machineId.trim()) {
      setFormError('Please select a Machine ID.');
      return;
    }
    if (!form.previousMaintenanceDate) {
      setFormError('Please specify the maintenance date.');
      return;
    }
    if (form.issueDescription.trim().length < 5) {
      setFormError('Please enter a clear issue description (at least 5 characters).');
      return;
    }
    const costNumber = Number(form.maintenanceCost);
    if (form.maintenanceCost === '' || Number.isNaN(costNumber) || costNumber < 0) {
      setFormError('Maintenance cost must be a valid non-negative number.');
      return;
    }
    if (!form.nextMaintenanceRecommendation.trim()) {
      setFormError('Please enter a next maintenance recommendation.');
      return;
    }

    if (editingId) {
      updateMaintenanceRecord({
        id: editingId,
        machineId: form.machineId,
        previousMaintenanceDate: form.previousMaintenanceDate,
        maintenanceType: form.maintenanceType,
        issueDescription: form.issueDescription.trim(),
        maintenanceCost: Math.round(costNumber * 100) / 100,
        nextMaintenanceRecommendation: form.nextMaintenanceRecommendation.trim(),
      });
    } else {
      addMaintenanceRecord({
        machineId: form.machineId,
        previousMaintenanceDate: form.previousMaintenanceDate,
        maintenanceType: form.maintenanceType,
        issueDescription: form.issueDescription.trim(),
        maintenanceCost: Math.round(costNumber * 100) / 100,
        nextMaintenanceRecommendation: form.nextMaintenanceRecommendation.trim(),
      });
    }

    setModalOpen(false);
    setEditingId(null);
  };

  const handleExportMaintenance = () => {
    triggerCsvDownload(
      `predictx-maintenance-history-${getDateStamp()}.csv`,
      [
        'Record_ID',
        'Machine_ID',
        'Previous_Maintenance_Date',
        'Maintenance_Type',
        'Issue_Description',
        'Maintenance_Cost_USD',
        'Next_Maintenance_Recommendation',
      ],
      filteredRecords.map((r) => [
        r.id,
        r.machineId,
        r.previousMaintenanceDate,
        r.maintenanceType,
        r.issueDescription,
        r.maintenanceCost,
        r.nextMaintenanceRecommendation,
      ])
    );
  };

  const rowPad = settings.compactTables ? 'py-2.5' : 'py-3.5';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Maintenance History
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Log service interventions, track maintenance spend, and schedule next actions (saved in LocalStorage)
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportMaintenance}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Add Record</span>
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Service Records" value={summary.totalRecords} subtext="Persisted locally" />
        <StatCard
          label="Cumulative Cost"
          value={`$${summary.totalCost.toLocaleString()}`}
          tone="accent"
          subtext="Logged parts & labor"
        />
        <StatCard
          label="Predictive Actions"
          value={summary.predictiveCount}
          tone="healthy"
          subtext="Condition-triggered work"
        />
        <StatCard
          label="Corrective Repairs"
          value={summary.correctiveCount}
          tone="warning"
          subtext="Reactive fault fixes"
        />
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Machine ID, record ID, issue, or next step..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-md bg-[var(--bg-surface-subtle)] p-1 overflow-x-auto">
          {(['All', ...MAINTENANCE_TYPES] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`rounded-sm px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                typeFilter === t
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filteredRecords.length === 0 ? (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No maintenance records found
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            Clear your search filters or log a new maintenance entry for your plant equipment.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Log Maintenance Entry</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] border-collapse text-left text-xs">
              <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                <tr className="border-b border-[var(--border-subtle)]">
                  <th className="px-4 py-3 font-medium">Machine ID</th>
                  <th className="px-4 py-3 font-medium">Previous Date</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Issue Description</th>
                  <th className="px-4 py-3 font-medium text-right">Cost</th>
                  <th className="px-4 py-3 font-medium">Next Recommendation</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredRecords.map((rec) => {
                  const typeColor =
                    rec.maintenanceType === 'Corrective'
                      ? 'text-rose-600 dark:text-rose-400'
                      : rec.maintenanceType === 'Predictive'
                      ? 'text-cyan-600 dark:text-cyan-400'
                      : rec.maintenanceType === 'Calibration'
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-emerald-600 dark:text-emerald-400';

                  return (
                    <tr key={rec.id} className="hover:bg-[var(--bg-surface-subtle)]/60 align-top">
                      <td className={`px-4 ${rowPad} whitespace-nowrap`}>
                        <div className="font-mono font-semibold text-cyan-700 dark:text-cyan-400">
                          {rec.machineId}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">
                          {rec.id}
                        </div>
                      </td>
                      <td className={`px-4 ${rowPad} font-mono tabular-nums text-[var(--text-primary)] whitespace-nowrap`}>
                        {rec.previousMaintenanceDate}
                      </td>
                      <td className={`px-4 ${rowPad} font-semibold whitespace-nowrap ${typeColor}`}>
                        {rec.maintenanceType}
                      </td>
                      <td className={`px-4 ${rowPad} text-[var(--text-primary)] max-w-xs leading-relaxed`}>
                        {rec.issueDescription}
                      </td>
                      <td className={`px-4 ${rowPad} text-right font-mono font-semibold tabular-nums text-[var(--text-primary)] whitespace-nowrap`}>
                        ${rec.maintenanceCost.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                      </td>
                      <td className={`px-4 ${rowPad} text-[var(--text-secondary)] max-w-xs leading-relaxed`}>
                        {rec.nextMaintenanceRecommendation}
                      </td>
                      <td className={`px-4 ${rowPad} text-right whitespace-nowrap`}>
                        {confirmDeleteId === rec.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                deleteMaintenanceRecord(rec.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-sm bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-500"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-sm border border-[var(--border-subtle)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(rec)}
                              aria-label={`Edit maintenance record ${rec.id}`}
                              className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(rec.id)}
                              aria-label={`Delete maintenance record ${rec.id}`}
                              className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-rose-500/40 hover:text-rose-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="maintenance-modal-title"
        >
          <div className="w-full max-w-lg rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <h3
                id="maintenance-modal-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                {editingId ? `Edit Maintenance Record (${editingId})` : 'Add Maintenance Record'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-5">
              {formError && (
                <div className="flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Machine ID
                  </label>
                  <select
                    value={form.machineId}
                    onChange={(e) => setForm((f) => ({ ...f, machineId: e.target.value }))}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  >
                    {machines.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.id} — {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Previous Maintenance Date
                  </label>
                  <input
                    type="date"
                    value={form.previousMaintenanceDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, previousMaintenanceDate: e.target.value }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Maintenance Type
                  </label>
                  <select
                    value={form.maintenanceType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        maintenanceType: e.target.value as MaintenanceType,
                      }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  >
                    {MAINTENANCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                    Maintenance Cost (USD)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 650"
                    value={form.maintenanceCost}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, maintenanceCost: e.target.value }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm tabular-nums text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Issue Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Describe the observed issue, replaced parts, or calibration findings..."
                  value={form.issueDescription}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, issueDescription: e.target.value }))
                  }
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Next Maintenance Recommendation
                </label>
                <input
                  type="text"
                  placeholder="e.g. 2027-01-20 · Inspect bearing vibration and replace coolant filter"
                  value={form.nextMaintenanceRecommendation}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      nextMaintenanceRecommendation: e.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-md border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors"
                >
                  {editingId ? 'Save Changes' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
