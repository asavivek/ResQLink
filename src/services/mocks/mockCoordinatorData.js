/**
 * Mock operational datasets for the ResQLink Coordinator Dashboard.
 * Kept separate from UI components and aligned with Chennai pilot corridors
 * (Adyar, Mylapore, Velachery, Anna Nagar, T. Nagar) and ResQLink status/priority enums.
 */

const SEEDED_VOLUNTEERS = [
  {
    id: 'usr-vol-01',
    name: 'Karthik Subramanian',
    role: 'Flood Rescue Lead',
    phone: '+919840223344',
    skills: ['Boat Evacuation', 'Swift Water Rescue', 'First Aid'],
    status: 'EN_ROUTE',
    zone: 'Adyar',
    coordinates: { lat: 13.0048, lng: 80.2512 },
    activeEmergencyId: 'RSQ1042',
    completedMissions: 19,
    distanceKm: 1.4,
    lastUpdated: '2 mins ago',
  },
  {
    id: 'usr-vol-02',
    name: 'Divya Krishnan',
    role: 'Field Nurse',
    phone: '+919840551122',
    skills: ['Medical Triage', 'Cold-Chain Insulin', 'Pediatric Care'],
    status: 'AVAILABLE',
    zone: 'Adyar',
    coordinates: { lat: 13.0029, lng: 80.2588 },
    activeEmergencyId: null,
    completedMissions: 14,
    distanceKm: 0.9,
    lastUpdated: 'Just now',
  },
  {
    id: 'usr-vol-03',
    name: 'Senthil Kumar',
    role: 'Supply Courier',
    phone: '+919840662233',
    skills: ['Food and Water', '4x4 Van', 'Tamil and English'],
    status: 'ON_SITE',
    zone: 'Mylapore',
    coordinates: { lat: 13.0352, lng: 80.2661 },
    activeEmergencyId: 'RSQ1099',
    completedMissions: 23,
    distanceKm: 0.6,
    lastUpdated: '3 mins ago',
  },
  {
    id: 'usr-vol-04',
    name: 'Ananya Venkatesh',
    role: 'Power and Comms Tech',
    phone: '+919840773344',
    skills: ['Portable Generators', 'VHF Radio', 'Shelter Setup'],
    status: 'AVAILABLE',
    zone: 'Velachery',
    coordinates: { lat: 12.9815, lng: 80.218 },
    activeEmergencyId: null,
    completedMissions: 11,
    distanceKm: 2.3,
    lastUpdated: '1 min ago',
  },
  {
    id: 'usr-vol-05',
    name: 'Raghavendra Rao',
    role: 'Medical Logistics',
    phone: '+919840884455',
    skills: ['First Aid', 'Two-Wheeler Rapid', 'Pharmacy Run'],
    status: 'AVAILABLE',
    zone: 'T. Nagar',
    coordinates: { lat: 13.0418, lng: 80.2341 },
    activeEmergencyId: null,
    completedMissions: 16,
    distanceKm: 1.8,
    lastUpdated: 'Just now',
  },
  {
    id: 'usr-vol-06',
    name: 'Meera Sundar',
    role: 'Shelter Coordinator',
    phone: '+919840995566',
    skills: ['Shelter Management', 'Elder Care', 'Relief Kits'],
    status: 'OFF_DUTY',
    zone: 'Anna Nagar',
    coordinates: { lat: 13.085, lng: 80.2101 },
    activeEmergencyId: null,
    completedMissions: 8,
    distanceKm: 0.0,
    lastUpdated: '30 mins ago',
  },
];

const SEEDED_ALERTS = [
  {
    id: 'ALT-301',
    title: 'Unassigned High-Priority Medical Request',
    message: 'RSQ1041 in Adyar (Indira Nagar) needs insulin delivery for a diabetic senior resident.',
    severity: 'CRITICAL',
    type: 'UNMATCHED_URGENT',
    relatedEmergencyId: 'RSQ1041',
    zone: 'Adyar',
    createdAt: '5 mins ago',
    acknowledged: false,
    escalatedTo: null,
  },
  {
    id: 'ALT-302',
    title: 'Boat Evacuation En Route Through Waterlogging',
    message: 'RSQ1042 in Adyar (Gandhi Nagar) involves 2 elderly adults; monitor arrival SLA.',
    severity: 'HIGH',
    type: 'SLA_WATCH',
    relatedEmergencyId: 'RSQ1042',
    zone: 'Adyar',
    createdAt: '12 mins ago',
    acknowledged: false,
    escalatedTo: null,
  },
  {
    id: 'ALT-303',
    title: 'Waterlogging Delay on Luz Church Road',
    message: 'Supply courier for RSQ1099 reported slower transit near Mylapore Tank.',
    severity: 'MEDIUM',
    type: 'TRANSIT_DELAY',
    relatedEmergencyId: 'RSQ1099',
    zone: 'Mylapore',
    createdAt: '18 mins ago',
    acknowledged: true,
    escalatedTo: null,
  },
];

