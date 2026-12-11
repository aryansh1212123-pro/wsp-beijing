import { fetchAirQualityForLocation } from './airQualityService.ts';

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

const SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getServerMapsKey(): string | null {
  const key = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!key || !key.trim() || key.trim() === 'MY_GOOGLE_MAPS_API_KEY') return null;
  return key.trim();
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const CATEGORY_TEXT_QUERIES: Record<HelpServiceCategory, string> = {
  recycling_centre: 'recycling center OR waste drop-off center',
  tree_nursery: 'plant nursery OR tree nursery',
  plant_clinic: 'plant clinic OR garden center',
  soil_lab: 'soil testing laboratory OR agricultural soil lab',
  water_lab: 'water quality testing laboratory',
  composting_facility: 'composting facility OR organic waste management',
  agri_centre: 'Krishi Vigyan Kendra OR agricultural extension center',
  environmental_ngo: 'environmental NGO OR conservation organization',
  drinking_water: 'public drinking water station OR water refill',
  volunteer_opportunity: 'community garden OR environmental volunteer center',
  agri_support: 'agricultural cooperative OR farmer service center',
  local_eco_org: 'sustainability organization OR eco club',
};

const OVERPASS_TAGS: Partial<Record<HelpServiceCategory, string>> = {
  recycling_centre: 'node["amenity"="recycling"]',
  drinking_water: 'node["amenity"="drinking_water"]',
  tree_nursery: 'node["shop"="garden_centre"]',
  plant_clinic: 'node["shop"="garden_centre"]',
};

export const VERIFIED_PUBLIC_PORTALS: Record<HelpServiceCategory, HelpDirectoryResult[]> = {
  soil_lab: [
    {
      id: 'portal-soil-health',
      name: 'National Soil Health Card Portal (Official Portal)',
      category: 'soil_lab',
      address: 'Locate district soil testing laboratories & download Soil Health Cards online',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://soilhealth.dac.gov.in/',
    },
  ],
  agri_centre: [
    {
      id: 'portal-kvk',
      name: 'ICAR Krishi Vigyan Kendra (KVK) Directory',
      category: 'agri_centre',
      address: 'Official district agricultural science & farmer advisory centres across India',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://kvk.icar.gov.in/',
    },
  ],
  agri_support: [
    {
      id: 'portal-mkisan',
      name: 'Ministry of Agriculture Farmer Portal & e-NAM',
      category: 'agri_support',
      address: 'Official agricultural advisory, mandi prices, and crop insurance information',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://farmer.gov.in/',
    },
  ],
  water_lab: [
    {
      id: 'portal-jjm-wqmis',
      name: 'Jal Jeevan Mission Water Quality Testing Portal (WQMIS)',
      category: 'water_lab',
      address: 'Locate district/block drinking water testing laboratories & FTK guidance',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://ejalshakti.gov.in/WQMIS/',
    },
  ],
  recycling_centre: [
    {
      id: 'portal-cpcb-ewaste',
      name: 'Central Pollution Control Board (CPCB) Authorized Recyclers',
      category: 'recycling_centre',
      address: 'Verified list of authorized plastic & e-waste recyclers by state',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://cpcb.nic.in/',
    },
  ],
  environmental_ngo: [
    {
      id: 'portal-ee-india',
      name: 'Centre for Science and Environment / Local Eco Networks',
      category: 'environmental_ngo',
      address: 'Public environmental research, citizen science & water/air education resources',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://www.cseindia.org/',
    },
  ],
  tree_nursery: [
    {
      id: 'portal-forest-nursery',
      name: 'State Forest Department Citizen Nursery & Meri LiFE Portal',
      category: 'tree_nursery',
      address: 'Seasonal native sapling distribution programs via district forest offices',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://merilife.nic.in/',
    },
  ],
  plant_clinic: [
    {
      id: 'portal-plantwise',
      name: 'CABI Plantwise Knowledge Bank (Open Plant Health Guides)',
      category: 'plant_clinic',
      address: 'Verified agricultural & home garden pest/disease reference sheets',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://www.plantwise.org/',
    },
  ],
  composting_facility: [
    {
      id: 'portal-swachh',
      name: 'Swachh Bharat Urban Compost & Waste Portal',
      category: 'composting_facility',
      address: 'Municipal wet-waste composting and ward collection guidance',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://sbmurban.org/',
    },
  ],
  drinking_water: [
    {
      id: 'portal-drinking-water',
      name: 'WHO / Municipal Safe Drinking Water Guidelines',
      category: 'drinking_water',
      address: 'Look for verified municipal water ATMs or refill stations via live map search when online',
      source: 'Verified Public Reference',
      isOfficialPortal: true,
      portalUrl: 'https://www.who.int/teams/environment-climate-change-and-health/water-sanitation-and-health',
    },
  ],
  volunteer_opportunity: [
    {
      id: 'portal-unep',
      name: 'UN Environment Programme Civic Action Hub',
      category: 'volunteer_opportunity',
      address: 'Global & community restoration, cleanup, and citizen science toolkits',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://www.unep.org/',
    },
  ],
  local_eco_org: [
    {
      id: 'portal-moefcc',
      name: 'Ministry of Environment, Forest & Climate Change Eco-Clubs',
      category: 'local_eco_org',
      address: 'National Green Corps (NGC) school and community eco-club directory',
      source: 'Verified Public Portal',
      isOfficialPortal: true,
      portalUrl: 'https://moef.gov.in/',
    },
  ],
};

