import fs from 'node:fs';
import path from 'node:path';

export type StoredReportStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Verified'
  | 'Forwarded'
  | 'Resolved'
  | 'Rejected';

export interface StoredCommunityReport {
  id: string;
  category: string;
  title: string;
  description: string;
  locationName: string;
  lat: number;
  lng: number;
  dateIso: string;
  photoDataUrl?: string;
  status: StoredReportStatus;
  reporterMode: string;
  notes: string[];
  createdAt: string;
}

export interface StoredCommunityCampaign {
  id: string;
  type: 'Tree Plantation' | 'Community Cleaning' | 'Public Awareness' | 'Competition';
  title: string;
  locationName: string;
  dateLabel: string;
  targetCount: number;
  currentCount: number;
  unitLabel: string;
  volunteers: number;
  description: string;
}

export interface StoredImpactBackup {
  clientId: string;
  updatedAt: string;
  totalActivities: number;
  totalTreesPlanted: number;
  totalWaterSavedLiters: number;
  totalWasteReducedKg: number;
  totalCo2eSavedKg: number;
}

interface EcoStoreSchema {
  version: 1;
  reports: StoredCommunityReport[];
  campaigns: StoredCommunityCampaign[];
  impactSnapshots: Record<string, StoredImpactBackup>;
}

const DATA_DIR = path.resolve(process.cwd(), '.eco_lumen_data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

const SEED_CAMPAIGNS: StoredCommunityCampaign[] = [
  {
    id: 'camp-canopy-1',
    type: 'Tree Plantation',
    title: 'Native Shade & Pollinator Corridor Drive',
    locationName: 'Community Parks & Canal Banks',
    dateLabel: 'Ongoing Seasonal Drive',
    targetCount: 500,
    currentCount: 184,
    unitLabel: 'saplings planted',
    volunteers: 42,
    description:
      'Plant drought-tolerant native species (Neem, Peepal, Amaltas, Oak/Maple by climate) with 2-year watering stewardship.',
  },
  {
    id: 'camp-clean-1',
    type: 'Community Cleaning',
    title: 'Storm Drain & Neighbourhood Plastic Sweep',
    locationName: 'Ward & Market Streets',
    dateLabel: 'Every Saturday · 07:30 AM',
    targetCount: 250,
    currentCount: 118,
    unitLabel: 'kg segregated waste',
    volunteers: 29,
    description:
      'Clear clogged drains before monsoon rains and separate plastics for authorized local recyclers.',
  },
  {
    id: 'camp-aware-1',
    type: 'Public Awareness',
    title: 'Zero Waste-Burning & Clean Air Pledge',
    locationName: 'Schools & Resident Welfare Groups',
    dateLabel: 'Monthly Civic Workshop',
    targetCount: 1000,
    currentCount: 390,
    unitLabel: 'households pledged',
    volunteers: 61,
    description:
      'Distribute composting guides and alternatives to leaf/stubble burning to protect children and outdoor workers.',
  },
];

function ensureStoreFile(): EcoStoreSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial: EcoStoreSchema = {
        version: 1,
        reports: [],
        campaigns: SEED_CAMPAIGNS,
        impactSnapshots: {},
      };
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<EcoStoreSchema>;
    return {
      version: 1,
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      campaigns:
        Array.isArray(parsed.campaigns) && parsed.campaigns.length > 0
          ? parsed.campaigns
          : SEED_CAMPAIGNS,
      impactSnapshots:
        parsed.impactSnapshots && typeof parsed.impactSnapshots === 'object'
          ? parsed.impactSnapshots
          : {},
    };
  } catch {
    return {
      version: 1,
      reports: [],
      campaigns: SEED_CAMPAIGNS,
      impactSnapshots: {},
    };
  }
}

function writeStoreFile(store: EcoStoreSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function getCommunityState() {
  const store = ensureStoreFile();
  return {
    reports: store.reports.slice(0, 120),
    campaigns: store.campaigns,
  };
}

export function addCommunityReport(
  input: Omit<StoredCommunityReport, 'id' | 'createdAt' | 'status' | 'notes'>,
): StoredCommunityReport {
  const store = ensureStoreFile();
  const created: StoredCommunityReport = {
    ...input,
    id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    status: 'Submitted',
    notes: [
      'Logged in ECO LUMEN independent civic tracker. Share or export locally for municipal follow-up.',
    ],
    createdAt: new Date().toISOString(),
  };
  store.reports = [created, ...store.reports].slice(0, 150);
  writeStoreFile(store);
  return created;
}

const VALID_STATUSES: StoredReportStatus[] = [
  'Submitted',
  'Under Review',
  'Verified',
  'Forwarded',
  'Resolved',
  'Rejected',
];

export function updateCommunityReportStatus(
  id: string,
  status: StoredReportStatus,
  note?: string,
): StoredCommunityReport | null {
  if (!VALID_STATUSES.includes(status)) return null;
  const store = ensureStoreFile();
  const idx = store.reports.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  const current = store.reports[idx];
  const updated: StoredCommunityReport = {
    ...current,
    status,
    notes: note ? [...current.notes, note].slice(-10) : current.notes,
  };
  store.reports[idx] = updated;
  writeStoreFile(store);
  return updated;
}

export function createCommunityCampaign(
  input: Omit<StoredCommunityCampaign, 'id' | 'volunteers'>,
): StoredCommunityCampaign {
  const store = ensureStoreFile();
  const created: StoredCommunityCampaign = {
    ...input,
    id: `camp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    volunteers: 1,
  };
  store.campaigns = [created, ...store.campaigns].slice(0, 60);
  writeStoreFile(store);
  return created;
}

export function joinCommunityCampaign(
  id: string,
  contributionIncrement = 1,
): StoredCommunityCampaign | null {
  const store = ensureStoreFile();
  const idx = store.campaigns.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  const cur = store.campaigns[idx];
  const updated: StoredCommunityCampaign = {
    ...cur,
    volunteers: cur.volunteers + 1,
    currentCount: cur.currentCount + Math.max(0, Math.round(contributionIncrement)),
  };
  store.campaigns[idx] = updated;
  writeStoreFile(store);
  return updated;
}

export function saveImpactSnapshot(snapshot: StoredImpactBackup): StoredImpactBackup {
  const store = ensureStoreFile();
  store.impactSnapshots[snapshot.clientId] = snapshot;
  writeStoreFile(store);
  return snapshot;
}

export function getImpactSnapshot(clientId: string): StoredImpactBackup | null {
  const store = ensureStoreFile();
  return store.impactSnapshots[clientId] ?? null;
}
