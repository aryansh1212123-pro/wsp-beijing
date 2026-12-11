import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { feature } from 'topojson-client';
import { computePollutionPct } from './airQualityService.ts';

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

interface CountryCentroid {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Representative populated-region / capital coordinates for sprawling nations
// so live AQI readings reflect inhabited regions rather than empty deserts/tundra.
const REPRESENTATIVE_COORDS: Record<string, [number, number]> = {
  '356': [28.6139, 77.209], // India (New Delhi / Indo-Gangetic basin)
  '156': [31.2304, 121.4737], // China (Shanghai / Yangtze delta)
  '840': [38.9072, -77.0369], // United States
  '124': [45.4215, -75.6972], // Canada
  '643': [55.7558, 37.6173], // Russia
  '076': [-23.5505, -46.6333], // Brazil
  '036': [-33.8688, 151.2093], // Australia
  '392': [35.6762, 139.6503], // Japan
  '276': [52.52, 13.405], // Germany
  '250': [48.8566, 2.3522], // France
  '826': [51.5072, -0.1276], // United Kingdom
  '586': [31.5204, 74.3587], // Pakistan
  '050': [23.8103, 90.4125], // Bangladesh
  '360': [-6.2088, 106.8456], // Indonesia
  '566': [6.5244, 3.3792], // Nigeria
  '818': [30.0444, 31.2357], // Egypt
  '682': [24.7136, 46.6753], // Saudi Arabia
  '484': [19.4326, -99.1332], // Mexico
};

function ringAreaAndCentroid(ring: number[][]): { area: number; lng: number; lat: number } {
  if (ring.length === 0) return { area: 0, lng: 0, lat: 0 };
  let area = 0;
  let cx = 0;
  let cy = 0;

  for (let i = 0; i < ring.length; i += 1) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[(i + 1) % ring.length];
    const cross = x0 * y1 - x1 * y0;
    area += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }

  area *= 0.5;
  if (Math.abs(area) < 1e-6) {
    const avgX = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
    const avgY = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
    return { area: 0.001, lng: avgX, lat: avgY };
  }

  return {
    area: Math.abs(area),
    lng: cx / (6 * area),
    lat: cy / (6 * area),
  };
}

function loadCountryCentroids(): CountryCentroid[] {
  const atlasPath = path.resolve(__dirname, '../node_modules/world-atlas/countries-50m.json');
  const raw = fs.readFileSync(atlasPath, 'utf8');
  const topo = JSON.parse(raw) as Parameters<typeof feature>[0] & {
    objects: { countries: Parameters<typeof feature>[1] };
  };
  const geo = feature(topo, topo.objects.countries) as unknown as {
    features: Array<{
      id?: string | number;
      properties?: { name?: string };
      geometry?: {
        type: 'Polygon' | 'MultiPolygon';
        coordinates: number[][][] | number[][][][];
      };
    }>;
  };

  const results: CountryCentroid[] = [];

  for (const feat of geo.features) {
    const id = String(feat.id ?? feat.properties?.name ?? results.length);
    const name = feat.properties?.name ?? `Region ${id}`;
    if (!feat.geometry) continue;

    const override = REPRESENTATIVE_COORDS[id];
    if (override) {
      results.push({ id, name, lat: override[0], lng: override[1] });
      continue;
    }

    let best = { area: -1, lng: 0, lat: 0 };
    if (feat.geometry.type === 'Polygon') {
      const rings = feat.geometry.coordinates as number[][][];
      if (rings[0]) {
        best = ringAreaAndCentroid(rings[0]);
      }
    } else if (feat.geometry.type === 'MultiPolygon') {
      const polys = feat.geometry.coordinates as number[][][][];
      for (const poly of polys) {
        if (poly[0]) {
          const candidate = ringAreaAndCentroid(poly[0]);
          if (candidate.area > best.area) {
            best = candidate;
          }
        }
      }
    }

    const clampedLat = Math.max(-78, Math.min(78, Number(best.lat.toFixed(3))));
    const clampedLng = Math.max(-179.5, Math.min(179.5, Number(best.lng.toFixed(3))));
    results.push({ id, name, lat: clampedLat, lng: clampedLng });
  }

  return results;
}

