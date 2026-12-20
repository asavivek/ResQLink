import { api } from './api';
import { isMockAuthMode } from './authService';
import { mockEmergencyStore } from './mocks/mockEmergencies';
import { registerSessionCleanup } from './sessionCleanup';
import { assertPermission } from '../utils/permissions';

let emergencyCache = new Map();

registerSessionCleanup(() => {
  emergencyCache = new Map();
});

export function mapBackendAiSummary(raw) {
  if (raw?.aiSummary) return raw.aiSummary;
  const ai = raw?.ai_analysis;
  if (!ai) return null;

  const extractedNeeds = Array.isArray(ai.keyDetails)
    ? ai.keyDetails
    : Array.isArray(ai.extractedNeeds)
      ? ai.extractedNeeds
      : [];

  const detectedRiskFactors = [];
  if (ai.detectedCategory) {
    detectedRiskFactors.push(`Detected category: ${ai.detectedCategory}`);
  }
  if (ai.urgency) {
    detectedRiskFactors.push(`Suggested urgency: ${ai.urgency}`);
  }

  const confidenceNote =
    typeof ai.confidence === 'number'
      ? `Automated confidence score: ${Math.round(ai.confidence * 100)}% (for coordinator review).`
      : ai.confidenceNote || 'Extracted from citizen description for coordinator review.';

  return {
    modelLabel: ai.modelLabel || 'Automated intake summary',
    extractedNeeds,
    detectedRiskFactors,
    confidenceNote,
  };
}

const FRONTEND_TO_BACKEND_CATEGORY = {
  MEDICAL: 'medical',
  FOOD: 'food',
  SHELTER: 'shelter',
  FLOOD_RESCUE: 'rescue',
  FIRE: 'rescue',
  MISSING_PERSON: 'rescue',
  OTHER: 'rescue',
  TRANSPORTATION: 'transport',
};

const BACKEND_TO_FRONTEND_CATEGORY = {
  medical: 'MEDICAL',
  food: 'FOOD',
  shelter: 'SHELTER',
  rescue: 'FLOOD_RESCUE',
  transport: 'TRANSPORTATION',
};

const FRONTEND_TO_BACKEND_PRIORITY = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  NORMAL: 'low',
  LOW: 'low',
};

const BACKEND_TO_FRONTEND_PRIORITY = {
  critical: 'CRITICAL',
  high: 'HIGH',
  medium: 'MEDIUM',
  low: 'NORMAL',
};

const BACKEND_TO_FRONTEND_STATUS = {
  pending: 'SUBMITTED',
  assigned: 'ASSIGNED',
  accepted: 'ACCEPTED',
  en_route: 'EN_ROUTE',
  in_progress: 'IN_PROGRESS',
  resolved: 'RESOLVED',
  escalated: 'ESCALATED',
};

export function toBackendEmergencyPayload(payload = {}) {
  const rawCategory = String(payload.category || '').trim();
  const category =
    FRONTEND_TO_BACKEND_CATEGORY[rawCategory.toUpperCase()] ||
    rawCategory.toLowerCase();

  const rawPriority = String(payload.priority || 'medium').trim();
  const priority =
    FRONTEND_TO_BACKEND_PRIORITY[rawPriority.toUpperCase()] ||
    rawPriority.toLowerCase();

  const latitude =
    typeof payload.latitude === 'number'
      ? payload.latitude
      : typeof payload.coordinates?.lat === 'number'
        ? payload.coordinates.lat
        : null;

  const longitude =
    typeof payload.longitude === 'number'
      ? payload.longitude
      : typeof payload.coordinates?.lng === 'number'
        ? payload.coordinates.lng
        : null;

  const requiredSkills = Array.isArray(payload.requiredSkills)
    ? payload.requiredSkills
    : Array.isArray(payload.requiredAssistance)
      ? payload.requiredAssistance
      : [];

  return {
    category,
    priority,
    description: String(payload.description || '').trim(),
    latitude,
    longitude,
    requiredSkills,
    preferredLanguage: payload.preferredLanguage || null,
  };
}

function toFiniteNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function unwrapEmergencyRecord(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.emergency && typeof raw.emergency === 'object' && !Array.isArray(raw.emergency)) {
    return raw.emergency;
  }
  if (raw.item && typeof raw.item === 'object' && !Array.isArray(raw.item)) {
    return raw.item;
  }
  if (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)) {
    if (raw.data.emergency && typeof raw.data.emergency === 'object' && !Array.isArray(raw.data.emergency)) {
      return raw.data.emergency;
    }
    if (raw.data.item && typeof raw.data.item === 'object' && !Array.isArray(raw.data.item)) {
      return raw.data.item;
    }
    return raw.data;
  }
  return raw;
}

