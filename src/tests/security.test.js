import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  askWebsiteAssistant,
  getActiveGroqKey,
  isGroqConfigured,
  transcribeAudioWithGroq,
} from '../services/assistantService';
import { api } from '../services/api';
import { ROLES } from '../utils/constants';

const VOLUNTEER_USER = {
  id: 'usr-vol-01',
  role: ROLES.VOLUNTEER,
  status: 'ACTIVE',
  fullName: 'Test Volunteer',
};

describe('Security Remediations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('never exposes VITE_GROQ_API_KEY or calls Groq from browser code', async () => {
    vi.stubEnv('VITE_GROQ_API_KEY', 'gsk_should_never_be_used');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    expect(getActiveGroqKey()).toBe('');
    expect(isGroqConfigured()).toBe(false);

    const transcribed = await transcribeAudioWithGroq(
      new Blob(['audio'], { type: 'audio/webm' }),
      'en'
    );
    expect(transcribed).toBeNull();

    const reply = await askWebsiteAssistant({
      message: 'How does ResQLink work?',
      context: { isAuthenticated: false, currentPath: '/' },
    });
    expect(typeof reply?.reply).toBe('string');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('propagates API errors from volunteerService in real API mode instead of returning mock data', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false');
    vi.stubEnv('VITE_AWS_REGION', 'ap-south-1');
    vi.stubEnv('VITE_COGNITO_USER_POOL_ID', 'ap-south-1_TestPool');
    vi.stubEnv('VITE_COGNITO_CLIENT_ID', 'test-client-id');
    vi.resetModules();

    const { volunteerService } = await import('../services/volunteerService');
    const { api: liveApi } = await import('../services/api');

    vi.spyOn(liveApi, 'get').mockRejectedValue({
      status: 404,
      code: 'HTTP_404',
      message: 'Volunteer profile not found',
    });
    vi.spyOn(liveApi, 'put').mockRejectedValue({
      status: 500,
      code: 'HTTP_500',
      message: 'Internal server error',
    });

    await expect(volunteerService.getProfile(VOLUNTEER_USER)).rejects.toMatchObject({
      status: 404,
    });
    await expect(
      volunteerService.saveProfile(VOLUNTEER_USER, { skills: ['FIRST_AID'] })
    ).rejects.toMatchObject({
      status: 500,
    });
    await expect(
      volunteerService.toggleAvailability(VOLUNTEER_USER, { available: true })
    ).rejects.toMatchObject({
      status: 500,
    });
  });

  it('keeps explicit mock mode working for volunteer profiles', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'true');
    vi.resetModules();
    const { volunteerService, resetMockVolunteerProfiles } = await import(
      '../services/volunteerService'
    );
    resetMockVolunteerProfiles();

    const profile = await volunteerService.getProfile(VOLUNTEER_USER);
    expect(profile.userId).toBe('usr-vol-01');
    expect(Array.isArray(profile.skills)).toBe(true);
    expect(api.get).toBeDefined();
  });
});