const CENTROIDS = loadCountryCentroids();

let cachedPayload: {
  updatedAt: string;
  isLive: boolean;
  countries: CountryPollutionRecord[];
} | null = null;
let cacheExpiresAt = 0;

function classifyLevel(aqi: number): 'good' | 'moderate' | 'high' {
  if (aqi <= 50) return 'good';
  if (aqi <= 100) return 'moderate';
  return 'high';
}

async function fetchChunk(chunk: CountryCentroid[]): Promise<CountryPollutionRecord[]> {
  const lats = chunk.map((c) => c.lat).join(',');
  const lngs = chunk.map((c) => c.lng).join(',');

  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lngs}&current=us_aqi,pm2_5`;
  const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&current=temperature_2m`;

  const [aqRes, wxRes] = await Promise.all([
    fetch(aqUrl, { signal: AbortSignal.timeout(9000) }),
    fetch(wxUrl, { signal: AbortSignal.timeout(9000) }).catch(() => null),
  ]);

  if (!aqRes.ok) {
    throw new Error(`Open-Meteo batch AQ HTTP ${aqRes.status}`);
  }

  const aqRaw = (await aqRes.json()) as
    | Array<{ current?: { us_aqi?: number; pm2_5?: number } }>
    | { current?: { us_aqi?: number; pm2_5?: number } };
  const aqArr = Array.isArray(aqRaw) ? aqRaw : [aqRaw];

  let wxArr: Array<{ current?: { temperature_2m?: number } }> = [];
  if (wxRes && wxRes.ok) {
    const wxRaw = (await wxRes.json()) as
      | Array<{ current?: { temperature_2m?: number } }>
      | { current?: { temperature_2m?: number } };
    wxArr = Array.isArray(wxRaw) ? wxRaw : [wxRaw];
  }

  return chunk.map((country, idx) => {
    const aq = aqArr[idx]?.current;
    const wx = wxArr[idx]?.current;
    const aqi = Math.max(4, Math.round(aq?.us_aqi ?? 28));
    const pm25 = Number((aq?.pm2_5 ?? 6.5).toFixed(1));
    const temperatureC =
      typeof wx?.temperature_2m === 'number' ? Number(wx.temperature_2m.toFixed(1)) : null;

    return {
      id: country.id,
      name: country.name,
      lat: country.lat,
      lng: country.lng,
      aqi,
      pollutionPct: computePollutionPct(aqi),
      pm25,
      temperatureC,
      level: classifyLevel(aqi),
    };
  });
}

export async function getGlobalCountryPollution(): Promise<{
  updatedAt: string;
  isLive: boolean;
  countries: CountryPollutionRecord[];
}> {
  const now = Date.now();
  if (cachedPayload && now < cacheExpiresAt) {
    return cachedPayload;
  }

  try {
    const chunkSize = 80;
    const chunks: CountryCentroid[][] = [];
    for (let i = 0; i < CENTROIDS.length; i += chunkSize) {
      chunks.push(CENTROIDS.slice(i, i + chunkSize));
    }

    const settled = await Promise.all(chunks.map((c) => fetchChunk(c)));
    const countries = settled.flat();

    cachedPayload = {
      updatedAt: new Date().toISOString(),
      isLive: true,
      countries,
    };
    cacheExpiresAt = now + 10 * 60 * 1000; // 10 min cache
    return cachedPayload;
  } catch {
    // Only if offline: return cached or deterministic fallback without crashing
    if (cachedPayload) return cachedPayload;

    const fallback: CountryPollutionRecord[] = CENTROIDS.map((c) => {
      const seed = Math.abs(Math.sin(c.lat * 9.3 + c.lng * 4.7)) * 140;
      const aqi = Math.round(18 + (seed % 118));
      return {
        id: c.id,
        name: c.name,
        lat: c.lat,
        lng: c.lng,
        aqi,
        pollutionPct: computePollutionPct(aqi),
        pm25: Number((aqi * 0.34).toFixed(1)),
        temperatureC: Number((22 - Math.abs(c.lat) * 0.35).toFixed(1)),
        level: classifyLevel(aqi),
      };
    });

    return {
      updatedAt: new Date().toISOString(),
      isLive: false,
      countries: fallback,
    };
  }
}
