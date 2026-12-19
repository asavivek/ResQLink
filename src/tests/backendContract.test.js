import { describe, expect, it, vi, beforeEach } from 'vitest';
import { api, normalizeApiError } from '../services/api';
import { mapBackendEmergency, toBackendEmergencyPayload } from '../services/emergencyService';

describe('Backend API Contract Adapters', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes backend { error } payloads into error messages', () => {
    const err = normalizeApiError({
      response: {
        status: 400,
        data: { error: 'Invalid emergency category' },
      },
    });

    expect(err.status).toBe(400);
    expect(err.code).toBe('HTTP_400');
    expect(err.message).toBe('Invalid emergency category');
  });

  it('maps frontend emergency payload to backend schema', () => {
    const payload = toBackendEmergencyPayload({
      category: 'FLOOD_RESCUE',
      priority: 'NORMAL',
      description: 'Water rising on ground floor',
      coordinates: { lat: 13.0827, lng: 80.2707 },
      requiredAssistance: ['EVACUATION_RESCUE'],
      preferredLanguage: 'en',
    });

    expect(payload).toEqual({
      category: 'rescue',
      priority: 'low',
      description: 'Water rising on ground floor',
      latitude: 13.0827,
      longitude: 80.2707,
      requiredSkills: ['EVACUATION_RESCUE'],
      preferredLanguage: 'en',
    });
  });

  it('maps backend POST /emergencies response into frontend emergency shape', () => {
    const mapped = mapBackendEmergency({
      emergency: {
        emergencyId: 'em-123',
        category: 'medical',
        priority: 'critical',
        description: 'Need ambulance',
        latitude: 13.05,
        longitude: 80.25,
        requiredSkills: ['medical'],
        preferredLanguage: 'ta',
        status: 'pending',
        createdAt: '2026-12-19T10:00:00+00:00',
      },
      candidateCount: 2,
      candidates: [{ volunteerId: 'v-1' }, { volunteerId: 'v-2' }],
      dispatchStatus: 'awaiting_coordinator_approval',
    });

    expect(mapped.id).toBe('em-123');
    expect(mapped.category).toBe('MEDICAL');
    expect(mapped.priority).toBe('CRITICAL');
    expect(mapped.status).toBe('SUBMITTED');
    expect(mapped.coordinates).toEqual({ lat: 13.05, lng: 80.25 });
    expect(mapped.requiredAssistance).toEqual(['medical']);
    expect(mapped.candidateCount).toBe(2);
    expect(mapped.dispatchStatus).toBe('awaiting_coordinator_approval');
  });

  it('exposes axios instance for live API integration', () => {
    expect(typeof api.post).toBe('function');
    expect(typeof api.get).toBe('function');
    expect(typeof api.patch).toBe('function');
  });
});