export function mapBackendEmergency(raw) {
  const record = unwrapEmergencyRecord(raw);
  if (!record) return null;

  const wrapper =
    raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)
      ? raw.data
      : raw;

  const rawCategory = String(record.category || '').trim();
  const category =
    BACKEND_TO_FRONTEND_CATEGORY[rawCategory.toLowerCase()] || rawCategory.toUpperCase();

  const rawPriority = String(record.priority || '').trim();
  const priority =
    BACKEND_TO_FRONTEND_PRIORITY[rawPriority.toLowerCase()] || rawPriority.toUpperCase();

  const rawStatus = String(record.status || '').trim();
  const status =
    BACKEND_TO_FRONTEND_STATUS[rawStatus.toLowerCase()] || rawStatus.toUpperCase();

  const coordLat = toFiniteNumber(record.coordinates?.lat);
  const coordLng = toFiniteNumber(record.coordinates?.lng);
  const flatLat = toFiniteNumber(record.latitude);
  const flatLng = toFiniteNumber(record.longitude);

  const latitude = coordLat ?? flatLat;
  const longitude = coordLng ?? flatLng;
  const coordinates =
    latitude !== null && longitude !== null
      ? { lat: latitude, lng: longitude }
      : null;

  const createdAt = record.createdAt ?? record.reportedAt ?? null;
  const updatedAt = record.updatedAt ?? createdAt;

  const candidateCount =
    typeof raw.candidateCount === 'number'
      ? raw.candidateCount
      : typeof wrapper.candidateCount === 'number'
        ? wrapper.candidateCount
        : undefined;
  const candidates = Array.isArray(raw.candidates)
    ? raw.candidates
    : Array.isArray(wrapper.candidates)
      ? wrapper.candidates
      : undefined;
  const dispatchStatus = raw.dispatchStatus || wrapper.dispatchStatus || undefined;

  return {
    id: record.id || record.emergencyId || null,
    category,
    priority,
    status,
    locality: record.locality || '',
    address: record.address || '',
    coordinates,
    latitude,
    longitude,
    affectedCount: record.affectedCount ?? 1,
    description: record.description || '',
    requiredAssistance: Array.isArray(record.requiredAssistance)
      ? record.requiredAssistance
      : Array.isArray(record.requiredSkills)
        ? record.requiredSkills
        : [],
    preferredLanguage: record.preferredLanguage || 'en',
    attachmentKey: record.attachmentKey || null,
    assignedVolunteer: record.assignedVolunteer || null,
    coordinatorContact: record.coordinatorContact || null,
    aiSummary: mapBackendAiSummary(record),
    createdAt,
    updatedAt,
    ...(candidateCount !== undefined ? { candidateCount } : {}),
    ...(candidates !== undefined ? { candidates } : {}),
    ...(dispatchStatus !== undefined ? { dispatchStatus } : {}),
  };
}

export const emergencyService = {
  async create(user, payload) {
    assertPermission(user, 'emergency:create', 'Only citizen accounts may submit emergency reports.');
    if (isMockAuthMode) {
      const created = mockEmergencyStore.createForCitizen(user.id, payload);
      emergencyCache.set(created.id, created);
      return created;
    }
    const { data } = await api.post('/emergencies', toBackendEmergencyPayload(payload));
    const mapped = mapBackendEmergency(data);
    if (mapped?.id) emergencyCache.set(mapped.id, mapped);
    return mapped;
  },

  async listMine(user) {
    assertPermission(user, 'emergency:read_own', 'You do not have permission to view citizen requests.');
    if (isMockAuthMode) {
      const list = mockEmergencyStore.listMine(user.id);
      list.forEach((item) => emergencyCache.set(item.id, item));
      return list;
    }
    const { data } = await api.get('/emergencies/my');

    const rawList = Array.isArray(data)
      ? data
      : data?.emergencies ?? data?.items ?? data?.data ?? [];

    const mapped = (Array.isArray(rawList) ? rawList : [])
      .map(mapBackendEmergency)
      .filter(Boolean);

    mapped.forEach((item) => emergencyCache.set(item.id, item));
    return mapped;
  },

  async getMine(user, emergencyId) {
    assertPermission(user, 'emergency:read_own', 'You do not have permission to view this request.');
    if (isMockAuthMode) {
      const record = mockEmergencyStore.getMineById(user.id, emergencyId);
      if (!record) {
        const err = new Error('Request not found');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }
      emergencyCache.set(record.id, record);
      return record;
    }
    try {
      const { data } = await api.get(`/emergencies/${encodeURIComponent(emergencyId)}`);
      const mapped = mapBackendEmergency(data);
      if (mapped?.id) emergencyCache.set(mapped.id, mapped);
      return mapped;
    } catch (err) {
      if (err?.status === 403 || err?.status === 404) {
        const masked = new Error('Request not found');
        masked.status = 404;
        masked.code = 'NOT_FOUND';
        throw masked;
      }
      throw err;
    }
  },

  async getMyTimeline(user, emergencyId) {
    assertPermission(user, 'emergency:read_own', 'You do not have permission to view request history.');
    if (isMockAuthMode) {
      const timeline = mockEmergencyStore.getTimelineForCitizen(user.id, emergencyId);
      if (!timeline) {
        const err = new Error('Request not found');
        err.status = 404;
        err.code = 'NOT_FOUND';
        throw err;
      }
      return timeline;
    }
    try {
      const { data } = await api.get(`/emergencies/${encodeURIComponent(emergencyId)}/timeline`);
      return Array.isArray(data) ? data : [];
    } catch (err) {
      if (err?.status === 403 || err?.status === 404) {
        const masked = new Error('Request not found');
        masked.status = 404;
        masked.code = 'NOT_FOUND';
        throw masked;
      }
      throw err;
    }
  },
};