import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { dispatchService } from '../services/dispatchService';
import { mockCoordinatorStore } from '../services/mocks/mockCoordinatorData';
import { resetMockEmergencies } from '../services/mocks/mockEmergencies';
import { SEEDED_MOCK_USERS } from '../services/mocks/mockUsers';
import { clearAllClientSessionData } from '../services/sessionCleanup';
import { ROLES } from '../utils/constants';
import { ForbiddenError } from '../utils/permissions';
import {
  buildDispatchRoutesGeoJson,
  CHENNAI_MAP_BOUNDS,
  projectChennaiCoordinates,
} from '../pages/coordinator/components/map/mapProjection';

const COORDINATOR_USER = SEEDED_MOCK_USERS.find((u) => u.role === ROLES.COORDINATOR);
const CITIZEN_USER = SEEDED_MOCK_USERS.find((u) => u.role === ROLES.CITIZEN);

function seedSession(user) {
  if (!user) {
    window.sessionStorage.clear();
    return;
  }
  window.sessionStorage.setItem(
    'resqlink_mock_session_v1',
    JSON.stringify({
      user,
      idToken: `test-token-${user.id}`,
      issuedAt: new Date().toISOString(),
    })
  );
}

function renderCoordinatorAt(path, user = COORDINATOR_USER) {
  seedSession(user);
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>
  );
}

describe('Coordinator Dashboard Integration (Raj Module)', () => {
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
    mockCoordinatorStore.reset();
  });

  afterEach(() => {
    clearAllClientSessionData();
  });

  it('1. Loads Coordinator Dashboard KPIs, charts, queue, and filters emergencies', async () => {
    renderCoordinatorAt('/coordinator/dashboard');

    expect(
      await screen.findByRole('heading', { name: /Coordinator Dispatch Console/i })
    ).toBeInTheDocument();

    expect(
      await screen.findByText('Incident Volume and Resolution Trend')
    ).toBeInTheDocument();
    expect(screen.getByText('Volunteer Fleet Status')).toBeInTheDocument();
    expect(await screen.findByText('RSQ1042')).toBeInTheDocument();

    const searchInput = screen.getByLabelText('Search emergency queue');
    fireEvent.change(searchInput, { target: { value: 'nonexistent-search-term' } });

    await waitFor(() => {
      expect(screen.getByText('No matching emergency requests')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(await screen.findByText('RSQ1041')).toBeInTheDocument();
  });

  it('2. Dispatches a standby volunteer from the emergency queue', async () => {
    renderCoordinatorAt('/coordinator/dashboard');

    expect(await screen.findByText('RSQ1041')).toBeInTheDocument();
    const assignSelect = screen.getByLabelText('Assign volunteer to RSQ1041');

    fireEvent.change(assignSelect, { target: { value: 'usr-vol-02' } });

    await waitFor(() => {
      expect(screen.getByText(/Assigned responder usr-vol-02 to RSQ1041/i)).toBeInTheDocument();
    });
  });

  it('3. Renders Volunteer Monitoring and filters by zone', async () => {
    renderCoordinatorAt('/coordinator/volunteers');

    expect(
      await screen.findByRole('heading', { name: /Volunteer Monitoring/i })
    ).toBeInTheDocument();
    expect(await screen.findByText('Karthik Subramanian')).toBeInTheDocument();
    expect(screen.getByText('Divya Krishnan')).toBeInTheDocument();

    const zoneSelect = screen.getByLabelText('Filter volunteers by zone');
    fireEvent.change(zoneSelect, { target: { value: 'Mylapore' } });

    await waitFor(() => {
      expect(screen.getByText('Senthil Kumar')).toBeInTheDocument();
      expect(screen.queryByText('Divya Krishnan')).not.toBeInTheDocument();
    });
  });

  it('4. Renders Relief Resources and allocates supplies to an active emergency', async () => {
    renderCoordinatorAt('/coordinator/resources');

    expect(
      await screen.findByRole('heading', { name: /Relief Resources and Sector Analytics/i })
    ).toBeInTheDocument();
    expect(await screen.findByText('Potable Water Cans (20L)')).toBeInTheDocument();

    const allocateButtons = screen.getAllByRole('button', { name: /Allocate 2/i });
    fireEvent.click(allocateButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Allocated 2 cans of Potable Water Cans/i)).toBeInTheDocument();
    });
  });

  it('5. Renders Live Coordinator Map fallback when AWS map env vars are unset and inspects a pin', async () => {
    renderCoordinatorAt('/coordinator/map');

    expect(
      await screen.findByRole('heading', { name: /Live Incident and Responder Map/i })
    ).toBeInTheDocument();
    expect(await screen.findByTestId('coordinator-fallback-map')).toBeInTheDocument();

    const pinButton = await screen.findByLabelText(/Incident RSQ1041/i);
    fireEvent.click(pinButton);

    expect(await screen.findByText(/Select standby volunteer to dispatch/i)).toBeInTheDocument();
  });

  it('6. Renders Escalations page and acknowledges an alert', async () => {
    renderCoordinatorAt('/coordinator/escalations');

    expect(
      await screen.findByRole('heading', { name: /Critical Alerts and Escalations/i })
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Unassigned High-Priority Medical Request')
    ).toBeInTheDocument();

    const ackButtons = screen.getAllByRole('button', { name: 'Acknowledge' });
    fireEvent.click(ackButtons[0]);

    await waitFor(() => {
      expect(screen.getAllByText('Acknowledged').length).toBeGreaterThan(0);
    });
  });

  it('7. Enforces coordinator permissions on dispatchService and validates map projection helpers', async () => {
    await expect(dispatchService.listVolunteers(CITIZEN_USER)).rejects.toBeInstanceOf(
      ForbiddenError
    );
    await expect(dispatchService.listResources(CITIZEN_USER)).rejects.toBeInstanceOf(
      ForbiddenError
    );

    const center = projectChennaiCoordinates({
      lat: (CHENNAI_MAP_BOUNDS.minLat + CHENNAI_MAP_BOUNDS.maxLat) / 2,
      lng: (CHENNAI_MAP_BOUNDS.minLng + CHENNAI_MAP_BOUNDS.maxLng) / 2,
    });
    expect(center.x).toBeCloseTo(50, 0);
    expect(center.y).toBeCloseTo(50, 0);

    const geojson = buildDispatchRoutesGeoJson(
      [
        {
          id: 'RSQ1042',
          status: 'EN_ROUTE',
          coordinates: { lat: 13.0067, lng: 80.2564 },
          assignedVolunteer: { id: 'usr-vol-01' },
        },
      ],
      [{ id: 'usr-vol-01', coordinates: { lat: 13.0048, lng: 80.2512 } }]
    );
    expect(geojson.features).toHaveLength(1);
    expect(geojson.features[0].geometry.type).toBe('LineString');
  });
});
