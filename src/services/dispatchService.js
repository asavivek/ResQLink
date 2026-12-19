import { api } from './api';
import { isMockAuthMode } from './authService';
import { mockEmergencyStore } from './mocks/mockEmergencies';
import {
  MOCK_HOURLY_TRENDS,
  MOCK_ZONE_READINESS,
  mockCoordinatorStore,
} from './mocks/mockCoordinatorData';
import { assertPermission, canTransitionStatus, ForbiddenError } from '../utils/permissions';

function buildSummaryFromLists(emergencies, volunteers, alerts, activity) {
  const active = emergencies.filter((item) => item.status !== 'RESOLVED');
  const criticalCount = active.filter((item) => item.priority === 'CRITICAL').length;
  const unassignedCount = active.filter(
    (item) => !item.assignedVolunteer && item.status !== 'RESOLVED'
  ).length;
  const resolvedCount = emergencies.filter((item) => item.status === 'RESOLVED').length;

  const availableVolunteers = volunteers.filter((v) => v.status === 'AVAILABLE').length;
  const activeVolunteers = volunteers.filter(
    (v) => v.status === 'EN_ROUTE' || v.status === 'ON_SITE'
  ).length;
  const openAlertsCount = alerts.filter((a) => !a.acknowledged).length;

  const categoryCounts = active.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1;
    return acc;
  }, {});

  const needsByCategory = Object.entries(categoryCounts).map(([category, count]) => ({
    category,
    count,
  }));

  const volCounts = volunteers.reduce((acc, v) => {
    acc[v.status] = (acc[v.status] || 0) + 1;
    return acc;
  }, {});

  const volunteerStatusBreakdown = Object.entries(volCounts).map(([status, value]) => ({
    status,
    value,
  }));

  return {
    kpis: {
      activeNeedsCount: active.length,
      criticalNeedsCount: criticalCount,
      unassignedNeedsCount: unassignedCount,
      resolvedNeedsCount: resolvedCount,
      availableVolunteersCount: availableVolunteers,
      activeVolunteersCount: activeVolunteers,
      totalVolunteersCount: volunteers.length,
      openAlertsCount,
      avgResponseMinutes: 14,
    },
    needsByCategory,
    volunteerStatusBreakdown,
    hourlyTrends: MOCK_HOURLY_TRENDS,
    zoneReadiness: MOCK_ZONE_READINESS,
    recentActivity: activity.slice(0, 8),
  };
}

