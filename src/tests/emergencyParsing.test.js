import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROLES } from '../utils/constants';

const CITIZEN_USER = {
  id: 'usr-cit-01',
  role: ROLES.CITIZEN,
  status: 'ACTIVE',
  fullName: 'Test Citizen',
};

const SAMPLE_RECORD = {
  emergencyId: 'em-101',
  category: 'medical',
  priority: 'low',
  status: 'pending',
  description: 'Need first aid kit',
  latitude: '13.0827',
  longitude: '80.2707',
  requiredSkills: ['first_aid'],
  reportedAt: '2026-12-20T01:00:00Z',
};

async function loadLiveEmergencyService() {
  vi.stubEnv('VITE_USE_MOCKS', 'false');
  vi.stubEnv('VITE_API_URL', 'https://example-id.execute-api.ap-southeast-2.amazonaws.com');
  vi.stubEnv('VITE_AWS_REGION', 'ap-southeast-2');
  vi.stubEnv('VITE_COGNITO_USER_POOL_ID', 'ap-southeast-2_Example');
  vi.stubEnv('VITE_COGNITO_CLIENT_ID', 'exampleclientid123');
  vi.resetModules();
  const { emergencyService, mapBackendEmergency } = await import('../services/emergencyService');
  const { api } = await import('../services/api');
  return { emergencyService, mapBackendEmergency, api };
}

describe('Emergency Response Parsing & Normalization', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('listMine handles direct array response', async () => {
    const { emergencyService, api } = await loadLiveEmergencyService();
    vi.spyOn(api, 'get').mockResolvedValue({ data: [SAMPLE_RECORD] });
    const list = await emergencyService.listMine(CITIZEN_USER);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('em-101');
  });

  it('listMine handles { emergencies: [...] }', async () => {
    const { emergencyService, api } = await loadLiveEmergencyService();
    vi.spyOn(api, 'get').mockResolvedValue({ data: { emergencies: [SAMPLE_RECORD] } });
    const list = await emergencyService.listMine(CITIZEN_USER);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe('em-101');
  });

  it('listMine handles { items: [...] }', async () => {
    const { emergencyService, api } = await loadLiveEmergencyService();
    vi.spyOn(api, 'get').mockResolvedValue({ data: { items: [SAMPLE_RECORD] } });
    const list = await emergencyService.listMine(CITIZEN_USER);
    expect(list).toHaveLength(1);
  });

  it('listMine handles { data: [...] }', async () => {
    const { emergencyService, api } = await loadLiveEmergencyService();
    vi.spyOn(api, 'get').mockResolvedValue({ data: { data: [SAMPLE_RECORD] } });
    const list = await emergencyService.listMine(CITIZEN_USER);
    expect(list).toHaveLength(1);
  });

  it('mapBackendEmergency unwraps { emergency }, { item }, { data }, and { data: { item } }', async () => {
    const { mapBackendEmergency } = await loadLiveEmergencyService();
    expect(mapBackendEmergency({ emergency: SAMPLE_RECORD }).id).toBe('em-101');
    expect(mapBackendEmergency({ item: SAMPLE_RECORD }).id).toBe('em-101');
    expect(mapBackendEmergency({ data: SAMPLE_RECORD }).id).toBe('em-101');
    expect(mapBackendEmergency({ data: { item: SAMPLE_RECORD } }).id).toBe('em-101');
  });

  it('mapBackendEmergency unwraps nested { data: { emergency: {...} } } and preserves dispatch fields', async () => {
    const { mapBackendEmergency } = await loadLiveEmergencyService();
    const mapped = mapBackendEmergency({
      data: {
        emergency: SAMPLE_RECORD,
        candidateCount: 2,
        candidates: [{ volunteerId: 'v1' }, { volunteerId: 'v2' }],
        dispatchStatus: 'awaiting_coordinator_approval',
      },
    });
    expect(mapped.id).toBe('em-101');
    expect(mapped.candidateCount).toBe(2);
    expect(mapped.candidates).toHaveLength(2);
    expect(mapped.dispatchStatus).toBe('awaiting_coordinator_approval');
  });

  it('normalizes id/emergencyId, status, priority, dates, and requiredAssistance', async () => {
    const { mapBackendEmergency } = await loadLiveEmergencyService();
    const mapped = mapBackendEmergency(SAMPLE_RECORD);
    expect(mapped.id).toBe('em-101');
    expect(mapped.category).toBe('MEDICAL');
    expect(mapped.priority).toBe('NORMAL');
    expect(mapped.status).toBe('SUBMITTED');
    expect(mapped.createdAt).toBe('2026-12-20T01:00:00Z');
    expect(mapped.updatedAt).toBe('2026-12-20T01:00:00Z');
    expect(mapped.requiredAssistance).toEqual(['first_aid']);

    const directId = mapBackendEmergency({
      id: 'RSQ555',
      category: 'FLOOD_RESCUE',
      priority: 'critical',
      status: 'en_route',
    });
    expect(directId.id).toBe('RSQ555');
    expect(directId.priority).toBe('CRITICAL');
    expect(directId.status).toBe('EN_ROUTE');
    expect(directId.createdAt).toBeNull();
  });

  it('normalizes coordinates from both flat latitude/longitude and coordinates { lat, lng }', async () => {
    const { mapBackendEmergency } = await loadLiveEmergencyService();
    const fromFlat = mapBackendEmergency(SAMPLE_RECORD);
    expect(fromFlat.latitude).toBe(13.0827);
    expect(fromFlat.longitude).toBe(80.2707);
    expect(fromFlat.coordinates).toEqual({ lat: 13.0827, lng: 80.2707 });

    const fromObj = mapBackendEmergency({
      id: 'RSQ777',
      coordinates: { lat: 12.99, lng: 80.25 },
    });
    expect(fromObj.latitude).toBe(12.99);
    expect(fromObj.longitude).toBe(80.25);
    expect(fromObj.coordinates).toEqual({ lat: 12.99, lng: 80.25 });
  });

  it('returns null safely for missing or malformed responses', async () => {
    const { mapBackendEmergency } = await loadLiveEmergencyService();
    expect(mapBackendEmergency(null)).toBeNull();
    expect(mapBackendEmergency(undefined)).toBeNull();
    expect(mapBackendEmergency('bad')).toBeNull();
    expect(mapBackendEmergency([])).toBeNull();
  });

  it('preserves existing mock mode behavior for listMine', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'true');
    vi.resetModules();
    const { emergencyService } = await import('../services/emergencyService');
    const list = await emergencyService.listMine(CITIZEN_USER);
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThan(0);
  });
});