export async function searchEnvironmentalHelp(params: {
  lat: number;
  lng: number;
  category: HelpServiceCategory;
  query?: string;
}): Promise<{
  results: HelpDirectoryResult[];
  portals: HelpDirectoryResult[];
  sourceLabel: string;
  notice?: string;
}> {
  const { lat, lng, category, query } = params;
  const portals = VERIFIED_PUBLIC_PORTALS[category] ?? [];
  const mapsKey = getServerMapsKey();
  const textQuery = query?.trim()
    ? `${query.trim()} ${CATEGORY_TEXT_QUERIES[category]}`
    : CATEGORY_TEXT_QUERIES[category];

  // 1. Try Google Places API (New) Text Search with locationBias
  if (mapsKey) {
    try {
      const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': mapsKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.location,places.googleMapsUri,places.currentOpeningHours',
          'X-Goog-Maps-Solution-ID': SOLUTION_ID,
        },
        body: JSON.stringify({
          textQuery,
          pageSize: 10,
          locationBias: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius: 25000.0,
            },
          },
        }),
        signal: AbortSignal.timeout(7000),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          places?: Array<{
            id?: string;
            displayName?: { text?: string };
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
            googleMapsUri?: string;
            currentOpeningHours?: { openNow?: boolean };
          }>;
        };

        const mapped: HelpDirectoryResult[] = (json.places ?? [])
          .filter((p) => p.displayName?.text && p.formattedAddress)
          .map((p, idx) => {
            const pLat = p.location?.latitude;
            const pLng = p.location?.longitude;
            const dist =
              typeof pLat === 'number' && typeof pLng === 'number'
                ? Number(haversineKm(lat, lng, pLat, pLng).toFixed(1))
                : undefined;
            return {
              id: p.id || `gmp-${idx}`,
              name: p.displayName!.text!,
              category,
              address: p.formattedAddress!,
              lat: pLat,
              lng: pLng,
              distanceKm: dist,
              source: 'Google Places API (New)',
              mapsUri: p.googleMapsUri,
              openNowLabel:
                typeof p.currentOpeningHours?.openNow === 'boolean'
                  ? p.currentOpeningHours.openNow
                    ? 'Open now'
                    : 'Closed now'
                  : undefined,
            };
          });

        if (mapped.length > 0) {
          return {
            results: mapped,
            portals,
            sourceLabel: 'Google Places API (New)',
          };
        }
      }
    } catch {
      // Fall through to Overpass API
    }
  }

  // 2. Try OpenStreetMap Overpass API for open civic features when supported
  const overpassSelector = OVERPASS_TAGS[category];
  if (overpassSelector) {
    try {
      const q = `[out:json][timeout:6];(${overpassSelector}(around:12000,${lat},${lng}););out 10;`;
      const res = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(q)}`,
        signal: AbortSignal.timeout(6500),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          elements?: Array<{
            id: number;
            lat?: number;
            lon?: number;
            tags?: Record<string, string>;
          }>;
        };
        const mapped: HelpDirectoryResult[] = (json.elements ?? [])
          .filter((el) => typeof el.lat === 'number' && typeof el.lon === 'number')
          .map((el) => {
            const t = el.tags ?? {};
            const name =
              t.name ||
              t.operator ||
              (category === 'drinking_water'
                ? 'Public Drinking Water Point'
                : 'Community Recycling Point');
            const addrParts = [t['addr:street'], t['addr:city'], t['addr:state']].filter(Boolean);
            return {
              id: `osm-${el.id}`,
              name,
              category,
              address:
                addrParts.length > 0
                  ? addrParts.join(', ')
                  : `${el.lat!.toFixed(4)}°, ${el.lon!.toFixed(4)}° (OpenStreetMap)`,
              lat: el.lat,
              lng: el.lon,
              distanceKm: Number(haversineKm(lat, lng, el.lat!, el.lon!).toFixed(1)),
              source: 'OpenStreetMap Overpass',
            };
          });

        if (mapped.length > 0) {
          return {
            results: mapped,
            portals,
            sourceLabel: 'OpenStreetMap Public Directory',
          };
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  return {
    results: [],
    portals,
    sourceLabel: 'Verified Public Portal Directory',
    notice:
      'No verified live business listings were returned for this radius right now. Use the official public portals below rather than unverified estimates.',
  };
}

const CO2_KG_PER_KM: Record<RouteComparisonOption['travelMode'], number> = {
  WALK: 0,
  BICYCLE: 0,
  TRANSIT: 0.041,
  TWO_WHEELER: 0.068,
  DRIVE: 0.171,
};

const MODE_LABELS: Record<RouteComparisonOption['travelMode'], string> = {
  WALK: 'Walking',
  BICYCLE: 'Cycling',
  TRANSIT: 'Public Transit (Bus/Metro)',
  TWO_WHEELER: 'Motorcycle / Scooter',
  DRIVE: 'Car',
};

const BETA_MODE_NOTICE =
  'Beta notice: Walking, bicycling, and two-wheel routes are in beta and might sometimes be missing clear sidewalks, pedestrian paths, or bicycling paths.';

function parseDurationSeconds(durationStr?: string): number {
  if (!durationStr) return 0;
  const match = durationStr.match(/^(\d+(?:\.\d+)?)s$/);
  return match ? Math.round(Number(match[1])) : 0;
}

export async function computeCommuterRoutes(params: {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  originName: string;
  destName: string;
}): Promise<{
  options: RouteComparisonOption[];
  sourceLabel: string;
  aqiTransparencyNote: string;
}> {
  const { originLat, originLng, destLat, destLng, originName, destName } = params;
  const midLat = (originLat + destLat) / 2;
  const midLng = (originLng + destLng) / 2;

  const [originAq, midAq, destAq] = await Promise.all([
    fetchAirQualityForLocation(originLat, originLng, originName),
    fetchAirQualityForLocation(midLat, midLng, 'Route Midpoint'),
    fetchAirQualityForLocation(destLat, destLng, destName),
  ]);

  const originAqi = originAq.aqi;
  const midpointAqi = midAq.aqi;
  const destinationAqi = destAq.aqi;
  const avgAqi = Math.round((originAqi + midpointAqi + destinationAqi) / 3);

  const mapsKey = getServerMapsKey();
  const straightKm = Math.max(0.4, haversineKm(originLat, originLng, destLat, destLng));
  const roadEstimateKm = Number((straightKm * 1.24).toFixed(2));

  const modes: RouteComparisonOption['travelMode'][] = [
    'WALK',
    'BICYCLE',
    'TRANSIT',
    'TWO_WHEELER',
    'DRIVE',
  ];

  if (mapsKey && straightKm <= 300) {
    const computed = await Promise.all(
      modes.map(async (travelMode): Promise<RouteComparisonOption | null> => {
        try {
          const body: Record<string, unknown> = {
            origin: { location: { latLng: { latitude: originLat, longitude: originLng } } },
            destination: { location: { latLng: { latitude: destLat, longitude: destLng } } },
            travelMode,
          };
          // Strictly omit routingPreference for WALK, BICYCLE, TRANSIT
          if (travelMode === 'DRIVE' || travelMode === 'TWO_WHEELER') {
            body.routingPreference = 'TRAFFIC_AWARE';
          }

          const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': mapsKey,
              'X-Goog-FieldMask':
                'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline',
              'X-Goog-Maps-Solution-ID': SOLUTION_ID,
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(7000),
          });

          if (!res.ok) return null;
          const json = (await res.json()) as {
            routes?: Array<{
              distanceMeters?: number;
              duration?: string;
              polyline?: { encodedPolyline?: string };
            }>;
          };
          const first = json.routes?.[0];
          if (!first || typeof first.distanceMeters !== 'number') return null;

          const distKm = first.distanceMeters / 1000;
          return {
            travelMode,
            label: MODE_LABELS[travelMode],
            distanceMeters: first.distanceMeters,
            durationSeconds: parseDurationSeconds(first.duration),
            co2Kg: Number((distKm * CO2_KG_PER_KM[travelMode]).toFixed(2)),
            encodedPolyline: first.polyline?.encodedPolyline,
            betaNotice:
              travelMode === 'WALK' || travelMode === 'BICYCLE' || travelMode === 'TWO_WHEELER'
                ? BETA_MODE_NOTICE
                : undefined,
            originAqi,
            midpointAqi,
            destinationAqi,
            averageRouteAqi: avgAqi,
            sourceLabel: 'Google Maps Routes API v2 + Station/Model AQI',
            isEstimated: false,
          };
        } catch {
          return null;
        }
      }),
    );

    const valid = computed.filter((item): item is RouteComparisonOption => item !== null);
    if (valid.length > 0) {
      return {
        options: valid,
        sourceLabel: `Google Maps Routes API v2 & ${originAq.sourceLabel}`,
        aqiTransparencyNote:
          'Air quality reflects measurements at the origin, route midpoint, and destination only. Street-by-street tailpipe sensors are not simulated.',
      };
    }
  }

  // Fallback coordinate-based distance & mode comparison when Routes API unavailable or distance > 300 km
  const avgSpeedKmh: Record<RouteComparisonOption['travelMode'], number> = {
    WALK: 4.8,
    BICYCLE: 15,
    TRANSIT: 26,
    TWO_WHEELER: 32,
    DRIVE: 36,
  };

  const fallbackOptions: RouteComparisonOption[] = modes
    .filter((m) => !(m === 'WALK' && roadEstimateKm > 25))
    .map((travelMode) => ({
      travelMode,
      label: MODE_LABELS[travelMode],
      distanceMeters: Math.round(roadEstimateKm * 1000),
      durationSeconds: Math.round((roadEstimateKm / avgSpeedKmh[travelMode]) * 3600),
      co2Kg: Number((roadEstimateKm * CO2_KG_PER_KM[travelMode]).toFixed(2)),
      betaNotice:
        travelMode === 'WALK' || travelMode === 'BICYCLE' || travelMode === 'TWO_WHEELER'
          ? BETA_MODE_NOTICE
          : undefined,
      originAqi,
      midpointAqi,
      destinationAqi,
      averageRouteAqi: avgAqi,
      sourceLabel: `Haversine Coordinate Estimate + ${originAq.sourceLabel}`,
      isEstimated: true,
    }));

  return {
    options: fallbackOptions,
    sourceLabel: `Coordinate Distance Estimate + ${originAq.sourceLabel}`,
    aqiTransparencyNote:
      'Estimated road distance derived from coordinates; air quality reflects origin, midpoint, and destination readings without invented street sensors.',
  };
}
