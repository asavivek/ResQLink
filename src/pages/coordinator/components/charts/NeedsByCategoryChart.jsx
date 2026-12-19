import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function NeedsByCategoryChart({ data = [] }) {
  return (
    <div className="rounded border border-border bg-surface p-5">
      <div className="mb-4">
        <h3 className="font-heading text-18 font-bold text-ink-900">
          Active Needs by Category
        </h3>
        <p className="text-14 text-text-secondary">
          Unresolved emergency requests grouped by response type
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#DDD6C8" vertical={false} />
            <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#5B6B7E' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5B6B7E' }} />
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                borderColor: '#DDD6C8',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="count" name="Active Needs" fill="#0B72B9" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
