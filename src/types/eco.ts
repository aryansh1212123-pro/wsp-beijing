export type ThemeMode = 'dark' | 'light';

export type PageRoute = 'sanctuary' | 'air-map' | 'earth-globe';

export type DeviceViewMode = 'computer' | 'tablet' | 'mobile';

export type AppVersionMode = 'offline' | 'online';

export type AppLanguage = 'en' | 'hi' | 'pa';

export type EcoModeId =
  | 'student'
  | 'family'
  | 'worker'
  | 'gardener'
  | 'fitness'
  | 'knowledge';

export type EcoModeSelection = EcoModeId;

export type LearningLevel = 'beginner' | 'intermediate' | 'advanced';

export interface StudentAiProfile {
  classLevel?: string;
  board?: string;
  subjects?: string;
  prepLevel?: string;
  difficulties?: string;
  goals?: string;
  examDate?: string;
  dailyHours?: string;
}

export interface FitnessAiProfile {
  ageRange?: string;
  goals?: string;
  fitnessLevel?: string;
  experience?: string;
  availableTime?: string;
  equipment?: string;
  preferences?: string;
  limitations?: string;
}

export interface GardenerAiProfile {
  location?: string;
  spaceType?: string;
  mainPlants?: string;
}

export interface WorkerAiProfile {
  role?: string;
  shiftHours?: string;
  primaryGoal?: string;
}

export interface FamilyAiProfile {
  householdSize?: string;
  childrenAges?: string;
  priority?: string;
}

export interface ModeProfiles {
  student: StudentAiProfile;
  fitness: FitnessAiProfile;
  gardener: GardenerAiProfile;
  worker: WorkerAiProfile;
  family: FamilyAiProfile;
}

export interface ChatImageAttachment {
  name: string;
  mimeType: string;
  dataUrl: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  providerMeta?: string;
  modeContext?: EcoModeId;
  imagePreviewUrl?: string;
  matchedPlace?: PlaceSearchResult;
  actionLink?: {
    label: string;
    sectionId: string;
    modeId?: EcoModeId;
  };
}

export type ModeChatHistoryMap = Record<EcoModeId, ChatMessage[]>;

export interface ArchivedConversation {
  id: string;
  savedAt: string;
  title: string;
  messages: ChatMessage[];
}

export type ModeArchivedChatMap = Record<EcoModeId, ArchivedConversation[]>;

export interface PollutantReading {
  code: string;
  displayName: string;
  fullName: string;
  value: number;
  units: string;
  sources?: string;
  effects?: string;
}

export interface HourlyForecastPoint {
  timeLabel: string;
  isoTime: string;
  aqi: number;
  category: string;
}

export interface AirQualityPayload {
  locationName: string;
  lat: number;
  lng: number;
  aqi: number;
  pollutionPct: number;
  aqiScaleLabel: string;
  category: string;
  dominantPollutant: string;
  pm25: number;
  pm10: number;
  o3: number;
  no2: number;
  temperatureC: number | null;
  humidityPct: number | null;
  weatherDescription: string | null;
  pollutants: PollutantReading[];
  forecast: HourlyForecastPoint[];
  healthRecommendations: {
    generalPopulation: string;
    athletes: string;
    children: string;
    elderly: string;
  };
  updatedAt: string;
  sourceLabel: string;
  isDemo: boolean;
  quotaExceeded: boolean;
  notice?: string;
}

export interface PlaceSearchResult {
  id: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
}

export interface CountryPollutionRecord {
  id: string;
  name: string;
  lat: number;
  lng: number;
  aqi: number;
  pollutionPct: number;
  pm25: number;
  temperatureC: number | null;
  level: 'good' | 'moderate' | 'high';
}

export interface PresetCity {
  id: string;
  name: string;
  region: string;
  lat: number;
  lng: number;
}

