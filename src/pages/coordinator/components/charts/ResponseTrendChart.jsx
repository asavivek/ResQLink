import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function ResponseTrendChart({ data = [] }) {
  return (
    <div className="rounded border border-border bg-surface p-5">
      <div className="mb-4">
        <h3 className="font-heading text-18 font-bold text-ink-900">
          Incident Volume and Resolution Trend
        </h3>
        <p className="text-14 text-text-secondary">
          Hourly reported needs compared with completed dispatches
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#DDD6C8" />
            <XAxis dataKey="hour" tick={{ fontSize: 12, fill: '#5B6B7E' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5B6B7E' }} />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                borderColor: '#DDD6C8',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Area
              type="monotone"
              dataKey="reported"
              name="Reported Needs"
              stroke="#D7263D"
              strokeWidth={2}
              fill="#D7263D"
              fillOpacity={0.16}
            />
            <Area
              type="monotone"
              dataKey="resolved"
              name="Resolved Needs"
              stroke="#2F8F5B"
              strokeWidth={2}
              fill="#2F8F5B"
              fillOpacity={0.16}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
