import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  Upload,
  Download,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  predictBatchRecords,
  predictMachineFailure,
  type PredictionResult,
  type RiskLevel,
  type SensorInput,
} from '../utils/predictionLogic';
import {
  buildSampleSensorCsv,
  parseAndValidateSensorCsv,
  REQUIRED_CSV_COLUMNS,
  type CsvParseResult,
} from '../utils/csvUtils';
import {
  getDateStamp,
  triggerCsvDownload,
  triggerRawCsvDownload,
} from '../utils/exportUtils';

function riskTextClass(level: RiskLevel): string {
  if (level === 'High') return 'text-rose-600 dark:text-rose-400';
  if (level === 'Medium') return 'text-amber-600 dark:text-amber-400';
  return 'text-emerald-600 dark:text-emerald-400';
}

function riskBarClass(level: RiskLevel): string {
  if (level === 'High') return 'bg-rose-500';
  if (level === 'Medium') return 'bg-amber-500';
  return 'bg-emerald-500';
}

export default function Prediction() {
  const { machines, recentPredictions, addPredictionHistory, clearPredictionHistory } =
    useApp();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mode, setMode] = useState<'manual' | 'csv'>('manual');

  // Manual form state
  const [selectedMachineId, setSelectedMachineId] = useState<string>(
    () => searchParams.get('machine') ?? machines[0]?.id ?? 'MCH-1001'
  );
  const [formState, setFormState] = useState<SensorInput>(() => {
    const paramId = searchParams.get('machine');
    const found =
      (paramId ? machines.find((m) => m.id === paramId) : machines[0]) ?? machines[0];
    return {
      machineId: found.id,
      type: found.qualityGrade,
      airTemperature: found.airTemperature,
      processTemperature: found.processTemperature,
      rotationalSpeed: found.rotationalSpeed,
      torque: found.torque,
      toolWear: found.toolWear,
    };
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isPredicting, setIsPredicting] = useState(false);
  const [manualResult, setManualResult] = useState<PredictionResult | null>(() =>
    predictMachineFailure({
      machineId: machines[0].id,
      type: machines[0].qualityGrade,
      airTemperature: machines[0].airTemperature,
      processTemperature: machines[0].processTemperature,
      rotationalSpeed: machines[0].rotationalSpeed,
      torque: machines[0].torque,
      toolWear: machines[0].toolWear,
    })
  );

  // CSV batch state
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvParseResult, setCsvParseResult] = useState<CsvParseResult | null>(null);
  const [batchResults, setBatchResults] = useState<PredictionResult[]>([]);
  const [isBatchRunning, setIsBatchRunning] = useState(false);

  // Sync if navigated from Dashboard or Machines with ?machine=ID
  useEffect(() => {
    const paramId = searchParams.get('machine');
    if (paramId) {
      const match = machines.find((m) => m.id === paramId);
      if (match) {
        setMode('manual');
        setSelectedMachineId(match.id);
        const input: SensorInput = {
          machineId: match.id,
          type: match.qualityGrade,
          airTemperature: match.airTemperature,
          processTemperature: match.processTemperature,
          rotationalSpeed: match.rotationalSpeed,
          torque: match.torque,
          toolWear: match.toolWear,
        };
        setFormState(input);
        setManualResult(predictMachineFailure(input));
      }
    }
  }, [searchParams, machines]);

  const handleSelectMachine = (machineId: string) => {
    setSelectedMachineId(machineId);
    setFormError(null);
    if (machineId === 'CUSTOM') {
      setFormState((prev) => ({ ...prev, machineId: 'CUSTOM-01' }));
      return;
    }
    const found = machines.find((m) => m.id === machineId);
    if (found) {
      setFormState({
        machineId: found.id,
        type: found.qualityGrade,
        airTemperature: found.airTemperature,
        processTemperature: found.processTemperature,
        rotationalSpeed: found.rotationalSpeed,
        torque: found.torque,
        toolWear: found.toolWear,
      });
    }
  };

  const applySamplePreset = (preset: 'low' | 'medium' | 'high') => {
    setFormError(null);
    if (preset === 'low') {
      setFormState({
        machineId: formState.machineId || 'MCH-1001',
        type: 'H',
        airTemperature: 24.8,
        processTemperature: 35.4,
        rotationalSpeed: 1680,
        torque: 36.5,
        toolWear: 52,
      });
    } else if (preset === 'medium') {
      setFormState({
        machineId: formState.machineId || 'MCH-1005',
        type: 'M',
        airTemperature: 29.6,
        processTemperature: 41.8,
        rotationalSpeed: 1310,
        torque: 56.4,
        toolWear: 186,
      });
    } else {
      setFormState({
        machineId: formState.machineId || 'MCH-1003',
        type: 'L',
        airTemperature: 32.8,
        processTemperature: 46.9,
        rotationalSpeed: 1165,
        torque: 69.2,
        toolWear: 226,
      });
    }
  };

  const handleManualPredict = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formState.machineId.trim()) {
      setFormError('Please enter a Machine ID before running a prediction.');
      return;
    }
    const numericFields = [
      { label: 'Air Temperature', val: formState.airTemperature, min: -40, max: 450 },
      { label: 'Process Temperature', val: formState.processTemperature, min: -20, max: 500 },
      { label: 'Rotational Speed', val: formState.rotationalSpeed, min: 0, max: 10000 },
      { label: 'Torque', val: formState.torque, min: 0, max: 500 },
      { label: 'Tool Wear', val: formState.toolWear, min: 0, max: 1000 },
    ];
    for (const f of numericFields) {
      if (Number.isNaN(f.val) || f.val < f.min || f.val > f.max) {
        setFormError(`${f.label} must be a valid number between ${f.min} and ${f.max}.`);
        return;
      }
    }

    setIsPredicting(true);
    window.setTimeout(() => {
      const result = predictMachineFailure(formState);
      setManualResult(result);
      addPredictionHistory(result);
      setIsPredicting(false);
    }, 280);
  };

  const handleExportSingleReport = () => {
    if (!manualResult) return;
    triggerCsvDownload(
      `predictx-demo-prediction-${manualResult.machineId}-${getDateStamp()}.csv`,
      [
        'Machine_ID',
        'Type',
        'Failure_Probability_Pct',
        'Risk_Level',
        'Predicted_Status',
        'Primary_Failure_Mode',
        'Air_Temp_C',
        'Process_Temp_C',
        'Temp_Diff_C',
        'Power_Watts',
        'Top_Parameter',
        'Recommendations',
        'Methodology_Note',
      ],
      [
        [
          manualResult.machineId,
          manualResult.type,
          manualResult.failureProbability,
          manualResult.riskLevel,
          manualResult.predictedStatus,
          manualResult.primaryFailureMode,
          manualResult.normalizedAirTempC,
          manualResult.normalizedProcessTempC,
          manualResult.tempDifferentialC,
          manualResult.calculatedPowerWatts,
          manualResult.contributions[0]?.parameter ?? '',
          manualResult.recommendations.join(' | '),
          manualResult.methodologyLabel,
        ],
      ]
    );
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBatchResults([]);
    setCsvFileName(file.name);

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setCsvParseResult({
        valid: false,
        records: [],
        missingColumns: [],
        rowErrors: [],
        totalRows: 0,
        fileError: 'Invalid file format. Please upload a .csv file.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseAndValidateSensorCsv(text);
      setCsvParseResult(parsed);
    };
    reader.onerror = () => {
      setCsvParseResult({
        valid: false,
        records: [],
        missingColumns: [],
        rowErrors: [],
        totalRows: 0,
        fileError: 'Could not read the selected file. Please try again.',
      });
    };
    reader.readAsText(file);
  };

  const handleRunBatchPredictions = () => {
    if (!csvParseResult || csvParseResult.records.length === 0) return;
    setIsBatchRunning(true);
    window.setTimeout(() => {
      const results = predictBatchRecords(csvParseResult.records);
      setBatchResults(results);
      if (results.length > 0) {
        // Store top highest-risk record in history for quick reference
        const highest = [...results].sort(
          (a, b) => b.failureProbability - a.failureProbability
        )[0];
        addPredictionHistory(highest);
      }
      setIsBatchRunning(false);
    }, 350);
  };

  const handleExportBatchReport = () => {
    if (batchResults.length === 0) return;
    triggerCsvDownload(
      `predictx-batch-predictions-${getDateStamp()}.csv`,
      [
        'Machine_ID',
        'Type',
        'Air_Temp_C',
        'Process_Temp_C',
        'Power_Watts',
        'Failure_Probability_Pct',
        'Risk_Level',
        'Predicted_Status',
        'Primary_Failure_Mode',
        'Primary_Contributing_Parameter',
        'Primary_Recommendation',
        'Engine_Type',
      ],
      batchResults.map((r) => [
        r.machineId,
        r.type,
        r.normalizedAirTempC,
        r.normalizedProcessTempC,
        r.calculatedPowerWatts,
        r.failureProbability,
        r.riskLevel,
        r.predictedStatus,
        r.primaryFailureMode,
        r.contributions[0]?.parameter ?? '',
        r.recommendations[0] ?? '',
        r.methodologyLabel,
      ])
    );
  };

  const batchSummary = useMemo(() => {
    const high = batchResults.filter((r) => r.riskLevel === 'High').length;
    const medium = batchResults.filter((r) => r.riskLevel === 'Medium').length;
    const low = batchResults.filter((r) => r.riskLevel === 'Low').length;
    return { total: batchResults.length, high, medium, low };
  }, [batchResults]);

  return (
    <div className="space-y-6">
      {/* Page Header & Mode Switch */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            Predictive Maintenance
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Evaluate single machine telemetry or run batch CSV sensor datasets through the rule engine
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 self-start">
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`rounded-sm px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'manual'
                ? 'bg-cyan-600 text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Manual Sensor Input
          </button>
          <button
            type="button"
            onClick={() => setMode('csv')}
            className={`rounded-sm px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              mode === 'csv'
                ? 'bg-cyan-600 text-white'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            CSV Batch Upload
          </button>
        </div>
      </div>

      {/* Explicit Demonstration Notice */}
      <div className="flex items-start gap-3 rounded-lg border border-cyan-500/30 bg-cyan-500/[0.06] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600 dark:text-cyan-400" />
        <p>
          <strong className="font-semibold text-[var(--text-primary)]">
            Demonstration Prediction Engine (Rule-Driven Logic):
          </strong>{' '}
          Outputs below are computed using transparent physical threshold rules in{' '}
          <span className="font-mono text-[var(--text-primary)]">predictionLogic.ts</span> for
          portfolio demonstration. They are not predictions from a trained machine learning model.
          The module is isolated so a Scikit-learn Random Forest or XGBoost REST API can be wired
          in later without changing this UI.
        </p>
      </div>

      {/* MODE 1: MANUAL SENSOR ENTRY */}
      {mode === 'manual' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: Sensor Input Form */}
          <form
            onSubmit={handleManualPredict}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5 xl:col-span-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Sensor Input Parameters
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Select a monitored machine or adjust values manually
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applySamplePreset('low')}
                  className="rounded-sm border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:bg-[var(--bg-surface-subtle)]"
                >
                  Low Preset
                </button>
                <button
                  type="button"
                  onClick={() => applySamplePreset('medium')}
                  className="rounded-sm border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:bg-[var(--bg-surface-subtle)]"
                >
                  Med Preset
                </button>
                <button
                  type="button"
                  onClick={() => applySamplePreset('high')}
                  className="rounded-sm border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-[var(--bg-surface-subtle)]"
                >
                  High Preset
                </button>
              </div>
            </div>

            {formError && (
              <div className="flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-4">
              {/* Machine Selector */}
              <div>
                <label
                  htmlFor="machine-select"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Load From Monitored Machine
                </label>
                <select
                  id="machine-select"
                  value={selectedMachineId}
                  onChange={(e) => handleSelectMachine(e.target.value)}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                >
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id} — {m.name} ({m.status})
                    </option>
                  ))}
                  <option value="CUSTOM">Custom Machine Entry</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="input-machine-id"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Machine ID
                  </label>
                  <input
                    id="input-machine-id"
                    type="text"
                    value={formState.machineId}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, machineId: e.target.value }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="input-type"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Quality / Load Grade (Type)
                  </label>
                  <select
                    id="input-type"
                    value={formState.type}
                    onChange={(e) => setFormState((s) => ({ ...s, type: e.target.value }))}
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  >
                    <option value="L">L — Low Quality Variant (Stricter Overstrain)</option>
                    <option value="M">M — Medium Quality Variant</option>
                    <option value="H">H — High Quality Variant</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="input-air-temp"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Air Temperature (°C or K)
                  </label>
                  <input
                    id="input-air-temp"
                    type="number"
                    step="0.1"
                    value={formState.airTemperature}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        airTemperature: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm tabular-nums text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="input-proc-temp"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Process Temperature (°C or K)
                  </label>
                  <input
                    id="input-proc-temp"
                    type="number"
                    step="0.1"
                    value={formState.processTemperature}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        processTemperature: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm tabular-nums text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="input-rpm"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Speed (RPM)
                  </label>
                  <input
                    id="input-rpm"
                    type="number"
                    step="10"
                    value={formState.rotationalSpeed}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        rotationalSpeed: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm tabular-nums text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="input-torque"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Torque (Nm)
                  </label>
                  <input
                    id="input-torque"
                    type="number"
                    step="0.1"
                    value={formState.torque}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, torque: parseFloat(e.target.value) }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm tabular-nums text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="input-wear"
                    className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                  >
                    Tool Wear (min)
                  </label>
                  <input
                    id="input-wear"
                    type="number"
                    step="1"
                    value={formState.toolWear}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, toolWear: parseFloat(e.target.value) }))
                    }
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm tabular-nums text-[var(--text-primary)] focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPredicting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-500 disabled:opacity-60 transition-colors"
            >
              {isPredicting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Evaluating Sensor Rules...</span>
                </>
              ) : (
                <>
                  <Activity className="h-4 w-4" />
                  <span>Predict Failure</span>
                </>
              )}
            </button>
          </form>

          {/* Right: Prediction Result Output */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5 xl:col-span-7">
            {manualResult ? (
              <>
                <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-medium text-[var(--text-muted)]">
                      Demonstration Result · {manualResult.methodologyLabel}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-[var(--text-primary)]">
                      {manualResult.predictedStatus}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      Unit <span className="font-mono font-semibold">{manualResult.machineId}</span>{' '}
                      · Primary mode: {manualResult.primaryFailureMode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportSingleReport}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap self-start"
                  >
                    <Download className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    <span>Download Report CSV</span>
                  </button>
                </div>

                {/* Probability & Risk Summary */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-b border-[var(--border-subtle)] pb-5">
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Failure Probability</p>
                    <p
                      className={`mt-1 font-mono text-3xl font-bold tabular-nums ${riskTextClass(
                        manualResult.riskLevel
                      )}`}
                    >
                      {manualResult.failureProbability}%
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                      <div
                        className={`h-full transition-all duration-300 ${riskBarClass(
                          manualResult.riskLevel
                        )}`}
                        style={{ width: `${manualResult.failureProbability}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Risk Classification</p>
                    <p
                      className={`mt-1 text-2xl font-bold ${riskTextClass(
                        manualResult.riskLevel
                      )}`}
                    >
                      {manualResult.riskLevel} Risk
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Low &lt;35% · Med 35–64% · High ≥65%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Derived Telemetry</p>
                    <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      Power: {manualResult.calculatedPowerWatts.toLocaleString()} W
                    </p>
                    <p className="mt-1 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                      ΔT: {manualResult.tempDifferentialC.toFixed(1)} °C ({manualResult.normalizedAirTempC} →{' '}
                      {manualResult.normalizedProcessTempC} °C)
                    </p>
                  </div>
                </div>

                {/* Important Sensor Parameters */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                    Sensor Parameter Contribution Breakdown
                  </h4>
                  <div className="space-y-3">
                    {manualResult.contributions.map((c) => (
                      <div key={c.key} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[var(--text-primary)]">
                            {c.parameter}{' '}
                            <span className="font-mono text-[var(--text-muted)]">
                              ({c.observedValue})
                            </span>
                          </span>
                          <span className={`font-mono font-semibold tabular-nums ${riskTextClass(c.severity)}`}>
                            {c.impactScore}/100 · {c.severity}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-subtle)]">
                          <div
                            className={`h-full ${riskBarClass(c.severity)}`}
                            style={{ width: `${Math.max(4, c.impactScore)}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)]">{c.thresholdNote}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Maintenance Recommendations */}
                <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
                  <h4 className="text-xs font-semibold text-[var(--text-primary)]">
                    Recommended Maintenance Actions
                  </h4>
                  <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {manualResult.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            ) : (
              <div className="py-12 text-center text-sm text-[var(--text-muted)]">
                Enter sensor readings and click Predict Failure to see demonstration results.
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODE 2: CSV UPLOAD & BATCH PREDICTION */}
      {mode === 'csv' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Upload Sensor Dataset (CSV)
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Required columns:{' '}
                  <span className="font-mono text-[var(--text-secondary)]">
                    {REQUIRED_CSV_COLUMNS.join(', ')}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerRawCsvDownload(
                    `predictx-sample-sensors-${getDateStamp()}.csv`,
                    buildSampleSensorCsv()
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-colors whitespace-nowrap self-start"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Download Sample CSV</span>
              </button>
            </div>

            {/* File drop zone */}
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-6 py-8 text-center">
              <Upload className="h-7 w-7 text-cyan-600 dark:text-cyan-400" />
              <p className="mt-2.5 text-sm font-medium text-[var(--text-primary)]">
                {csvFileName ? `Selected file: ${csvFileName}` : 'Choose a CSV file with machine sensor readings'}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Supports both Celsius (°C) and Kelvin (K) temperature columns automatically.
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                className="hidden"
              />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-md bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors"
                >
                  Select CSV File
                </button>
                {csvParseResult && csvParseResult.records.length > 0 && (
                  <button
                    type="button"
                    disabled={isBatchRunning}
                    onClick={handleRunBatchPredictions}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 transition-colors"
                  >
                    {isBatchRunning ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Running Batch...</span>
                      </>
                    ) : (
                      <>
                        <Activity className="h-3.5 w-3.5" />
                        <span>Run Predictions ({csvParseResult.records.length} rows)</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Validation Errors */}
            {csvParseResult?.fileError && (
              <div className="flex items-start gap-2.5 rounded-md border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">CSV Validation Error</p>
                  <p className="mt-0.5">{csvParseResult.fileError}</p>
                </div>
              </div>
            )}

            {csvParseResult && csvParseResult.rowErrors.length > 0 && (
              <div className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300 space-y-1.5">
                <p className="font-semibold">
                  Skipped {csvParseResult.rowErrors.length} invalid row(s):
                </p>
                <ul className="list-disc pl-4 space-y-0.5 font-mono text-[11px]">
                  {csvParseResult.rowErrors.slice(0, 8).map((err) => (
                    <li key={err.rowNumber}>
                      Row {err.rowNumber}: {err.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Uploaded Preview Table (before running predictions) */}
          {csvParseResult && csvParseResult.records.length > 0 && batchResults.length === 0 && (
            <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
                <div>
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    Validated Uploaded Records ({csvParseResult.records.length})
                  </h4>
                  <p className="text-xs text-[var(--text-muted)]">
                    Click “Run Predictions” above to compute demonstration failure risk for each row
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto max-h-80">
                <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                  <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                    <tr className="border-b border-[var(--border-subtle)]">
                      <th className="px-4 py-2.5 font-medium">Machine_ID</th>
                      <th className="px-4 py-2.5 font-medium">Type</th>
                      <th className="px-4 py-2.5 font-medium text-right">Air_temperature</th>
                      <th className="px-4 py-2.5 font-medium text-right">Process_temperature</th>
                      <th className="px-4 py-2.5 font-medium text-right">Rotational_speed</th>
                      <th className="px-4 py-2.5 font-medium text-right">Torque</th>
                      <th className="px-4 py-2.5 font-medium text-right">Tool_wear</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-mono tabular-nums">
                    {csvParseResult.records.map((rec, idx) => (
                      <tr key={`${rec.machineId}-${idx}`}>
                        <td className="px-4 py-2.5 text-cyan-600 dark:text-cyan-400 font-semibold">
                          {rec.machineId}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)]">{rec.type}</td>
                        <td className="px-4 py-2.5 text-right">{rec.airTemperature}</td>
                        <td className="px-4 py-2.5 text-right">{rec.processTemperature}</td>
                        <td className="px-4 py-2.5 text-right">{rec.rotationalSpeed}</td>
                        <td className="px-4 py-2.5 text-right">{rec.torque}</td>
                        <td className="px-4 py-2.5 text-right">{rec.toolWear}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Batch Prediction Results */}
          {batchResults.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
                  <span>
                    Analyzed:{' '}
                    <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                      {batchSummary.total}
                    </strong>
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    High Risk:{' '}
                    <strong className="font-mono tabular-nums">{batchSummary.high}</strong>
                  </span>
                  <span className="text-amber-600 dark:text-amber-400">
                    Medium Risk:{' '}
                    <strong className="font-mono tabular-nums">{batchSummary.medium}</strong>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Low Risk:{' '}
                    <strong className="font-mono tabular-nums">{batchSummary.low}</strong>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleExportBatchReport}
                  className="inline-flex items-center gap-1.5 rounded-md bg-cyan-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-500 transition-colors whitespace-nowrap self-start"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Batch Report CSV</span>
                </button>
              </div>

              <div className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                    <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                      <tr className="border-b border-[var(--border-subtle)]">
                        <th className="px-4 py-3 font-medium">Machine ID</th>
                        <th className="px-4 py-3 font-medium">Type</th>
                        <th className="px-4 py-3 font-medium text-right">Failure Prob.</th>
                        <th className="px-4 py-3 font-medium">Risk Class</th>
                        <th className="px-4 py-3 font-medium">Predicted Status</th>
                        <th className="px-4 py-3 font-medium">Top Factor</th>
                        <th className="px-4 py-3 font-medium">Recommended Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {batchResults.map((res, idx) => (
                        <tr key={`${res.machineId}-${idx}`} className="hover:bg-[var(--bg-surface-subtle)]/60">
                          <td className="px-4 py-3 font-mono font-semibold text-cyan-600 dark:text-cyan-400 whitespace-nowrap">
                            {res.machineId}
                          </td>
                          <td className="px-4 py-3 font-mono text-[var(--text-secondary)]">
                            {res.type}
                          </td>
                          <td className={`px-4 py-3 text-right font-mono font-semibold tabular-nums ${riskTextClass(res.riskLevel)}`}>
                            {res.failureProbability}%
                          </td>
                          <td className={`px-4 py-3 font-semibold whitespace-nowrap ${riskTextClass(res.riskLevel)}`}>
                            {res.riskLevel}
                          </td>
                          <td className="px-4 py-3 text-[var(--text-primary)] whitespace-nowrap">
                            {res.predictedStatus}
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)] whitespace-nowrap">
                            {res.contributions[0]?.parameter} ({res.contributions[0]?.observedValue})
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)] max-w-xs">
                            {res.recommendations[0]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Saved LocalStorage Prediction Log */}
      {recentPredictions.length > 0 && (
        <section className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Recent Demonstration Predictions (Saved Locally)
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Persisted in browser LocalStorage for quick comparison across sessions
              </p>
            </div>
            <button
              type="button"
              onClick={clearPredictionHistory}
              className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-rose-500 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear log</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
                <tr className="border-b border-[var(--border-subtle)]">
                  <th className="px-4 py-2.5 font-medium">Machine ID</th>
                  <th className="px-4 py-2.5 font-medium text-right">Probability</th>
                  <th className="px-4 py-2.5 font-medium">Risk Level</th>
                  <th className="px-4 py-2.5 font-medium">Primary Mode</th>
                  <th className="px-4 py-2.5 font-medium text-right">Evaluated At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {recentPredictions.slice(0, 6).map((item, idx) => (
                  <tr key={`${item.evaluatedAt}-${idx}`}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                      {item.machineId}
                    </td>
                    <td className={`px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${riskTextClass(item.riskLevel)}`}>
                      {item.failureProbability}%
                    </td>
                    <td className={`px-4 py-2.5 font-medium ${riskTextClass(item.riskLevel)}`}>
                      {item.riskLevel}
                    </td>
                    <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                      {item.primaryFailureMode}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-muted)]">
                      {new Date(item.evaluatedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