export interface EarthHotspot {
  id: string;
  title: string;
  category:
    | 'Deforestation'
    | 'Ocean Plastic'
    | 'Air Pollution'
    | 'Climate Change'
    | 'Melting Glaciers'
    | 'Renewable Energy';
  region: string;
  lat: number;
  lng: number;
  accentColor: string;
  issueSummary: string;
  whyItMatters: string;
  consequences: string;
  solutions: string[];
}

export interface LearningTopic {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  accentHex: string;
  keyFact: string;
  explanation: string;
  realLifeExample: string;
  actionSteps: string[];
}

export interface EcoChallenge {
  id: string;
  title: string;
  category: string;
  impactLabel: string;
  description: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  requirementCount: number;
  description: string;
}

export interface ChallengeProgressState {
  version: 1;
  userId: string | null;
  completedIds: string[];
  slotSteps: number[];
  streakDays: number;
  lastCompletedDate: string | null;
  totalCompletedAllTime: number;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface SustainabilityHeadline {
  id: string;
  rank: number;
  title: string;
  summary: string;
  category: string;
  region: string;
  publishedLabel: string;
  impactMetric: string;
  sourceTitle: string;
  sourceUrl: string | null;
}

export interface SustainabilityPulsePayload {
  headlines: SustainabilityHeadline[];
  groundingSources: GroundingSource[];
  searchQueries: string[];
  fetchedAt: string;
  model: string;
  searchMode?: 'gemini-grounding' | 'google-news-search';
  cached: boolean;
}

export interface LandAgricultureProfile {
  regionLabel: string;
  knownForHeadline: string;
  knownForDetails: string;
  highlights: string[];
  farmingRating: string;
  fertilityScore: number;
  fertilityLabel: string;
  soilType: string;
  growingSeason: string;
  farmingInsight: string;
  primaryCrops: string[];
  stewardshipTip: string;
}

// =========================================================================
// ECO LUMEN MASTER PLATFORM EXTENSIONS
// =========================================================================

export interface FarmPlotLog {
  id: string;
  cropName: string;
  areaAcres: number;
  sowingDate: string;
  stage: string;
  soilType: string;
  lastIrrigationDate: string;
  healthStatus: 'Healthy' | 'Watch' | 'Needs Attention';
  notes: string;
}

export interface FarmActivityTask {
  id: string;
  title: string;
  crop: string;
  dueDate: string;
  completed: boolean;
}

export interface StudentProjectItem {
  id: string;
  title: string;
  tier: 'School' | 'College';
  topic: string;
  status: 'Planning' | 'In Progress' | 'Testing' | 'Completed';
  progressPct: number;
  notes: string;
}

export interface StudentProgressData {
  level: LearningLevel;
  quizzesCompleted: number;
  bestQuizScorePct: number;
  experimentsCompleted: string[];
  missionsCompletedToday: string[];
  competitionsJoined: string[];
  projects: StudentProjectItem[];
}

export interface FamilyApplianceItem {
  id: string;
  name: string;
  watts: number;
  hoursPerDay: number;
  quantity: number;
}

export interface FamilyFoodWasteEntry {
  id: string;
  date: string;
  item: string;
  savedKg: number;
  action: string;
}

export interface WorkerExposureEntry {
  id: string;
  date: string;
  role: string;
  hoursOutdoors: number;
  waterLiters: number;
  ppeWorn: boolean;
  aqiAtShift: number;
  tempCAtShift: number | null;
  notes: string;
}

export interface GardenPlantItem {
  id: string;
  name: string;
  species: string;
  category: 'Vegetable' | 'Herb' | 'Ornamental' | 'Fruit';
  spotType: 'Pot / Balcony' | 'Raised Bed' | 'Ground Soil';
  sunlight: 'Full Sun' | 'Partial Shade' | 'Shade';
  plantedDate: string;
  wateringIntervalDays: number;
  lastWateredDate: string;
  heightCm: number;
  status: 'Thriving' | 'Needs Water' | 'Attention Needed';
  growthLog: Array<{ date: string; heightCm: number; note: string }>;
}

export interface CommuteTripEntry {
  id: string;
  date: string;
  mode: 'walk' | 'bicycle' | 'transit' | 'two_wheeler' | 'car';
  distanceKm: number;
  durationMin: number;
  co2SavedKg: number;
  routeLabel: string;
}

export type ReportStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Verified'
  | 'Forwarded'
  | 'Resolved'
  | 'Rejected';

export type CommunityReportCategory =
  | 'Garbage Dumping'
  | 'Air Pollution'
  | 'Water Pollution'
  | 'Illegal Tree Cutting'
  | 'Waste Burning'
  | 'Water Leakage'
  | 'Industrial Smoke'
  | 'Roadside Dust'
  | 'Drainage & Waterlogging'
  | 'Environmental Photo Report';

export interface CommunityReport {
  id: string;
  category: CommunityReportCategory;
  title: string;
  description: string;
  locationName: string;
  lat: number;
  lng: number;
  dateIso: string;
  photoDataUrl?: string;
  status: ReportStatus;
  reporterMode: EcoModeId;
  notes: string[];
  syncedToServer?: boolean;
}

export interface CommunityCampaign {
  id: string;
  type: 'Tree Plantation' | 'Community Cleaning' | 'Public Awareness' | 'Competition';
  title: string;
  locationName: string;
  dateLabel: string;
  targetCount: number;
  currentCount: number;
  unitLabel: string;
  volunteers: number;
  joined: boolean;
  description: string;
}

export type ImpactActivityType =
  | 'Trees Planted'
  | 'Trees Surviving'
  | 'Water Saved'
  | 'Electricity Saved'
  | 'Plastic Reduced'
  | 'Waste Recycled'
  | 'Compost Created'
  | 'Public Transport Used'
  | 'Community Cleanups'
  | 'Environmental Campaigns';

export type MeasurementKind = 'Measured' | 'User-Reported' | 'Estimated';

export interface ImpactActivityEntry {
  id: string;
  date: string;
  activity: ImpactActivityType;
  quantity: number;
  unit: string;
  measurementKind: MeasurementKind;
  estimatedCo2Kg: number;
  estimatedWaterLiters: number;
  estimatedWasteKg: number;
  note: string;
}

export interface WaterUsageEntry {
  id: string;
  date: string;
  litersUsed: number;
  litersSaved: number;
  sourceNote: string;
}

export interface WasteLogEntry {
  id: string;
  date: string;
  category: 'Plastic' | 'Paper' | 'Metal' | 'Glass' | 'Organic' | 'E-Waste';
  weightKg: number;
  action: 'Recycled' | 'Reused' | 'Composted' | 'E-Waste Drop-off';
  note: string;
}

export type HelpServiceCategory =
  | 'recycling_centre'
  | 'tree_nursery'
  | 'plant_clinic'
  | 'soil_lab'
  | 'water_lab'
  | 'composting_facility'
  | 'agri_centre'
  | 'environmental_ngo'
  | 'drinking_water'
  | 'volunteer_opportunity'
  | 'agri_support'
  | 'local_eco_org';

export interface HelpDirectoryResult {
  id: string;
  name: string;
  category: HelpServiceCategory;
  address: string;
  lat?: number;
  lng?: number;
  distanceKm?: number;
  source: string;
  mapsUri?: string;
  openNowLabel?: string;
  isOfficialPortal?: boolean;
  portalUrl?: string;
}

export interface RouteComparisonOption {
  travelMode: 'WALK' | 'BICYCLE' | 'TRANSIT' | 'TWO_WHEELER' | 'DRIVE';
  label: string;
  distanceMeters: number;
  durationSeconds: number;
  co2Kg: number;
  encodedPolyline?: string;
  betaNotice?: string;
  originAqi: number;
  midpointAqi: number;
  destinationAqi: number;
  averageRouteAqi: number;
  sourceLabel: string;
  isEstimated: boolean;
}
