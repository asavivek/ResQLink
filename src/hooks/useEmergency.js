import { useCallback, useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { emergencyService } from '../services/emergencyService';
import { clearPollingTimer, registerPollingTimer } from '../services/sessionCleanup';
import { can } from '../utils/permissions';

/**
 * Transport-agnostic emergency data hook.
 * Currently uses visibility-aware polling (12s default) and can swap in a
 * WebSocket subscription without changing page components.
 */
export function useEmergency({
  emergencyId = null,
  pollIntervalMs = 12000,
  subscribeUpdates = null,
} = {}) {
  const { user, isAuthenticated } = useAuth();
  const [data, setData] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState(null);

  const canPoll = isAuthenticated && can(user, 'emergency:read_own');

  const fetchData = useCallback(async () => {
    if (!canPoll) {
      setData(null);
      setTimeline([]);
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      if (emergencyId) {
        const [recordResult, historyResult] = await Promise.allSettled([
          emergencyService.getMine(user, emergencyId),
          emergencyService.getMyTimeline(user, emergencyId),
        ]);
        if (recordResult.status === 'rejected') {
          throw recordResult.reason;
        }
        const record = recordResult.value;
        const history =
          historyResult.status === 'fulfilled' && Array.isArray(historyResult.value)
            ? historyResult.value
            : [];
        setData(record);
        setTimeline(history);
        setLastCheckedAt(new Date().toISOString());
        return record;
      }

      const list = await emergencyService.listMine(user);
      setData(list);
      setTimeline([]);
      setLastCheckedAt(new Date().toISOString());
      return list;
    } catch (err) {
      setError(err);
      return null;
    } finally {
      setLoading(false);
    }
  }, [canPoll, emergencyId, user]);

  useEffect(() => {
    if (!canPoll) {
      setData(null);
      setTimeline([]);
      setError(null);
      setLastCheckedAt(null);
      return undefined;
    }

    fetchData();

    if (typeof subscribeUpdates === 'function') {
      const unsubscribe = subscribeUpdates(emergencyId, () => {
        fetchData();
      });
      return () => {
        if (typeof unsubscribe === 'function') unsubscribe();
      };
    }

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchData();
    }, pollIntervalMs);

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchData();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    const unregister = registerPollingTimer(intervalId);
    return () => {
      unregister();
      clearPollingTimer(intervalId);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, [canPoll, emergencyId, fetchData, pollIntervalMs, subscribeUpdates]);

  return {
    data,
    timeline,
    error,
    loading,
    lastCheckedAt,
    refetch: fetchData,
  };
}