export const dispatchService = {
  async listQueue(user) {
    assertPermission(user, 'emergency:read_all', 'Only coordinators may view the dispatch queue.');
    if (isMockAuthMode) {
      return mockEmergencyStore.listAllForCoordinator();
    }
    const { data } = await api.get('/coordinator/emergencies');
    return data;
  },

  async reviewEmergency(user, emergencyId, fromStatus, toStatus) {
    assertPermission(user, 'emergency:review', 'Only coordinators may review intake requests.');
    if (!canTransitionStatus(user, fromStatus, toStatus)) {
      throw new ForbiddenError(`Role is not allowed to transition from ${fromStatus} to ${toStatus}.`);
    }
    if (isMockAuthMode) {
      const now = new Date().toISOString();
      const updated = mockEmergencyStore.updateForCoordinator(emergencyId, (item) => ({
        ...item,
        status: toStatus,
        updatedAt: now,
        timeline: [
          ...item.timeline,
          {
            status: toStatus,
            timestamp: now,
            note: `Status updated to ${toStatus} by ${user?.fullName || 'Coordinator'}.`,
          },
        ],
      }));
      if (toStatus === 'RESOLVED' && updated?.assignedVolunteer?.id) {
        const vol = mockCoordinatorStore.volunteers.find(
          (v) => v.id === updated.assignedVolunteer.id
        );
        if (vol) {
          vol.status = 'AVAILABLE';
          vol.activeEmergencyId = null;
          vol.completedMissions += 1;
          vol.lastUpdated = 'Just now';
        }
      }
      mockCoordinatorStore.addActivity({
        type: toStatus === 'RESOLVED' ? 'resolved' : 'dispatch',
        message: `${emergencyId} transitioned from ${fromStatus} to ${toStatus}.`,
        actor: user?.fullName || 'Coordinator',
        zone: updated?.locality || 'Chennai',
      });
      return updated || { emergencyId, status: toStatus };
    }
    const { data } = await api.patch(`/coordinator/emergencies/${encodeURIComponent(emergencyId)}/status`, {
      status: toStatus,
    });
    return data;
  },

  async setPriority(user, emergencyId, priority) {
    assertPermission(user, 'emergency:set_priority', 'Only coordinators may adjust emergency priority.');
    if (isMockAuthMode) {
      const now = new Date().toISOString();
      const updated = mockEmergencyStore.updateForCoordinator(emergencyId, (item) => ({
        ...item,
        priority,
        updatedAt: now,
      }));
      mockCoordinatorStore.addActivity({
        type: 'dispatch',
        message: `${emergencyId} priority changed to ${priority}.`,
        actor: user?.fullName || 'Coordinator',
        zone: updated?.locality || 'Chennai',
      });
      return updated || { emergencyId, priority };
    }
    const { data } = await api.patch(`/coordinator/emergencies/${encodeURIComponent(emergencyId)}/priority`, {
      priority,
    });
    return data;
  },

  async manageAssignment(user, emergencyId, volunteerId) {
    assertPermission(user, 'assignment:manage', 'Only coordinators may manage volunteer assignments.');
    if (isMockAuthMode) {
      const volunteer = mockCoordinatorStore.volunteers.find((v) => v.id === volunteerId);
      const now = new Date().toISOString();
      const updated = mockEmergencyStore.updateForCoordinator(emergencyId, (item) => {
        if (item.assignedVolunteer?.id && item.assignedVolunteer.id !== volunteerId) {
          const prev = mockCoordinatorStore.volunteers.find(
            (v) => v.id === item.assignedVolunteer.id
          );
          if (prev) {
            prev.status = 'AVAILABLE';
            prev.activeEmergencyId = null;
          }
        }
        return {
          ...item,
          status: item.status === 'RESOLVED' ? 'RESOLVED' : 'ASSIGNED',
          assignedVolunteer: volunteer
            ? {
                id: volunteer.id,
                firstName: volunteer.name.split(' ')[0],
                name: volunteer.name,
                phone: volunteer.phone,
              }
            : { id: volunteerId, firstName: volunteerId, phone: '' },
          updatedAt: now,
          timeline: [
            ...item.timeline,
            {
              status: 'ASSIGNED',
              timestamp: now,
              note: `Dispatched ${volunteer ? volunteer.name : volunteerId} by coordinator.`,
            },
          ],
        };
      });
      if (volunteer) {
        volunteer.status = 'EN_ROUTE';
        volunteer.activeEmergencyId = emergencyId;
        volunteer.lastUpdated = 'Just now';
      }
      mockCoordinatorStore.addActivity({
        type: 'dispatch',
        message: `${volunteer ? volunteer.name : volunteerId} dispatched to ${emergencyId}.`,
        actor: user?.fullName || 'Coordinator',
        zone: updated?.locality || 'Chennai',
      });
      return updated || { emergencyId, volunteerId };
    }
    const { data } = await api.post(`/coordinator/emergencies/${encodeURIComponent(emergencyId)}/assign`, {
      volunteerId,
    });
    return data;
  },

  async escalate(user, emergencyId, reason) {
    assertPermission(user, 'emergency:escalate', 'Only coordinators may escalate incidents.');
    if (isMockAuthMode) {
      const now = new Date().toISOString();
      const updated = mockEmergencyStore.updateForCoordinator(emergencyId, (item) => ({
        ...item,
        status: 'ESCALATED',
        priority: 'CRITICAL',
        updatedAt: now,
        timeline: [
          ...item.timeline,
          {
            status: 'ESCALATED',
            timestamp: now,
            note: `Escalated: ${reason || 'Coordinator escalation'}`,
          },
        ],
      }));
      mockCoordinatorStore.alerts = [
        {
          id: `ALT-${Math.floor(310 + Math.random() * 680)}`,
          title: `Escalated: ${emergencyId} (${updated?.locality || 'Zone Desk'})`,
          message: reason || 'Manual coordinator escalation to senior command.',
          severity: 'CRITICAL',
          type: 'COORDINATOR_ESCALATION',
          relatedEmergencyId: emergencyId,
          zone: updated?.locality || 'Chennai',
          createdAt: 'Just now',
          acknowledged: false,
          escalatedTo: 'Senior Command',
        },
        ...mockCoordinatorStore.alerts,
      ];
      mockCoordinatorStore.addActivity({
        type: 'escalation',
        message: `${emergencyId} escalated to Senior Command.`,
        actor: user?.fullName || 'Coordinator',
        zone: updated?.locality || 'Chennai',
      });
      return updated || { emergencyId, status: 'ESCALATED', reason };
    }
    const { data } = await api.post(`/coordinator/emergencies/${encodeURIComponent(emergencyId)}/escalate`, {
      reason,
    });
    return data;
  },

  async allocateResource(user, emergencyId, payload) {
    assertPermission(user, 'resource:allocate', 'Only coordinators may allocate relief resources.');
    if (isMockAuthMode) {
      const resource = mockCoordinatorStore.resources.find((r) => r.id === payload?.resourceId);
      const qty = Number(payload?.quantity || 1);
      if (resource && qty > 0 && resource.availableUnits >= qty) {
        resource.availableUnits -= qty;
        resource.allocatedUnits += qty;
      }
      mockCoordinatorStore.addActivity({
        type: 'dispatch',
        message: `Allocated ${qty} ${resource?.unit || 'units'} of ${resource?.name || payload?.resourceId || 'relief supplies'} to ${emergencyId}.`,
        actor: user?.fullName || 'Coordinator',
        zone: resource?.zone || 'Chennai',
      });
      return { emergencyId, ...payload };
    }
    const { data } = await api.post(`/coordinator/emergencies/${encodeURIComponent(emergencyId)}/resources`, payload);
    return data;
  },

  async listVolunteers(user, filters = {}) {
    assertPermission(user, 'volunteer:read_available', 'Only coordinators may view available volunteers.');
    if (isMockAuthMode) {
      return mockCoordinatorStore.volunteers.filter((vol) => {
        if (filters.status && filters.status !== 'ALL' && vol.status !== filters.status) {
          return false;
        }
        if (filters.zone && filters.zone !== 'ALL' && vol.zone !== filters.zone) {
          return false;
        }
        if (filters.search) {
          const q = filters.search.toLowerCase();
          const hay = `${vol.id} ${vol.name} ${vol.role} ${vol.skills.join(' ')} ${vol.zone}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }
    const { data } = await api.get('/coordinator/volunteers', { params: filters });
    return data;
  },

  async updateVolunteerStatus(user, volunteerId, status) {
    assertPermission(user, 'assignment:manage', 'Only coordinators may update responder status.');
    if (isMockAuthMode) {
      const vol = mockCoordinatorStore.volunteers.find((v) => v.id === volunteerId);
      if (!vol) throw new Error(`Volunteer ${volunteerId} not found`);
      vol.status = status;
      vol.lastUpdated = 'Just now';
      if (status === 'AVAILABLE' || status === 'OFF_DUTY') {
        vol.activeEmergencyId = null;
      }
      return { ...vol };
    }
    const { data } = await api.patch(`/coordinator/volunteers/${encodeURIComponent(volunteerId)}`, {
      status,
    });
    return data;
  },

  async listAlerts(user) {
    assertPermission(user, 'emergency:read_all', 'Only coordinators may view operational alerts.');
    if (isMockAuthMode) {
      return mockCoordinatorStore.alerts.map((a) => ({ ...a }));
    }
    const { data } = await api.get('/coordinator/alerts');
    return data;
  },

  async acknowledgeAlert(user, alertId) {
    assertPermission(user, 'emergency:escalate', 'Only coordinators may acknowledge operational alerts.');
    if (isMockAuthMode) {
      const alert = mockCoordinatorStore.alerts.find((a) => a.id === alertId);
      if (!alert) throw new Error(`Alert ${alertId} not found`);
      alert.acknowledged = true;
      mockCoordinatorStore.addActivity({
        type: 'dispatch',
        message: `Alert ${alert.id} acknowledged by ${user?.fullName || 'Coordinator'}.`,
        actor: user?.fullName || 'Coordinator',
        zone: alert.zone,
      });
      return { ...alert };
    }
    const { data } = await api.post(`/coordinator/alerts/${encodeURIComponent(alertId)}/acknowledge`, {});
    return data;
  },

  async escalateAlert(user, alertId, target = 'Senior Command') {
    assertPermission(user, 'emergency:escalate', 'Only coordinators may escalate alerts.');
    if (isMockAuthMode) {
      const alert = mockCoordinatorStore.alerts.find((a) => a.id === alertId);
      if (!alert) throw new Error(`Alert ${alertId} not found`);
      alert.escalatedTo = target;
      alert.severity = 'CRITICAL';
      mockCoordinatorStore.addActivity({
        type: 'escalation',
        message: `Alert ${alert.id} escalated to ${target}.`,
        actor: user?.fullName || 'Coordinator',
        zone: alert.zone,
      });
      return { ...alert };
    }
    const { data } = await api.post(`/coordinator/alerts/${encodeURIComponent(alertId)}/escalate`, {
      target,
    });
    return data;
  },

  async listResources(user) {
    assertPermission(user, 'resource:allocate', 'Only coordinators may view relief resources.');
    if (isMockAuthMode) {
      return mockCoordinatorStore.resources.map((r) => ({ ...r }));
    }
    const { data } = await api.get('/coordinator/resources');
    return data;
  },

  async getAnalyticsSummary(user) {
    assertPermission(user, 'emergency:read_all', 'Only coordinators may view coordinator analytics.');
    if (isMockAuthMode) {
      const emergencies = mockEmergencyStore.listAllForCoordinator();
      return buildSummaryFromLists(
        emergencies,
        mockCoordinatorStore.volunteers,
        mockCoordinatorStore.alerts,
        mockCoordinatorStore.activity
      );
    }
    const { data } = await api.get('/coordinator/analytics/summary');
    return data;
  },

  // Real AWS Lambda backend routes (CoordinatorFunction in backend/template.yaml)
  async listPendingVolunteers(user) {
    assertPermission(user, 'volunteer:read_available', 'Only coordinators may view pending volunteers.');
    if (isMockAuthMode) {
      return { volunteers: [] };
    }
    const { data } = await api.get('/coordinator/volunteers/pending');
    return data;
  },

  async approveVolunteer(user, volunteerId, availability = 'available') {
    assertPermission(user, 'assignment:manage', 'Only coordinators may approve volunteers.');
    if (isMockAuthMode) {
      return {
        message: 'Volunteer approved successfully',
        volunteer: { volunteerId, availability, verified: true },
      };
    }
    const { data } = await api.post(
      `/coordinator/volunteers/${encodeURIComponent(volunteerId)}/approve`,
      { availability }
    );
    return data;
  },

  async updateVolunteerAvailability(user, volunteerId, availability) {
    assertPermission(user, 'assignment:manage', 'Only coordinators may update volunteer availability.');
    if (isMockAuthMode) {
      return {
        message: 'Volunteer availability updated',
        volunteer: { volunteerId, availability },
      };
    }
    const { data } = await api.patch(
      `/coordinator/volunteers/${encodeURIComponent(volunteerId)}/availability`,
      { availability }
    );
    return data;
  },
};
