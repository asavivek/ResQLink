const SEEDED_EMERGENCIES = [
  {
    id: 'RSQ1042',
    ownerId: 'usr-cit-01',
    category: 'FLOOD_RESCUE',
    priority: 'CRITICAL',
    status: 'EN_ROUTE',
    locality: 'Adyar, Gandhi Nagar',
    address: '14, 2nd Crescent Park Road, Gandhi Nagar, Adyar, Chennai 600020',
    coordinates: { lat: 13.0067, lng: 80.2564 },
    affectedCount: 3,
    description: 'Water entered ground floor up to 3 feet. Two elderly adults need boat evacuation.',
    citizenContact: '+919840112233',
    requiredAssistance: ['EVACUATION_RESCUE', 'MOBILITY_SUPPORT'],
    preferredLanguage: 'en',
    attachmentKey: null,
    coordinatorContact: {
      deskName: 'Adyar Zone Desk',
      phone: '+914424419112',
    },
    aiSummary: {
      modelLabel: 'Automated intake summary',
      extractedNeeds: ['Boat or high-clearance evacuation', 'Two elderly residents with limited mobility'],
      detectedRiskFactors: ['Standing water 3 ft inside ground floor'],
      confidenceNote: 'Extracted from citizen description for coordinator review.',
    },
    assignedVolunteer: {
      id: 'usr-vol-01',
      firstName: 'Karthik',
      phone: '+919840223344',
    },
    timeline: [
      {
        status: 'SUBMITTED',
        timestamp: '2026-12-17T04:45:00.000Z',
        note: 'Emergency report logged by citizen.',
      },
      {
        status: 'UNDER_REVIEW',
        timestamp: '2026-12-17T04:47:00.000Z',
        note: 'Reviewed by Adyar Zone Desk duty coordinator.',
      },
      {
        status: 'MATCHING',
        timestamp: '2026-12-17T04:49:00.000Z',
        note: 'Matched against flood rescue volunteers within 4 km.',
      },
      {
        status: 'ASSIGNED',
        timestamp: '2026-12-17T04:52:00.000Z',
        note: 'Dispatch offer sent to nearby responder.',
      },
      {
        status: 'ACCEPTED',
        timestamp: '2026-12-17T04:56:00.000Z',
        note: 'Responder confirmed availability.',
      },
      {
        status: 'EN_ROUTE',
        timestamp: '2026-12-17T05:12:00.000Z',
        note: 'Responder departed from Velachery staging point.',
      },
    ],
    createdAt: '2026-12-17T04:45:00.000Z',
    updatedAt: '2026-12-17T05:12:00.000Z',
  },
  {
    id: 'RSQ1041',
    ownerId: 'usr-cit-01',
    category: 'MEDICAL',
    priority: 'HIGH',
    status: 'SUBMITTED',
    locality: 'Adyar, Indira Nagar',
    address: '28, 3rd Avenue, Indira Nagar, Adyar, Chennai 600020',
    coordinates: { lat: 13.0012, lng: 80.2521 },
    affectedCount: 1,
    description: 'Insulin stock depleted for diabetic senior resident due to road waterlogging.',
    citizenContact: '+919840112233',
    requiredAssistance: ['MEDICAL_FIRST_AID'],
    preferredLanguage: 'en',
    attachmentKey: null,
    coordinatorContact: null,
    aiSummary: null,
    assignedVolunteer: null,
    timeline: [
      {
        status: 'SUBMITTED',
        timestamp: '2026-12-17T05:05:00.000Z',
        note: 'Request queued for coordinator triage.',
      },
    ],
    createdAt: '2026-12-17T05:05:00.000Z',
    updatedAt: '2026-12-17T05:05:00.000Z',
  },
  {
    id: 'RSQ1036',
    ownerId: 'usr-cit-01',
    category: 'FOOD',
    priority: 'NORMAL',
    status: 'RESOLVED',
    locality: 'Adyar, Besant Nagar',
    address: '42, 4th Main Road, Besant Nagar, Adyar, Chennai 600090',
    coordinates: { lat: 13.0002, lng: 80.2668 },
    affectedCount: 4,
    description: 'Delivered drinking water cans and dry rations after power outage.',
    citizenContact: '+919840112233',
    requiredAssistance: ['FOOD_WATER'],
    preferredLanguage: 'en',
    attachmentKey: null,
    coordinatorContact: {
      deskName: 'Adyar Zone Desk',
      phone: '+914424419112',
    },
    aiSummary: null,
    assignedVolunteer: {
      id: 'usr-vol-01',
      firstName: 'Karthik',
      phone: '+919840223344',
    },
    timeline: [
      { status: 'SUBMITTED', timestamp: '2026-12-16T08:15:00.000Z', note: 'Submitted by citizen.' },
      { status: 'UNDER_REVIEW', timestamp: '2026-12-16T08:22:00.000Z', note: 'Verified by zone coordinator.' },
      { status: 'MATCHING', timestamp: '2026-12-16T08:25:00.000Z', note: 'Matched with supply team.' },
      { status: 'ASSIGNED', timestamp: '2026-12-16T08:30:00.000Z', note: 'Assigned to responder.' },
      { status: 'ACCEPTED', timestamp: '2026-12-16T08:34:00.000Z', note: 'Responder accepted delivery.' },
      { status: 'EN_ROUTE', timestamp: '2026-12-16T09:05:00.000Z', note: 'Supply vehicle en route.' },
      { status: 'IN_PROGRESS', timestamp: '2026-12-16T09:48:00.000Z', note: 'Handing over water and dry rations.' },
      { status: 'RESOLVED', timestamp: '2026-12-16T10:40:00.000Z', note: 'Delivery completed and confirmed.' },
    ],
    createdAt: '2026-12-16T08:15:00.000Z',
    updatedAt: '2026-12-16T10:40:00.000Z',
  },
  {
    id: 'RSQ1099',
    ownerId: 'usr-cit-02',
    category: 'FOOD',
    priority: 'MEDIUM',
    status: 'ASSIGNED',
    locality: 'Mylapore, Luz Corner',
    address: '9, Luz Church Road, Mylapore, Chennai 600004',
    coordinates: { lat: 13.0368, lng: 80.2676 },
    affectedCount: 5,
    description: 'Five stranded residents requiring drinking water and dry rations.',
    citizenContact: '+919840119988',
    requiredAssistance: ['FOOD_WATER'],
    preferredLanguage: 'ta',
    attachmentKey: null,
    coordinatorContact: null,
    aiSummary: null,
    assignedVolunteer: {
      id: 'usr-vol-01',
      firstName: 'Karthik',
      phone: '+919840223344',
    },
    timeline: [
      { status: 'SUBMITTED', timestamp: '2026-12-17T03:30:00.000Z', note: 'Submitted by citizen.' },
      { status: 'UNDER_REVIEW', timestamp: '2026-12-17T03:45:00.000Z', note: 'Reviewed by Mylapore desk.' },
      { status: 'MATCHING', timestamp: '2026-12-17T03:55:00.000Z', note: 'Matching nearby volunteer.' },
      { status: 'ASSIGNED', timestamp: '2026-12-17T04:10:00.000Z', note: 'Assigned to responder.' },
    ],
    createdAt: '2026-12-17T03:30:00.000Z',
    updatedAt: '2026-12-17T04:10:00.000Z',
  },
];

