import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { EmergencyMap } from '../components/maps/EmergencyMap';
import { AuthProvider } from '../context/AuthContext';
import { mapBackendAiSummary, mapBackendEmergency } from '../services/emergencyService';
import { locationService } from '../services/locationService';
import { resetMockEmergencies } from '../services/mocks/mockEmergencies';
import { SEEDED_MOCK_USERS } from '../services/mocks/mockUsers';
import { clearAllClientSessionData } from '../services/sessionCleanup';
import { ROLES } from '../utils/constants';

const VOLUNTEER = SEEDED_MOCK_USERS.find((u) => u.role === ROLES.VOLUNTEER);
const COORDINATOR = SEEDED_MOCK_USERS.find((u) => u.role === ROLES.COORDINATOR);
const ADMIN = SEEDED_MOCK_USERS.find((u) => u.role === ROLES.ADMIN);

function renderAs(path, user) {
  window.sessionStorage.setItem(
    'resqlink_mock_session_v1',
    JSON.stringify({
      user,
      idToken: `token-${user.id}`,
      issuedAt: new Date().toISOString(),
    })
  );

  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Phase 4 Integration', () => {
  beforeAll(() => {
    if (typeof window !== 'undefined' && !window.ResizeObserver) {
      window.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  beforeEach(() => {
    clearAllClientSessionData();
    resetMockEmergencies();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    clearAllClientSessionData();
  });

  it('maps Bedrock ai_analysis backend payload into frontend aiSummary and returns null when absent', () => {
    const mapped = mapBackendEmergency({
      id: 'RSQ2001',
      category: 'FLOOD_RESCUE',
      priority: 'CRITICAL',
      status: 'UNDER_REVIEW',
      locality: 'Velachery',
      ai_analysis: {
        detectedCategory: 'FLOOD_RESCUE',
        urgency: 'CRITICAL',
        keyDetails: ['Three people stranded on first floor'],
        confidence: 0.91,
      },
    });

    expect(mapped.aiSummary).toEqual({
      modelLabel: 'Automated intake summary',
      extractedNeeds: ['Three people stranded on first floor'],
      detectedRiskFactors: [
        'Detected category: FLOOD_RESCUE',
        'Suggested urgency: CRITICAL',
      ],
      confidenceNote: 'Automated confidence score: 91% (for coordinator review).',
    });

    expect(mapBackendAiSummary({ id: 'RSQ2002' })).toBeNull();
  });

  it('builds Amazon Location style URL when configured and falls back cleanly when unconfigured', () => {
    expect(locationService.hasLiveMapConfig()).toBe(false);
    expect(locationService.buildMapStyleUrl()).toBeNull();

    vi.stubEnv('VITE_MAP_NAME', 'resqlink-chennai-map');
    vi.stubEnv('VITE_AWS_REGION', 'ap-south-1');
    vi.stubEnv('VITE_MAP_API_KEY', 'public-tile-key');

    expect(locationService.hasLiveMapConfig()).toBe(true);
    expect(locationService.buildMapStyleUrl()).toBe(
      'https://maps.geo.ap-south-1.amazonaws.com/maps/v0/maps/resqlink-chennai-map/style-descriptor?key=public-tile-key'
    );
  });

  it('renders EmergencyMap fallback and displays optional volunteer marker only when provided', () => {
    const { rerender } = render(
      <EmergencyMap
        coordinates={{ lat: 13.0067, lng: 80.2564 }}
        locality="Adyar"
        address="14, 2nd Crescent Park Rd"
        category="FLOOD_RESCUE"
        priority="CRITICAL"
      />
    );

    expect(screen.getByText('Coordinate fallback view')).toBeInTheDocument();
    expect(screen.getByText('13.00670, 80.25640')).toBeInTheDocument();
    expect(screen.queryByText('V')).not.toBeInTheDocument();

    rerender(
      <EmergencyMap
        coordinates={{ lat: 13.0067, lng: 80.2564 }}
        locality="Adyar"
        category="FLOOD_RESCUE"
        priority="CRITICAL"
        volunteerLocation={{ lat: 13.01, lng: 80.25 }}
      />
    );

    expect(screen.getByText('V')).toBeInTheDocument();
  });

  it('wires Volunteer portal and Coordinator/Admin placeholder consoles to role-scoped services', async () => {
    const { unmount: u1 } = renderAs('/volunteer/dashboard', VOLUNTEER);
    await screen.findByRole('heading', { name: 'Volunteer assignments' });
    await screen.findByText('RSQ1099');
    await screen.findByText('RSQ1042');
    u1();

    const { unmount: u2 } = renderAs('/coordinator/dashboard', COORDINATOR);
    await screen.findByRole('heading', { name: /Coordinator Dispatch Console/i });
    const coordCount = await screen.findByText(/4 of 4 requests/i);
    expect(coordCount).toBeInTheDocument();
    u2();

    const { unmount: u3 } = renderAs('/admin/dashboard', ADMIN);
    const adminText = await screen.findByText(/Service check OK/i);
    expect(adminText.textContent).toMatch(/Accounts visible to administrator: 5/i);
    u3();
  });
});
