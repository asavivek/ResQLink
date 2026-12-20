import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROLES } from '../utils/constants';

const CITIZEN_USER = {
  id: 'usr-cit-01',
  role: ROLES.CITIZEN,
  status: 'ACTIVE',
  fullName: 'Test Citizen',
};

describe('Live AWS Mode Configuration Guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('does not silently enable mock mode when VITE_USE_MOCKS=false even if Cognito vars are missing', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    vi.stubEnv('VITE_API_URL', '');
    vi.stubEnv('VITE_AWS_REGION', '');
    vi.stubEnv('VITE_COGNITO_USER_POOL_ID', '');
    vi.stubEnv('VITE_COGNITO_CLIENT_ID', '');
    vi.resetModules();

    const { isMockAuthMode, getLiveConfigErrors } = await import('../services/authService');
    expect(isMockAuthMode).toBe(false);
    expect(getLiveConfigErrors()).toEqual([
      'VITE_API_URL',
      'VITE_AWS_REGION',
      'VITE_COGNITO_USER_POOL_ID',
      'VITE_COGNITO_CLIENT_ID',
    ]);
  });

  it('reports zero missing vars when all live AWS variables are configured', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    vi.stubEnv('VITE_API_URL', 'https://example-id.execute-api.ap-southeast-2.amazonaws.com');
    vi.stubEnv('VITE_AWS_REGION', 'ap-southeast-2');
    vi.stubEnv('VITE_COGNITO_USER_POOL_ID', 'ap-southeast-2_Example');
    vi.stubEnv('VITE_COGNITO_CLIENT_ID', 'exampleclientid123');
    vi.resetModules();

    const { isMockAuthMode, getLiveConfigErrors } = await import('../services/authService');
    expect(isMockAuthMode).toBe(false);
    expect(getLiveConfigErrors()).toEqual([]);
  });

  it('calls live POST /emergencies and propagates errors instead of returning a mock RSQ ID', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    vi.stubEnv('VITE_API_URL', 'https://example-id.execute-api.ap-southeast-2.amazonaws.com');
    vi.stubEnv('VITE_AWS_REGION', 'ap-southeast-2');
    vi.stubEnv('VITE_COGNITO_USER_POOL_ID', 'ap-southeast-2_Example');
    vi.stubEnv('VITE_COGNITO_CLIENT_ID', 'exampleclientid123');
    vi.resetModules();

    const { emergencyService } = await import('../services/emergencyService');
    const { api } = await import('../services/api');

    const postSpy = vi.spyOn(api, 'post').mockRejectedValue({
      status: 500,
      code: 'HTTP_500',
      message: 'Backend unavailable',
    });

    await expect(
      emergencyService.create(CITIZEN_USER, {
        category: 'MEDICAL',
        priority: 'HIGH',
        description: 'Live API error test emergency',
        coordinates: { lat: 13.0827, lng: 80.2707 },
        requiredAssistance: ['MEDICAL_FIRST_AID'],
        preferredLanguage: 'en',
      })
    ).rejects.toMatchObject({ status: 500, message: 'Backend unavailable' });

    expect(postSpy).toHaveBeenCalledWith(
      '/emergencies',
      expect.objectContaining({
        category: 'medical',
        priority: 'high',
        latitude: 13.0827,
        longitude: 80.2707,
      })
    );
  });

  it('maps successful live POST /emergencies response into frontend emergency shape', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    vi.stubEnv('VITE_API_URL', 'https://example-id.execute-api.ap-southeast-2.amazonaws.com');
    vi.stubEnv('VITE_AWS_REGION', 'ap-southeast-2');
    vi.stubEnv('VITE_COGNITO_USER_POOL_ID', 'ap-southeast-2_Example');
    vi.stubEnv('VITE_COGNITO_CLIENT_ID', 'exampleclientid123');
    vi.resetModules();

    const { emergencyService } = await import('../services/emergencyService');
    const { api } = await import('../services/api');

    vi.spyOn(api, 'post').mockResolvedValue({
      data: {
        emergency: {
          emergencyId: 'live-em-999',
          category: 'medical',
          priority: 'critical',
          description: 'Live emergency confirmed',
          latitude: 13.0827,
          longitude: 80.2707,
          requiredSkills: ['medical'],
          preferredLanguage: 'en',
          status: 'pending',
          createdAt: '2026-12-20T00:00:00+00:00',
        },
        candidateCount: 1,
        candidates: [{ volunteerId: 'v-1' }],
        dispatchStatus: 'awaiting_coordinator_approval',
      },
    });

    const created = await emergencyService.create(CITIZEN_USER, {
      category: 'MEDICAL',
      priority: 'CRITICAL',
      description: 'Live emergency confirmed',
      coordinates: { lat: 13.0827, lng: 80.2707 },
      requiredAssistance: ['medical'],
      preferredLanguage: 'en',
    });

    expect(created.id).toBe('live-em-999');
    expect(created.status).toBe('SUBMITTED');
    expect(created.category).toBe('MEDICAL');
    expect(created.priority).toBe('CRITICAL');
  });
});
