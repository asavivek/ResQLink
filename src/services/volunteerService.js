import { api } from './api';
import { isMockAuthMode } from './authService';
import { assertPermission } from '../utils/permissions';

export const VOLUNTEER_SKILL_OPTIONS = [
  { code: 'FIRST_AID', label: 'Medical first aid' },
  { code: 'DOCTOR_EMT', label: 'Doctor / EMT / Paramedic' },
  { code: 'BOAT_RESCUE', label: 'Boat / flood water rescue' },
  { code: 'DRIVER_TRANSPORT', label: 'Emergency driver & vehicle' },
  { code: 'FOOD_DISTRIBUTION', label: 'Food & clean water delivery' },
  { code: 'SHELTER_SUPPORT', label: 'Shelter setup & elder care' },
  { code: 'TRANSLATION', label: 'Multilingual translation' },
  { code: 'LOGISTICS', label: 'Relief supply logistics' },
];

const SEEDED_VOLUNTEER_PROFILES = {
  'usr-vol-01': {
    userId: 'usr-vol-01',
    fullName: 'Karthik Subramanian',
    phone: '+919840223344',
    skills: ['FIRST_AID', 'BOAT_RESCUE', 'FOOD_DISTRIBUTION'],
    languages: ['ta', 'en'],
    experienceLevel: 'TRAINED_RESPONDER',
    travelRadiusKm: 10,
    available: true,
    locationSharingConsent: true,
    locality: 'Velachery, Chennai',
    coordinates: { lat: 12.9756, lng: 80.2207 },
    reliabilityScore: 92,
    activeHoursToday: 2.5,
    completedCount: 14,
    updatedAt: '2026-12-17T04:30:00.000Z',
  },
};

let mockProfiles = { ...SEEDED_VOLUNTEER_PROFILES };

export function resetMockVolunteerProfiles() {
  mockProfiles = Object.fromEntries(
    Object.entries(SEEDED_VOLUNTEER_PROFILES).map(([k, v]) => [
      k,
      { ...v, skills: [...v.skills], languages: [...v.languages], coordinates: { ...v.coordinates } },
    ])
  );
}

function getOrSeedProfile(user) {
  if (!mockProfiles[user.id]) {
    mockProfiles[user.id] = {
      userId: user.id,
      fullName: user.fullName || 'Volunteer',
      phone: user.phone || '',
      skills: ['FIRST_AID'],
      languages: [user.preferredLanguage || 'en'],
      experienceLevel: 'COMMUNITY_VOLUNTEER',
      travelRadiusKm: 10,
      available: false,
      locationSharingConsent: false,
      locality: user.locality || 'Chennai',
      coordinates: null,
      reliabilityScore: 80,
      activeHoursToday: 0,
      completedCount: 0,
      updatedAt: new Date().toISOString(),
    };
  }
  const profile = mockProfiles[user.id];
  return {
    ...profile,
    skills: [...profile.skills],
    languages: [...profile.languages],
    coordinates: profile.coordinates ? { ...profile.coordinates } : null,
  };
}

export const volunteerService = {
  async register(payload) {
    if (isMockAuthMode) {
      return {
        message: 'Volunteer registered successfully',
        volunteer: {
          volunteerId: `mock-vol-${Date.now()}`,
          availability: 'offline',
          verified: false,
          createdAt: new Date().toISOString(),
        },
      };
    }

    const { data } = await api.post('/volunteers', payload);
    return data;
  },

  async getProfile(user) {
    assertPermission(user, 'volunteer:profile_edit', 'Only active volunteer accounts may view volunteer profile.');
    if (isMockAuthMode) {
      return getOrSeedProfile(user);
    }
    const { data } = await api.get('/volunteer/profile');
    return data;
  },

  async saveProfile(user, payload) {
    assertPermission(user, 'volunteer:profile_edit', 'You do not have permission to edit this volunteer profile.');
    const normalized = {
      skills: Array.isArray(payload.skills) ? payload.skills : [],
      languages: Array.isArray(payload.languages) ? payload.languages : ['en'],
      experienceLevel: payload.experienceLevel || 'COMMUNITY_VOLUNTEER',
      travelRadiusKm: Number(payload.travelRadiusKm || 10),
      available: Boolean(payload.available),
      locationSharingConsent: Boolean(payload.locationSharingConsent),
      locality: String(payload.locality || '').trim(),
      coordinates: payload.coordinates || null,
    };

    if (isMockAuthMode) {
      const existing = getOrSeedProfile(user);
      const updated = {
        ...existing,
        ...normalized,
        updatedAt: new Date().toISOString(),
      };
      mockProfiles[user.id] = updated;
      return { ...updated };
    }

    const { data } = await api.put('/volunteer/profile', normalized);
    return data;
  },

  async toggleAvailability(user, { available, travelRadiusKm, locationSharingConsent, locality, coordinates }) {
    assertPermission(user, 'volunteer:toggle_availability', 'You do not have permission to change duty availability.');
    if (isMockAuthMode) {
      const existing = getOrSeedProfile(user);
      const updated = {
        ...existing,
        available: Boolean(available),
        ...(travelRadiusKm !== undefined ? { travelRadiusKm: Number(travelRadiusKm) } : {}),
        ...(locationSharingConsent !== undefined ? { locationSharingConsent: Boolean(locationSharingConsent) } : {}),
        ...(locality !== undefined ? { locality: String(locality).trim() } : {}),
        ...(coordinates !== undefined ? { coordinates } : {}),
        updatedAt: new Date().toISOString(),
      };
      mockProfiles[user.id] = updated;
      return { ...updated };
    }

    const { data } = await api.put('/volunteer/profile', {
      available: Boolean(available),
      ...(travelRadiusKm !== undefined ? { travelRadiusKm: Number(travelRadiusKm) } : {}),
      ...(locationSharingConsent !== undefined ? { locationSharingConsent: Boolean(locationSharingConsent) } : {}),
      ...(locality !== undefined ? { locality: String(locality).trim() } : {}),
    });
    return data;
  },
};
