import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import type { SensorHistoryPoint } from '../../data/machines';

interface MachineSensorChartProps {
  history: SensorHistoryPoint[];
  metric: 'temperature' | 'rpm' | 'torqueWear';
  height?: number;
}

export default function MachineSensorChart({
  history,
  metric,
  height = 230,
}: MachineSensorChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={history} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.16)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            axisLine={false}
            tickLine={false}
            minTickGap={18}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#94a3b8' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              borderColor: '#334155',
              borderRadius: '8px',
              fontSize: '12px',
              color: '#f8fafc',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />

          {metric === 'temperature' && (
            <>
              <Line
                type="monotone"
                dataKey="temperature"
                name="Operating Temp (°C)"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="processTemperature"
                name="Process Temp (°C)"
                stroke="#06b6d4"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="airTemperature"
                name="Air Temp (°C)"
                stroke="#64748b"
                strokeWidth={1.75}
                dot={false}
              />
            </>
          )}

          {metric === 'rpm' && (
            <Line
              type="monotone"
              dataKey="rotationalSpeed"
              name="Rotational Speed (RPM)"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={false}
            />
          )}

          {metric === 'torqueWear' && (
            <>
              <Line
                type="monotone"
                dataKey="torque"
                name="Torque (Nm)"
                stroke="#06b6d4"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="toolWear"
                name="Tool Wear (min)"
                stroke="#f43f5e"
                strokeWidth={2}
                dot={false}
              />
            </>
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
