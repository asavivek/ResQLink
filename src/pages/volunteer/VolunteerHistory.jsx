import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { VolunteerLayout } from '../../components/layout/VolunteerLayout';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Loader } from '../../components/common/Loader';
import { PriorityTag } from '../../components/common/PriorityTag';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { assignmentService } from '../../services/assignmentService';
import { CATEGORY_MAP } from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';
import { can } from '../../utils/permissions';

export function VolunteerHistory() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canReadHistory = can(user, 'volunteer:history_read');

  useEffect(() => {
    let active = true;
    if (!canReadHistory) {
      setLoading(false);
      return undefined;
    }
    assignmentService
      .getHistory(user)
      .then((res) => {
        if (active) setItems(Array.isArray(res) ? res : []);
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load task history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, canReadHistory]);

  return (
    <VolunteerLayout
      breadcrumbs={[
        { label: 'Volunteer portal', to: '/volunteer/dashboard' },
        { label: 'Task history' },
      ]}
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="border-b border-border pb-4">
          <h1 className="text-28 font-bold text-ink-900">
            Completed volunteer tasks
          </h1>
          <p className="mt-1 text-16 text-text-secondary">
            Historical record of resolved responses completed by your account.
          </p>
        </div>

        {error && <ErrorBanner title="History notice" message={error} />}

        {loading ? (
          <Loader label="Loading completed task history..." />
        ) : items.length === 0 ? (
          <EmptyState
            title="No completed tasks yet"
            description="Resolved assignments will appear here once you complete and close an active dispatch."
            action={
              <Link
                to="/volunteer/dashboard"
                className="inline-flex min-h-[44px] items-center rounded-control border border-ink-200 bg-white px-4 py-2 text-14 font-semibold text-ink-900 hover:bg-sand"
              >
                View active assignments
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded border border-border bg-surface">
            <table className="w-full border-collapse text-left text-14">
              <thead>
                <tr className="border-b border-border bg-paper-200 text-text-secondary">
                  <th scope="col" className="px-3 py-2.5 font-mono font-semibold">
                    ID
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Category & Locality
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Priority
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Completed
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item) => {
                  const cat = CATEGORY_MAP[item.category];
                  return (
                    <tr key={item.id} className="hover:bg-paper">
                      <td className="px-3 py-3 font-mono font-semibold text-ink-900">
                        {item.id}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-semibold text-ink-900">
                          {cat ? cat.label : item.category}
                        </p>
                        <p className="text-14 text-ink-700">{item.locality}</p>
                      </td>
                      <td className="px-3 py-3">
                        <PriorityTag priority={item.priority || 'NORMAL'} />
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={item.status} compact />
                      </td>
                      <td className="px-3 py-3 font-mono text-14 text-ink-700">
                        {formatDateTime(item.completedAt || item.updatedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </VolunteerLayout>
  );
}
