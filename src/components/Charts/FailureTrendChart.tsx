import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

export interface FleetTrendPoint {
  label: string;
  avgFailureRisk: number;
  avgHealthScore: number;
}

interface FailureTrendChartProps {
  data: FleetTrendPoint[];
  height?: number;
}

export default function FailureTrendChart({
  data,
  height = 260,
}: FailureTrendChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id="healthFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            axisLine={false}
            tickLine={false}
            unit="%"
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              borderColor: '#334155',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#f8fafc',
            }}
            formatter={(value, name) => [
              `${value ?? 0}%`,
              name === 'avgHealthScore' ? 'Fleet Health Score' : 'Avg Failure Risk',
            ]}
          />
          <Area
            type="monotone"
            dataKey="avgHealthScore"
            name="avgHealthScore"
            stroke="#06b6d4"
            strokeWidth={2}
            fill="url(#healthFill)"
          />
          <Area
            type="monotone"
            dataKey="avgFailureRisk"
            name="avgFailureRisk"
            stroke="#f43f5e"
            strokeWidth={2}
            fill="url(#riskFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
