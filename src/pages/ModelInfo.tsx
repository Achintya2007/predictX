import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { Info, Layers, Cpu, ArrowRight } from 'lucide-react';
import { HEURISTIC_WEIGHTS } from '../utils/predictionLogic';

const BAR_COLORS = ['#06b6d4', '#3b82f6', '#0ea5e9', '#6366f1', '#64748b'];

export default function ModelInfo() {
  const chartData = HEURISTIC_WEIGHTS.map((item) => ({
    name: item.feature.replace(' (Air & Process Temp)', ''),
    weight: item.weightPercent,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          Model Information &amp; Methodology
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Transparent documentation of the demonstration rule engine and planned Scikit-learn / XGBoost ML integration
        </p>
      </div>

      {/* Explicit Honest Notice About Metrics */}
      <div className="flex items-start gap-3 rounded-lg border border-amber-500/35 bg-amber-500/[0.06] px-4 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div>
          <p className="font-semibold text-[var(--text-primary)]">
            No Fabricated ML Accuracy Metrics
          </p>
          <p className="mt-1">
            PredictX currently runs a deterministic, JavaScript rule-driven demonstration engine
            in the browser. Accordingly, statistical classification metrics (Accuracy, Precision,
            Recall, F1-Score, and ROC-AUC) are intentionally omitted here and will only be
            displayed after training, cross-validating, and connecting a real Random Forest or
            XGBoost model to labeled industrial failure logs.
          </p>
        </div>
      </div>

      {/* Methodology + Feature Weighting Visualization */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4 xl:col-span-5">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Current Prediction Methodology
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Each machine reading is normalized (supporting both Celsius and Kelvin inputs) and
              evaluated against five physical failure heuristics inspired by industrial CNC and
              rotating-machinery operating envelopes:
            </p>
          </div>

          <ul className="space-y-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <li>
              <strong className="text-[var(--text-primary)]">1. Tool Wear Failure (TWF):</strong>{' '}
              Evaluates cumulative cutting/contact minutes against warning (175 min) and critical
              (210 min) wear thresholds.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">2. Torque Overstrain (OSF):</strong>{' '}
              Evaluates raw spindle torque (Nm) and the combined Torque × Tool Wear overstrain
              product scaled by quality grade (L, M, H).
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                3. Heat Dissipation Failure (HDF):
              </strong>{' '}
              Flags narrow air-to-process thermal gradients (ΔT &lt; 8.6 °C) paired with low
              cooling RPM (&lt; 1,380 RPM) or elevated process temperatures.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">4. Power Envelope (PWF):</strong>{' '}
              Computes mechanical shaft power{' '}
              <span className="font-mono text-[var(--text-primary)]">P = τ · (2π · RPM / 60)</span>{' '}
              to detect under-power stall or overload above 9,200 W.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">5. Rotational Speed Anomaly:</strong>{' '}
              Detects heavy load bogging (&lt; 1,280 RPM) or overspeed bearing stress (&gt; 2,350
              RPM).
            </li>
          </ul>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 xl:col-span-7">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Rule Engine Feature Weighting (Demonstration)
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Relative parameter weights configured in <span className="font-mono">src/utils/predictionLogic.ts</span> (sums to 100%)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 24, bottom: 4 }}
                barSize={24}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 35]}
                  unit="%"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                  formatter={(v) => [`${v ?? 0}%`, 'Configured Rule Weight']}
                />
                <Bar dataKey="weight" radius={[0, 5, 5, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Risk Classification Logic */}
      <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
          Risk Classification Thresholds
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="border-t border-emerald-500/50 pt-3">
            <p className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              LOW RISK · 0% – 34%
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
              No Immediate Failure Expected
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              All monitored sensor parameters sit within nominal tolerances. Continue routine
              calendar-based preventive servicing.
            </p>
          </div>

          <div className="border-t border-amber-500/50 pt-3">
            <p className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
              MEDIUM RISK · 35% – 64%
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
              Preventive Inspection Advised
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              One or more indicators are trending outside optimal operating envelopes. Schedule
              targeted inspection within the next 24–48 hours.
            </p>
          </div>

          <div className="border-t border-rose-500/50 pt-3">
            <p className="font-mono text-xs font-semibold text-rose-600 dark:text-rose-400">
              HIGH RISK · 65% – 99%
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
              Potential Failure Predicted
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Critical threshold breached on wear, torque, power, or heat dissipation. Prioritize
              controlled cycle stop and immediate corrective service.
            </p>
          </div>
        </div>
      </section>

      {/* Sensor Parameters Reference Table */}
      <section className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="border-b border-[var(--border-subtle)] px-5 py-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Sensor Parameters &amp; Operating Thresholds
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Input features accepted by both manual evaluation and CSV batch upload
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead className="bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)]">
              <tr className="border-b border-[var(--border-subtle)]">
                <th className="px-4 py-3 font-medium">Parameter</th>
                <th className="px-4 py-3 font-medium text-right">Weight</th>
                <th className="px-4 py-3 font-medium">Nominal Range</th>
                <th className="px-4 py-3 font-medium">Warning Band</th>
                <th className="px-4 py-3 font-medium">Critical Band</th>
                <th className="px-4 py-3 font-medium">Engineering Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {HEURISTIC_WEIGHTS.map((row) => (
                <tr key={row.feature}>
                  <td className="px-4 py-3 font-semibold text-[var(--text-primary)] whitespace-nowrap">
                    {row.feature}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-cyan-600 dark:text-cyan-400 font-semibold">
                    {row.weightPercent}%
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                    {row.nominalRange}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-amber-600 dark:text-amber-400 whitespace-nowrap">
                    {row.warningThreshold}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-rose-600 dark:text-rose-400 whitespace-nowrap">
                    {row.criticalThreshold}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)] max-w-xs leading-relaxed">
                    {row.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Planned ML Integrations & Evaluation Metrics Placeholder */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Planned ML Integrations (Random Forest &amp; XGBoost)
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            PredictX decouples prediction logic inside{' '}
            <span className="font-mono text-[var(--text-primary)]">src/utils/predictionLogic.ts</span>{' '}
            so real supervised classifiers can be connected via a REST API without redesigning the
            React frontend:
          </p>
          <div className="space-y-3 text-xs text-[var(--text-secondary)]">
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <p className="font-semibold text-[var(--text-primary)]">
                Random Forest Classifier (Scikit-learn)
              </p>
              <p className="mt-0.5 leading-relaxed">
                Planned baseline ensemble model handling non-linear feature interactions across
                torque, RPM, and tool wear with built-in Gini/permutation feature importance.
              </p>
            </div>
            <div className="border-t border-[var(--border-subtle)] pt-3">
              <p className="font-semibold text-[var(--text-primary)]">
                XGBoost Gradient Boosted Trees
              </p>
              <p className="mt-0.5 leading-relaxed">
                Planned primary production model for imbalanced failure classification (using{' '}
                <span className="font-mono">scale_pos_weight</span> / SMOTE and SHAP values for
                per-machine explainability).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3 font-mono text-[11px] text-[var(--text-muted)]">
            <span>React UI</span>
            <ArrowRight className="h-3 w-3" />
            <span>predictionLogic.ts</span>
            <ArrowRight className="h-3 w-3" />
            <span>Python REST API</span>
            <ArrowRight className="h-3 w-3" />
            <span>Random Forest / XGBoost</span>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              ML Model Evaluation Metrics Status
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            The evaluation scoreboard below will populate automatically once a trained Random
            Forest or XGBoost artifact is evaluated against a held-out industrial validation set.
          </p>

          <div className="grid grid-cols-2 gap-4 border-t border-[var(--border-subtle)] pt-4">
            {['Accuracy', 'Precision', 'Recall (Failure Class)', 'F1-Score'].map((metric) => (
              <div key={metric} className="space-y-1">
                <p className="text-xs text-[var(--text-muted)]">{metric}</p>
                <p className="font-mono text-sm font-semibold text-[var(--text-secondary)]">
                  Pending ML Training
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
