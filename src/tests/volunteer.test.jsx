import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { AuthProvider } from '../context/AuthContext';
import { resetMockEmergencies } from '../services/mocks/mockEmergencies';
import { SEEDED_MOCK_USERS } from '../services/mocks/mockUsers';
import { clearAllClientSessionData } from '../services/sessionCleanup';
import {
  resetMockVolunteerProfiles,
  volunteerService,
} from '../services/volunteerService';
import { ROLES } from '../utils/constants';
import { ForbiddenError } from '../utils/permissions';

const KARTHIK = SEEDED_MOCK_USERS.find((u) => u.role === ROLES.VOLUNTEER);
const PRIYA = SEEDED_MOCK_USERS.find((u) => u.role === ROLES.CITIZEN && u.id === 'usr-cit-01');

function renderVolunteerRoute(path) {
  window.sessionStorage.setItem(
    'resqlink_mock_session_v1',
    JSON.stringify({
      user: KARTHIK,
      idToken: 'volunteer-test-token',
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

describe('Volunteer Portal Module (Hector)', () => {
  beforeEach(() => {
    clearAllClientSessionData();
    resetMockEmergencies();
    resetMockVolunteerProfiles();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    clearAllClientSessionData();
  });

  it('1. Masks address/contact on ASSIGNED offer and unlocks them on ACCEPT', async () => {
    const user = userEvent.setup();
    renderVolunteerRoute('/volunteer/dashboard');

    await screen.findByRole('heading', { name: 'Volunteer assignments' });
    await screen.findByText('RSQ1099');

    // Pre-accept privacy: Luz Church Road must NOT be visible before accepting RSQ1099
    expect(screen.queryByText(/9, Luz Church Road/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Privacy lock: exact street address/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Accept assignment/i }));

    await waitFor(() => {
      expect(screen.getByText(/9, Luz Church Road/i)).toBeInTheDocument();
    });
  });

  it('2. Advances active mission status from EN_ROUTE to IN_PROGRESS and RESOLVED', async () => {
    const user = userEvent.setup();
    renderVolunteerRoute('/volunteer/dashboard');

    await screen.findByText('RSQ1042');
    await user.click(screen.getByRole('button', { name: /Check In On Site/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Mark Resolved/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Mark Resolved/i }));
    await screen.findByRole('heading', { name: /Complete assignment RSQ1042/i });
    await user.click(screen.getByRole('button', { name: /Confirm resolved/i }));

    await waitFor(() => {
      expect(screen.queryByText('RSQ1042')).not.toBeInTheDocument();
    });
  });

  it('3. Updates volunteer profile skills, availability settings, and displays task history', async () => {
    const user = userEvent.setup();

    const { unmount: unmountProfile } = renderVolunteerRoute('/volunteer/profile');
    await screen.findByRole('heading', { name: /Volunteer skills & profile/i });
    await user.click(screen.getByRole('button', { name: /Doctor \/ EMT \/ Paramedic/i }));
    await user.click(screen.getByRole('button', { name: /Save volunteer profile/i }));
    await screen.findByText(/Volunteer skills and profile saved/i);
    unmountProfile();

    const { unmount: unmountAvail } = renderVolunteerRoute('/volunteer/availability');
    await screen.findByRole('heading', { name: 'Duty availability' });
    await user.click(screen.getByRole('button', { name: 'Off duty' }));
    await user.click(screen.getByRole('button', { name: /Save availability/i }));
    await screen.findByText(/Duty status saved: Off duty/i);
    unmountAvail();

    renderVolunteerRoute('/volunteer/history');
    await screen.findByRole('heading', { name: /Completed volunteer tasks/i });
    await screen.findByText('RSQ1036');
  });

  it('4. Enforces RBAC permissions at volunteerService layer', async () => {
    await expect(volunteerService.getProfile(PRIYA)).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      volunteerService.toggleAvailability(PRIYA, { available: true })
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