const POST_ACCEPT_STATUSES = new Set(['ACCEPTED', 'EN_ROUTE', 'IN_PROGRESS', 'RESOLVED']);

function cloneEmergency(record) {
  return {
    ...record,
    coordinates: record.coordinates ? { ...record.coordinates } : null,
    assignedVolunteer: record.assignedVolunteer ? { ...record.assignedVolunteer } : null,
    timeline: Array.isArray(record.timeline)
      ? record.timeline.map((step) => ({ ...step }))
      : [],
  };
}

let emergencyStore = SEEDED_EMERGENCIES.map(cloneEmergency);

export function resetMockEmergencies() {
  emergencyStore = SEEDED_EMERGENCIES.map(cloneEmergency);
}

function projectForCitizen(record) {
  const canSeeVolunteer = POST_ACCEPT_STATUSES.has(record.status) && record.assignedVolunteer;
  return {
    id: record.id,
    category: record.category,
    priority: record.priority,
    status: record.status,
    locality: record.locality,
    address: record.address,
    coordinates: record.coordinates,
    affectedCount: record.affectedCount,
    description: record.description,
    requiredAssistance: record.requiredAssistance || [],
    preferredLanguage: record.preferredLanguage || 'en',
    attachmentKey: record.attachmentKey || null,
    coordinatorContact: record.coordinatorContact || null,
    aiSummary: record.aiSummary || null,
    assignedVolunteer: canSeeVolunteer
      ? {
          firstName: record.assignedVolunteer.firstName,
          phone: record.assignedVolunteer.phone,
        }
      : null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function projectForVolunteer(record) {
  const accepted = POST_ACCEPT_STATUSES.has(record.status);
  return {
    id: record.id,
    category: record.category,
    priority: record.priority,
    status: record.status,
    locality: record.locality,
    address: accepted ? record.address : null,
    coordinates: accepted ? record.coordinates : null,
    citizenContact: accepted ? record.citizenContact : null,
    affectedCount: record.affectedCount,
    description: record.description,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export const mockEmergencyStore = {
  listMine(userId) {
    return emergencyStore
      .filter((item) => item.ownerId === userId)
      .map(projectForCitizen);
  },

  getMineById(userId, id) {
    const found = emergencyStore.find(
      (item) => item.id === id && item.ownerId === userId
    );
    if (!found) return null;
    return projectForCitizen(found);
  },

  getTimelineForCitizen(userId, id) {
    const found = emergencyStore.find(
      (item) => item.id === id && item.ownerId === userId
    );
    if (!found) return null;
    return Array.isArray(found.timeline) ? [...found.timeline] : [];
  },

  createForCitizen(userId, payload) {
    const now = new Date().toISOString();
    const created = {
      id: `RSQ${Math.floor(1100 + Math.random() * 8800)}`,
      ownerId: userId,
      category: payload.category,
      priority: payload.priority,
      status: 'SUBMITTED',
      locality: payload.locality || (payload.coordinates ? 'GPS coordinates captured' : 'Chennai'),
      address: payload.address || '',
      coordinates: payload.coordinates || null,
      affectedCount: payload.affectedCount,
      description: payload.description,
      citizenContact: payload.contactPhone,
      requiredAssistance: payload.requiredAssistance || [],
      preferredLanguage: payload.preferredLanguage || 'en',
      attachmentKey: payload.attachmentKey || null,
      coordinatorContact: null,
      aiSummary: null,
      assignedVolunteer: null,
      timeline: [
        {
          status: 'SUBMITTED',
          timestamp: now,
          note: 'Emergency report logged by citizen.',
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    emergencyStore = [created, ...emergencyStore];
    return projectForCitizen(created);
  },

  listAssignmentsForVolunteer(volunteerId) {
    return emergencyStore
      .filter((item) => item.assignedVolunteer?.id === volunteerId)
      .map(projectForVolunteer);
  },

  listHistoryForVolunteer(volunteerId) {
    return emergencyStore
      .filter(
        (item) =>
          item.assignedVolunteer?.id === volunteerId && item.status === 'RESOLVED'
      )
      .map((item) => ({
        ...projectForVolunteer(item),
        completedAt: item.updatedAt,
      }));
  },

  respondForVolunteer(volunteerId, assignmentId, decision, reason = '') {
    const idx = emergencyStore.findIndex(
      (item) => item.id === assignmentId && item.assignedVolunteer?.id === volunteerId
    );
    if (idx === -1) {
      throw new Error('Assignment not found for this volunteer.');
    }
    const current = emergencyStore[idx];
    if (current.status !== 'ASSIGNED') {
      throw new Error('This assignment offer has already been processed.');
    }

    const now = new Date().toISOString();
    if (decision === 'ACCEPT') {
      const updated = {
        ...current,
        status: 'ACCEPTED',
        updatedAt: now,
        timeline: [
          ...(current.timeline || []),
          {
            status: 'ACCEPTED',
            timestamp: now,
            note: 'Responder confirmed availability and accepted assignment.',
          },
        ],
      };
      emergencyStore[idx] = updated;
      return {
        assignmentId: updated.id,
        ...projectForVolunteer(updated),
      };
    }

    const declineNote = reason ? `Volunteer declined: ${reason}` : 'Volunteer declined assignment offer.';
    const declined = {
      ...current,
      status: 'MATCHING',
      assignedVolunteer: null,
      updatedAt: now,
      timeline: [
        ...(current.timeline || []),
        {
          status: 'MATCHING',
          timestamp: now,
          note: declineNote,
        },
      ],
    };
    emergencyStore[idx] = declined;
    return {
      assignmentId: current.id,
      decision: 'DECLINE',
      status: 'DECLINED',
      updatedAt: now,
    };
  },

  updateStatusForVolunteer(volunteerId, assignmentId, toStatus, note = '') {
    const idx = emergencyStore.findIndex(
      (item) => item.id === assignmentId && item.assignedVolunteer?.id === volunteerId
    );
    if (idx === -1) {
      throw new Error('Assignment not found for this volunteer.');
    }
    const current = emergencyStore[idx];
    const now = new Date().toISOString();
    const defaultNoteMap = {
      EN_ROUTE: 'Responder departed for incident site.',
      IN_PROGRESS: 'Responder arrived on site and started assistance.',
      RESOLVED: 'Responder marked assistance completed.',
    };
    const updated = {
      ...current,
      status: toStatus,
      updatedAt: now,
      timeline: [
        ...(current.timeline || []),
        {
          status: toStatus,
          timestamp: now,
          note: note.trim() || defaultNoteMap[toStatus] || `Status updated to ${toStatus}.`,
        },
      ],
    };
    emergencyStore[idx] = updated;
    return {
      assignmentId: updated.id,
      ...projectForVolunteer(updated),
    };
  },

  listAllForCoordinator() {
    return emergencyStore.map((item) => ({ ...item }));
  },

  updateForCoordinator(emergencyId, patchFn) {
    let updatedRecord = null;
    emergencyStore = emergencyStore.map((item) => {
      if (item.id !== emergencyId) return item;
      const next = patchFn({
        ...item,
        timeline: Array.isArray(item.timeline) ? [...item.timeline] : [],
      });
      updatedRecord = next;
      return next;
    });
    return updatedRecord ? { ...updatedRecord } : null;
  },
};