const SEEDED_RESOURCES = [
  {
    id: 'RES-01',
    name: 'Potable Water Cans (20L)',
    category: 'FOOD',
    zone: 'Adyar Staging Hub',
    availableUnits: 140,
    allocatedUnits: 60,
    unit: 'cans',
  },
  {
    id: 'RES-02',
    name: 'Cold-Chain Insulin & First-Aid Kits',
    category: 'MEDICAL',
    zone: 'Indira Nagar Clinic Desk',
    availableUnits: 24,
    allocatedUnits: 8,
    unit: 'kits',
  },
  {
    id: 'RES-03',
    name: 'Inflatable Rescue Boats & Life Vests',
    category: 'FLOOD_RESCUE',
    zone: 'Velachery Boat Point',
    availableUnits: 4,
    allocatedUnits: 3,
    unit: 'sets',
  },
  {
    id: 'RES-04',
    name: 'Thermal Blankets & Folding Cots',
    category: 'SHELTER',
    zone: 'T. Nagar Relief Center',
    availableUnits: 85,
    allocatedUnits: 35,
    unit: 'kits',
  },
];

const SEEDED_ACTIVITY = [
  {
    id: 'ACT-501',
    type: 'dispatch',
    message: 'Karthik Subramanian departed Velachery staging point for RSQ1042.',
    actor: 'Volunteer App',
    zone: 'Adyar',
    timestamp: '4 mins ago',
  },
  {
    id: 'ACT-502',
    type: 'match',
    message: 'RSQ1099 assigned to Senthil Kumar in Mylapore, Luz Corner.',
    actor: 'Matching Engine',
    zone: 'Mylapore',
    timestamp: '14 mins ago',
  },
  {
    id: 'ACT-503',
    type: 'intake',
    message: 'New medical request RSQ1041 logged in Adyar, Indira Nagar.',
    actor: 'Citizen Portal',
    zone: 'Adyar',
    timestamp: '20 mins ago',
  },
  {
    id: 'ACT-504',
    type: 'resolved',
    message: 'RSQ1036 drinking water and dry rations delivery confirmed resolved.',
    actor: 'Adyar Zone Desk',
    zone: 'Adyar',
    timestamp: '1 hr ago',
  },
];

export const MOCK_HOURLY_TRENDS = [
  { hour: '06:00', reported: 3, resolved: 1, avgResponseMins: 24 },
  { hour: '07:00', reported: 6, resolved: 4, avgResponseMins: 20 },
  { hour: '08:00', reported: 9, resolved: 6, avgResponseMins: 18 },
  { hour: '09:00', reported: 12, resolved: 9, avgResponseMins: 15 },
  { hour: '10:00', reported: 11, resolved: 10, avgResponseMins: 14 },
  { hour: '11:00', reported: 8, resolved: 7, avgResponseMins: 13 },
];

export const MOCK_ZONE_READINESS = [
  { zone: 'Adyar', activeNeeds: 2, standbyVolunteers: 1, avgEtaMins: 12 },
  { zone: 'Mylapore', activeNeeds: 1, standbyVolunteers: 0, avgEtaMins: 15 },
  { zone: 'Velachery', activeNeeds: 0, standbyVolunteers: 1, avgEtaMins: 11 },
  { zone: 'T. Nagar', activeNeeds: 0, standbyVolunteers: 1, avgEtaMins: 14 },
  { zone: 'Anna Nagar', activeNeeds: 0, standbyVolunteers: 0, avgEtaMins: 18 },
];

function clone(val) {
  return JSON.parse(JSON.stringify(val));
}

export const mockCoordinatorStore = {
  volunteers: clone(SEEDED_VOLUNTEERS),
  alerts: clone(SEEDED_ALERTS),
  resources: clone(SEEDED_RESOURCES),
  activity: clone(SEEDED_ACTIVITY),

  reset() {
    this.volunteers = clone(SEEDED_VOLUNTEERS);
    this.alerts = clone(SEEDED_ALERTS);
    this.resources = clone(SEEDED_RESOURCES);
    this.activity = clone(SEEDED_ACTIVITY);
  },

  addActivity(entry) {
    this.activity = [
      {
        id: `ACT-${Date.now().toString().slice(-4)}`,
        timestamp: 'Just now',
        ...entry,
      },
      ...this.activity,
    ];
  },
};
