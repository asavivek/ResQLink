import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const STATUS_COLORS = {
  AVAILABLE: '#2F8F5B',
  EN_ROUTE: '#0B72B9',
  ON_SITE: '#1F8A8A',
  OFF_DUTY: '#5B6B7E',
};

const STATUS_LABELS = {
  AVAILABLE: 'Available',
  EN_ROUTE: 'En route',
  ON_SITE: 'On site',
  OFF_DUTY: 'Off duty',
};

export function VolunteerStatusChart({ data = [] }) {
  const formatted = data.map((item) => ({
    ...item,
    label: STATUS_LABELS[item.status] || item.status,
  }));

  return (
    <div className="rounded border border-border bg-surface p-5">
      <div className="mb-4">
        <h3 className="font-heading text-18 font-bold text-ink-900">
          Volunteer Fleet Status
        </h3>
        <p className="text-14 text-text-secondary">
          Live breakdown of responder availability
        </p>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={formatted}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="48%"
              innerRadius={52}
              outerRadius={82}
              paddingAngle={3}
            >
              {formatted.map((entry) => (
                <Cell
                  key={entry.status}
                  fill={STATUS_COLORS[entry.status] || '#5B6B7E'}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                borderColor: '#DDD6C8',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
