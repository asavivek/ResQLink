import { Amplify } from 'aws-amplify';
import {
  confirmResetPassword,
  confirmSignUp as amplifyConfirmSignUp,
  fetchAuthSession,
  getCurrentUser as amplifyGetCurrentUser,
  resetPassword,
  signIn as amplifySignIn,
  signOut as amplifySignOut,
  signUp as amplifySignUp,
} from 'aws-amplify/auth';
import { api } from './api';
import { mockAuthProvider } from './mocks/mockAuth';
import { ACCOUNT_STATUSES, ROLES } from '../utils/constants';

const region = import.meta.env.VITE_AWS_REGION || '';
const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID || '';
const userPoolClientId = import.meta.env.VITE_COGNITO_CLIENT_ID || '';
const apiUrl = import.meta.env.VITE_API_URL || '';

const hasCognitoConfig = Boolean(region && userPoolId && userPoolClientId);

export function getLiveConfigErrors() {
  const missing = [];
  if (!apiUrl) missing.push('VITE_API_URL');
  if (!region) missing.push('VITE_AWS_REGION');
  if (!userPoolId) missing.push('VITE_COGNITO_USER_POOL_ID');
  if (!userPoolClientId) missing.push('VITE_COGNITO_CLIENT_ID');
  return missing;
}

export const isExplicitMockMode = import.meta.env.VITE_USE_MOCKS === 'true';

// Never silently fall back to mock mode when VITE_USE_MOCKS is explicitly 'false'.
export const isMockAuthMode =
  import.meta.env.VITE_USE_MOCKS === 'false'
    ? false
    : isExplicitMockMode || !hasCognitoConfig;

let amplifyConfigured = false;

export function ensureAmplifyConfigured() {
  if (isMockAuthMode || amplifyConfigured) return;
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
      },
    },
  });
  amplifyConfigured = true;
}

function normalizeStatus(rawStatus) {
  if (!rawStatus) return ACCOUNT_STATUSES.ACTIVE;
  if (rawStatus === 'PENDING_APPROVAL') return ACCOUNT_STATUSES.PENDING;
  return rawStatus;
}

function extractRoleFromClaims(payload) {
  const validRoles = Object.values(ROLES);
  const groups = payload?.['cognito:groups'];
  const normalizedGroups = Array.isArray(groups)
    ? groups
    : typeof groups === 'string'
      ? groups.split(',')
      : [];

  for (const group of normalizedGroups) {
    const candidate = String(group || '').trim().toUpperCase();
    if (validRoles.includes(candidate)) {
      return candidate;
    }
  }

  const customRole = String(payload?.['custom:role'] || '').trim().toUpperCase();
  if (customRole && validRoles.includes(customRole)) {
    return customRole;
  }
  return ROLES.CITIZEN;
}

function formatIndianPhoneE164(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return String(phone || '').trim();
}

async function resolveCognitoUser() {
  ensureAmplifyConfigured();
  const current = await amplifyGetCurrentUser();
  const session = await fetchAuthSession();
  const idToken = session?.tokens?.idToken;
  const payload = idToken?.payload || {};

  const baseUser = {
    id: payload.sub || current.userId,
    fullName: payload.name || current.username || 'User',
    email: payload.email || current.signInDetails?.loginId || '',
    phone: payload.phone_number || '',
    role: extractRoleFromClaims(payload),
    status: normalizeStatus(payload['custom:status']),
    preferredLanguage: payload['custom:preferred_language'] || 'en',
    locality: payload['custom:locality'] || '',
    verified: true,
  };

  // Enrich with authoritative backend profile when API URL is configured
  if (import.meta.env.VITE_API_URL) {
    try {
      const { data } = await api.get('/users/me');
      if (data) {
        return {
          ...baseUser,
          ...data,
          status: normalizeStatus(data.status || baseUser.status),
        };
      }
    } catch {
      // Fall back to verified Cognito claims if /users/me is unavailable
    }
  }

  return baseUser;
}

export const authService = {
  isMockMode: isMockAuthMode,

  getDevPortalUsers(portalKind) {
    if (!import.meta.env.DEV || !isMockAuthMode) return [];
    return mockAuthProvider.getUsersForPortal(portalKind);
  },

  async signUp({ fullName, email, phone, role, preferredLanguage, password }) {
    if (isMockAuthMode) {
      return mockAuthProvider.signUp({ fullName, email, phone, role, preferredLanguage });
    }

    ensureAmplifyConfigured();
    const safeRole = role === ROLES.VOLUNTEER ? ROLES.VOLUNTEER : ROLES.CITIZEN;
    const result = await amplifySignUp({
      username: email.trim().toLowerCase(),
      password,
      options: {
        userAttributes: {
          email: email.trim().toLowerCase(),
          name: fullName.trim(),
          phone_number: formatIndianPhoneE164(phone),
          'custom:role': safeRole,
          'custom:preferred_language': preferredLanguage || 'en',
        },
      },
    });

    return {
      userSub: result.userId,
      role: safeRole,
      userConfirmed: result.isSignUpComplete,
      deliveryDestination: email.trim().toLowerCase(),
    };
  },

  async confirmSignUp({ email, code }) {
    if (isMockAuthMode) {
      return mockAuthProvider.confirmSignUp({ email, code });
    }

    ensureAmplifyConfigured();
    const result = await amplifyConfirmSignUp({
      username: email.trim().toLowerCase(),
      confirmationCode: String(code).trim(),
    });
    return { confirmed: result.isSignUpComplete };
  },

  async signIn({ email, password }) {
    if (isMockAuthMode) {
      return mockAuthProvider.signIn({ email, password });
    }

    ensureAmplifyConfigured();
    await amplifySignIn({
      username: email.trim().toLowerCase(),
      password,
    });
    return resolveCognitoUser();
  },

  async signOut() {
    if (isMockAuthMode) {
      return mockAuthProvider.signOut();
    }

    ensureAmplifyConfigured();
    await amplifySignOut();
  },

  async forgotPassword({ email }) {
    if (isMockAuthMode) {
      return mockAuthProvider.forgotPassword({ email });
    }

    ensureAmplifyConfigured();
    const result = await resetPassword({
      username: email.trim().toLowerCase(),
    });
    return {
      deliveryDestination:
        result?.nextStep?.codeDeliveryDetails?.destination || email.trim().toLowerCase(),
    };
  },

  async confirmForgotPassword({ email, code, newPassword }) {
    if (isMockAuthMode) {
      return mockAuthProvider.confirmForgotPassword({ email, code, newPassword });
    }

    ensureAmplifyConfigured();
    await confirmResetPassword({
      username: email.trim().toLowerCase(),
      confirmationCode: String(code).trim(),
      newPassword,
    });
    return { reset: true };
  },

  async getCurrentUser() {
    if (isMockAuthMode) {
      return mockAuthProvider.getCurrentUser();
    }

    try {
      return await resolveCognitoUser();
    } catch {
      return null;
    }
  },

  async getIdToken() {
    if (isMockAuthMode) {
      return mockAuthProvider.getIdToken();
    }

    try {
      ensureAmplifyConfigured();
      const session = await fetchAuthSession();
      return session?.tokens?.idToken?.toString() || null;
    } catch {
      return null;
    }
  },
};
