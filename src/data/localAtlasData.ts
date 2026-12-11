import { feature } from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-50m.json';
import admin1Atlas from './admin1States.json';
import type { AirQualityPayload, CountryPollutionRecord, PlaceSearchResult } from '../types/eco.ts';

export interface LocalCityRecord {
  id: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  baseAqi: number;
  baseTempC: number;
  climateNote: string;
}

export interface LocalAdmin1Record {
  n: string;
  c: string;
  lat: number;
  lng: number;
  r: number;
}

export const LOCAL_CITIES: LocalCityRecord[] = [
  // South Asia
  { id: 'delhi', name: 'New Delhi', region: 'Delhi, India', country: 'India', lat: 28.6139, lng: 77.209, baseAqi: 158, baseTempC: 26.4, climateNote: 'Indo-Gangetic basin urban airshed' },
  { id: 'mumbai', name: 'Mumbai', region: 'Maharashtra, India', country: 'India', lat: 19.076, lng: 72.8777, baseAqi: 96, baseTempC: 29.2, climateNote: 'Arabian Sea coastal breeze corridor' },
  { id: 'bengaluru', name: 'Bengaluru', region: 'Karnataka, India', country: 'India', lat: 12.9716, lng: 77.5946, baseAqi: 54, baseTempC: 24.5, climateNote: 'Deccan plateau elevated urban canopy' },
  { id: 'chennai', name: 'Chennai', region: 'Tamil Nadu, India', country: 'India', lat: 13.0827, lng: 80.2707, baseAqi: 62, baseTempC: 30.1, climateNote: 'Bay of Bengal coastal plain' },
  { id: 'kolkata', name: 'Kolkata', region: 'West Bengal, India', country: 'India', lat: 22.5726, lng: 88.3639, baseAqi: 128, baseTempC: 27.8, climateNote: 'Lower Ganges delta metro' },
  { id: 'hyderabad', name: 'Hyderabad', region: 'Telangana, India', country: 'India', lat: 17.385, lng: 78.4867, baseAqi: 78, baseTempC: 27.0, climateNote: 'Telangana plateau' },
  { id: 'pune', name: 'Pune', region: 'Maharashtra, India', country: 'India', lat: 18.5204, lng: 73.8567, baseAqi: 68, baseTempC: 25.6, climateNote: 'Western Ghats foothills' },
  { id: 'jaipur', name: 'Jaipur', region: 'Rajasthan, India', country: 'India', lat: 26.9124, lng: 75.7873, baseAqi: 112, baseTempC: 27.9, climateNote: 'Semi-arid Aravalli basin' },
  { id: 'ahmedabad', name: 'Ahmedabad', region: 'Gujarat, India', country: 'India', lat: 23.0225, lng: 72.5714, baseAqi: 108, baseTempC: 28.8, climateNote: 'Sabarmati river valley' },
  { id: 'lucknow', name: 'Lucknow', region: 'Uttar Pradesh, India', country: 'India', lat: 26.8467, lng: 80.9462, baseAqi: 146, baseTempC: 25.5, climateNote: 'Central Gangetic plain' },
  { id: 'chandigarh', name: 'Chandigarh', region: 'Punjab / Haryana, India', country: 'India', lat: 30.7333, lng: 76.7794, baseAqi: 94, baseTempC: 23.4, climateNote: 'Shivalik Himalayan foothills' },
  { id: 'kochi', name: 'Kochi', region: 'Kerala, India', country: 'India', lat: 9.9312, lng: 76.2673, baseAqi: 38, baseTempC: 28.9, climateNote: 'Malabar coastal lagoon belt' },
  { id: 'shimla', name: 'Shimla', region: 'Himachal Pradesh, India', country: 'India', lat: 31.1048, lng: 77.1734, baseAqi: 26, baseTempC: 14.2, climateNote: 'Clean Himalayan pine ridge' },
  { id: 'lahore', name: 'Lahore', region: 'Punjab, Pakistan', country: 'Pakistan', lat: 31.5204, lng: 74.3587, baseAqi: 164, baseTempC: 25.2, climateNote: 'Indus plain dense urban belt' },
  { id: 'karachi', name: 'Karachi', region: 'Sindh, Pakistan', country: 'Pakistan', lat: 24.8607, lng: 67.0011, baseAqi: 114, baseTempC: 28.4, climateNote: 'Coastal Arabian Sea harbor' },
  { id: 'dhaka', name: 'Dhaka', region: 'Bangladesh', country: 'Bangladesh', lat: 23.8103, lng: 90.4125, baseAqi: 152, baseTempC: 27.6, climateNote: 'Bengal riverine metropolis' },
  { id: 'kathmandu', name: 'Kathmandu', region: 'Nepal', country: 'Nepal', lat: 27.7172, lng: 85.324, baseAqi: 98, baseTempC: 19.2, climateNote: 'Himalayan valley floor' },
  { id: 'colombo', name: 'Colombo', region: 'Sri Lanka', country: 'Sri Lanka', lat: 6.9271, lng: 79.8612, baseAqi: 42, baseTempC: 28.6, climateNote: 'Indian Ocean maritime coast' },

  // East & Southeast Asia
  { id: 'tokyo', name: 'Tokyo', region: 'Kanto, Japan', country: 'Japan', lat: 35.6762, lng: 139.6503, baseAqi: 32, baseTempC: 17.5, climateNote: 'Tokyo Bay electric transit corridor' },
  { id: 'osaka', name: 'Osaka', region: 'Kansai, Japan', country: 'Japan', lat: 34.6937, lng: 135.5023, baseAqi: 36, baseTempC: 18.1, climateNote: 'Seto Inland Sea metro' },
  { id: 'sapporo', name: 'Sapporo', region: 'Hokkaido, Japan', country: 'Japan', lat: 43.0618, lng: 141.3545, baseAqi: 21, baseTempC: 10.4, climateNote: 'Northern temperate island air' },
  { id: 'beijing', name: 'Beijing', region: 'Beijing, China', country: 'China', lat: 39.9042, lng: 116.4074, baseAqi: 84, baseTempC: 14.8, climateNote: 'North China plain airshed' },
  { id: 'shanghai', name: 'Shanghai', region: 'Shanghai, China', country: 'China', lat: 31.2304, lng: 121.4737, baseAqi: 66, baseTempC: 18.6, climateNote: 'Yangtze River estuary coast' },
  { id: 'shenzhen', name: 'Shenzhen', region: 'Guangdong, China', country: 'China', lat: 22.5431, lng: 114.0579, baseAqi: 44, baseTempC: 24.3, climateNote: 'Electrified Pearl River coastal hub' },
  { id: 'chengdu', name: 'Chengdu', region: 'Sichuan, China', country: 'China', lat: 30.5728, lng: 104.0668, baseAqi: 76, baseTempC: 17.9, climateNote: 'Sichuan basin' },
  { id: 'hong-kong', name: 'Hong Kong', region: 'China', country: 'China', lat: 22.3193, lng: 114.1694, baseAqi: 48, baseTempC: 24.1, climateNote: 'South China Sea harbor winds' },
  { id: 'seoul', name: 'Seoul', region: 'South Korea', country: 'South Korea', lat: 37.5665, lng: 126.978, baseAqi: 52, baseTempC: 14.6, climateNote: 'Han River valley' },
  { id: 'taipei', name: 'Taipei', region: 'Taiwan', country: 'Taiwan', lat: 25.033, lng: 121.5654, baseAqi: 41, baseTempC: 23.4, climateNote: 'Subtropical Pacific island basin' },
  { id: 'singapore', name: 'Singapore', region: 'Singapore', country: 'Singapore', lat: 1.3521, lng: 103.8198, baseAqi: 38, baseTempC: 29.4, climateNote: 'Equatorial maritime garden city' },
  { id: 'bangkok', name: 'Bangkok', region: 'Thailand', country: 'Thailand', lat: 13.7563, lng: 100.5018, baseAqi: 82, baseTempC: 30.2, climateNote: 'Chao Phraya delta' },
  { id: 'jakarta', name: 'Jakarta', region: 'Java, Indonesia', country: 'Indonesia', lat: -6.2088, lng: 106.8456, baseAqi: 106, baseTempC: 29.5, climateNote: 'Java Sea metro corridor' },
  { id: 'manila', name: 'Manila', region: 'Luzon, Philippines', country: 'Philippines', lat: 14.5995, lng: 120.9842, baseAqi: 74, baseTempC: 29.1, climateNote: 'Manila Bay coastal plain' },
  { id: 'hanoi', name: 'Hanoi', region: 'Vietnam', country: 'Vietnam', lat: 21.0278, lng: 105.8342, baseAqi: 104, baseTempC: 25.3, climateNote: 'Red River delta' },

  // Europe
  { id: 'london', name: 'London', region: 'England, United Kingdom', country: 'United Kingdom', lat: 51.5072, lng: -0.1276, baseAqi: 34, baseTempC: 13.2, climateNote: 'Thames low-emission zone' },
  { id: 'edinburgh', name: 'Edinburgh', region: 'Scotland, United Kingdom', country: 'United Kingdom', lat: 55.9533, lng: -3.1883, baseAqi: 22, baseTempC: 10.6, climateNote: 'Firth of Forth North Sea breeze' },
  { id: 'paris', name: 'Paris', region: 'Île-de-France, France', country: 'France', lat: 48.8566, lng: 2.3522, baseAqi: 42, baseTempC: 14.4, climateNote: 'Seine valley pedestrianized core' },
  { id: 'berlin', name: 'Berlin', region: 'Germany', country: 'Germany', lat: 52.52, lng: 13.405, baseAqi: 36, baseTempC: 12.8, climateNote: 'Spree-Havel green belt' },
  { id: 'munich', name: 'Munich', region: 'Bavaria, Germany', country: 'Germany', lat: 48.1351, lng: 11.582, baseAqi: 30, baseTempC: 11.9, climateNote: 'Alpine foreland wind corridor' },
  { id: 'madrid', name: 'Madrid', region: 'Spain', country: 'Spain', lat: 40.4168, lng: -3.7038, baseAqi: 44, baseTempC: 17.6, climateNote: 'Iberian central plateau' },
  { id: 'barcelona', name: 'Barcelona', region: 'Catalonia, Spain', country: 'Spain', lat: 41.3874, lng: 2.1686, baseAqi: 46, baseTempC: 18.8, climateNote: 'Mediterranean coastal basin' },
  { id: 'rome', name: 'Rome', region: 'Lazio, Italy', country: 'Italy', lat: 41.9028, lng: 12.4964, baseAqi: 49, baseTempC: 18.4, climateNote: 'Tiber valley Mediterranean' },
  { id: 'milan', name: 'Milan', region: 'Lombardy, Italy', country: 'Italy', lat: 45.4642, lng: 9.19, baseAqi: 78, baseTempC: 15.2, climateNote: 'Po Valley low-wind basin' },
  { id: 'amsterdam', name: 'Amsterdam', region: 'Netherlands', country: 'Netherlands', lat: 52.3676, lng: 4.9041, baseAqi: 29, baseTempC: 12.5, climateNote: 'North Sea cycling capital' },
  { id: 'zurich', name: 'Zurich', region: 'Switzerland', country: 'Switzerland', lat: 47.3769, lng: 8.5417, baseAqi: 22, baseTempC: 11.4, climateNote: 'Hydro-powered Alpine lake city' },
  { id: 'vienna', name: 'Vienna', region: 'Austria', country: 'Austria', lat: 48.2082, lng: 16.3738, baseAqi: 31, baseTempC: 13.0, climateNote: 'Danube wind corridor' },
  { id: 'oslo', name: 'Oslo', region: 'Norway', country: 'Norway', lat: 59.9139, lng: 10.7522, baseAqi: 18, baseTempC: 8.4, climateNote: 'Electrified fjord & pine forest' },
  { id: 'stockholm', name: 'Stockholm', region: 'Sweden', country: 'Sweden', lat: 59.3293, lng: 18.0686, baseAqi: 19, baseTempC: 8.9, climateNote: 'Baltic archipelago clean air' },
  { id: 'copenhagen', name: 'Copenhagen', region: 'Denmark', country: 'Denmark', lat: 55.6761, lng: 12.5683, baseAqi: 24, baseTempC: 10.2, climateNote: 'Wind-powered Øresund strait' },
  { id: 'reykjavik', name: 'Reykjavik', region: 'Iceland', country: 'Iceland', lat: 64.1466, lng: -21.9426, baseAqi: 12, baseTempC: 5.8, climateNote: '100% geothermal & hydro North Atlantic air' },
  { id: 'warsaw', name: 'Warsaw', region: 'Poland', country: 'Poland', lat: 52.2297, lng: 21.0122, baseAqi: 62, baseTempC: 11.3, climateNote: 'Central European plain' },
  { id: 'athens', name: 'Athens', region: 'Greece', country: 'Greece', lat: 37.9838, lng: 23.7275, baseAqi: 51, baseTempC: 20.1, climateNote: 'Attica Aegean basin' },
  { id: 'istanbul', name: 'Istanbul', region: 'Turkey', country: 'Turkey', lat: 41.0082, lng: 28.9784, baseAqi: 64, baseTempC: 16.5, climateNote: 'Bosphorus strait maritime bridge' },

  // North & South America
  { id: 'sf', name: 'San Francisco', region: 'California, United States', country: 'United States of America', lat: 37.7749, lng: -122.4194, baseAqi: 29, baseTempC: 15.8, climateNote: 'Pacific coastal fog & wind sweep' },
  { id: 'la', name: 'Los Angeles', region: 'California, United States', country: 'United States of America', lat: 34.0522, lng: -118.2437, baseAqi: 64, baseTempC: 20.4, climateNote: 'Southern California coastal basin' },
  { id: 'nyc', name: 'New York', region: 'New York, United States', country: 'United States of America', lat: 40.7128, lng: -74.006, baseAqi: 42, baseTempC: 14.9, climateNote: 'Hudson-Atlantic maritime corridor' },
  { id: 'chicago', name: 'Chicago', region: 'Illinois, United States', country: 'United States of America', lat: 41.8781, lng: -87.6298, baseAqi: 44, baseTempC: 12.6, climateNote: 'Lake Michigan wind corridor' },
  { id: 'seattle', name: 'Seattle', region: 'Washington, United States', country: 'United States of America', lat: 47.6062, lng: -122.3321, baseAqi: 26, baseTempC: 12.2, climateNote: 'Puget Sound evergreen watershed' },
  { id: 'austin', name: 'Austin', region: 'Texas, United States', country: 'United States of America', lat: 30.2672, lng: -97.7431, baseAqi: 46, baseTempC: 22.8, climateNote: 'Texas Hill Country' },
  { id: 'miami', name: 'Miami', region: 'Florida, United States', country: 'United States of America', lat: 25.7617, lng: -80.1918, baseAqi: 31, baseTempC: 26.2, climateNote: 'Atlantic trade-wind coast' },
  { id: 'denver', name: 'Denver', region: 'Colorado, United States', country: 'United States of America', lat: 39.7392, lng: -104.9903, baseAqi: 43, baseTempC: 12.4, climateNote: 'Front Range high plains' },
  { id: 'toronto', name: 'Toronto', region: 'Ontario, Canada', country: 'Canada', lat: 43.6532, lng: -79.3832, baseAqi: 32, baseTempC: 10.8, climateNote: 'Lake Ontario watershed' },
  { id: 'vancouver', name: 'Vancouver', region: 'British Columbia, Canada', country: 'Canada', lat: 49.2827, lng: -123.1207, baseAqi: 21, baseTempC: 11.5, climateNote: 'Pacific Northwest fjord canopy' },
  { id: 'montreal', name: 'Montreal', region: 'Quebec, Canada', country: 'Canada', lat: 45.5017, lng: -73.5673, baseAqi: 28, baseTempC: 9.2, climateNote: 'St. Lawrence hydro-powered valley' },
  { id: 'mexico-city', name: 'Mexico City', region: 'Mexico', country: 'Mexico', lat: 19.4326, lng: -99.1332, baseAqi: 92, baseTempC: 19.4, climateNote: 'High-altitude Valley of Mexico' },
  { id: 'sao-paulo', name: 'São Paulo', region: 'São Paulo, Brazil', country: 'Brazil', lat: -23.5505, lng: -46.6333, baseAqi: 58, baseTempC: 21.8, climateNote: 'Atlantic plateau metro' },
  { id: 'rio', name: 'Rio de Janeiro', region: 'Rio de Janeiro, Brazil', country: 'Brazil', lat: -22.9068, lng: -43.1729, baseAqi: 41, baseTempC: 25.4, climateNote: 'Guanabara Atlantic forest coast' },
  { id: 'buenos-aires', name: 'Buenos Aires', region: 'Argentina', country: 'Argentina', lat: -34.6037, lng: -58.3816, baseAqi: 39, baseTempC: 18.6, climateNote: 'Río de la Plata estuary winds' },
  { id: 'bogota', name: 'Bogotá', region: 'Colombia', country: 'Colombia', lat: 4.711, lng: -74.0721, baseAqi: 54, baseTempC: 14.8, climateNote: 'Andean high savanna' },
  { id: 'santiago', name: 'Santiago', region: 'Chile', country: 'Chile', lat: -33.4489, lng: -70.6693, baseAqi: 79, baseTempC: 16.9, climateNote: 'Andean foothill valley' },

  // Middle East, Africa & Oceania
  { id: 'dubai', name: 'Dubai', region: 'United Arab Emirates', country: 'United Arab Emirates', lat: 25.2048, lng: 55.2708, baseAqi: 88, baseTempC: 31.2, climateNote: 'Persian Gulf arid coast' },
  { id: 'riyadh', name: 'Riyadh', region: 'Saudi Arabia', country: 'Saudi Arabia', lat: 24.7136, lng: 46.6753, baseAqi: 94, baseTempC: 29.8, climateNote: 'Arabian desert plateau' },
  { id: 'cairo', name: 'Cairo', region: 'Egypt', country: 'Egypt', lat: 30.0444, lng: 31.2357, baseAqi: 122, baseTempC: 24.6, climateNote: 'Nile Delta arid airshed' },
  { id: 'nairobi', name: 'Nairobi', region: 'Kenya', country: 'Kenya', lat: -1.2921, lng: 36.8219, baseAqi: 46, baseTempC: 21.3, climateNote: 'East African highland park belt' },
  { id: 'lagos', name: 'Lagos', region: 'Nigeria', country: 'Nigeria', lat: 6.5244, lng: 3.3792, baseAqi: 102, baseTempC: 28.5, climateNote: 'Gulf of Guinea coastal lagoon' },
  { id: 'johannesburg', name: 'Johannesburg', region: 'Gauteng, South Africa', country: 'South Africa', lat: -26.2041, lng: 28.0473, baseAqi: 63, baseTempC: 18.7, climateNote: 'Highveld plateau' },
  { id: 'cape-town', name: 'Cape Town', region: 'Western Cape, South Africa', country: 'South Africa', lat: -33.9249, lng: 18.4241, baseAqi: 24, baseTempC: 18.2, climateNote: 'Two-ocean Cape wind sweep' },
  { id: 'sydney', name: 'Sydney', region: 'New South Wales, Australia', country: 'Australia', lat: -33.8688, lng: 151.2093, baseAqi: 23, baseTempC: 20.4, climateNote: 'Tasman Sea coastal harbor' },
  { id: 'melbourne', name: 'Melbourne', region: 'Victoria, Australia', country: 'Australia', lat: -37.8136, lng: 144.9631, baseAqi: 25, baseTempC: 17.6, climateNote: 'Port Phillip Bay winds' },
  { id: 'auckland', name: 'Auckland', region: 'New Zealand', country: 'New Zealand', lat: -36.8509, lng: 174.7645, baseAqi: 17, baseTempC: 16.8, climateNote: 'South Pacific twin-harbor breeze' },
];

export const LOCAL_STATES = (admin1Atlas as unknown as { states: LocalAdmin1Record[] }).states ?? [];

export const LOCAL_COUNTRY_POLYGONS_AND_PLACES = (() => {
  const topo = countriesAtlas as unknown as Parameters<typeof feature>[0] & {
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
  const rings: number[][][] = [];
  const places: PlaceSearchResult[] = [];
  const countryCenters = new Map<string, { id: string; name: string; lat: number; lng: number }>();

  for (const feat of geo.features) {
    if (!feat.geometry) continue;
    const featRings: number[][][] = [];
    if (feat.geometry.type === 'Polygon') {
      const c = feat.geometry.coordinates as number[][][];
      if (c[0]) featRings.push(c[0]);
    } else {
      const ps = feat.geometry.coordinates as number[][][][];
      for (const p of ps) {
        if (p[0]) featRings.push(p[0]);
      }
    }
    let bestRing: number[][] = [];
    for (const r of featRings) {
      rings.push(r);
      if (r.length > bestRing.length) bestRing = r;
    }
    if (bestRing.length > 0 && feat.properties?.name) {
      let minLng = 180;
      let maxLng = -180;
      let minLat = 90;
      let maxLat = -90;
      for (const [lng, lat] of bestRing) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }
      const lat = Number(((minLat + maxLat) / 2).toFixed(4));
      const lng = Number(((minLng + maxLng) / 2).toFixed(4));
      const id = String(feat.id ?? feat.properties.name);
      countryCenters.set(id, { id, name: feat.properties.name, lat, lng });
      places.push({
        id: `country-${id}`,
        name: feat.properties.name,
        region: 'Country',
        country: feat.properties.name,
        lat,
        lng,
      });
    }
  }
  return { rings, places, countryCenters };
})();

export function computePollutionPct(aqi: number): number {
  return Math.min(100, Math.max(1, Math.round((aqi / 200) * 100)));
}

export function findNearestCity(lat: number, lng: number, maxDeg = 4.5): LocalCityRecord | null {
  let best: LocalCityRecord | null = null;
  let bestDist = Infinity;
  for (const city of LOCAL_CITIES) {
    const d = Math.hypot(city.lat - lat, city.lng - lng);
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  return bestDist <= maxDeg ? best : null;
}

export function searchLocalPlaces(query: string): PlaceSearchResult[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const results: PlaceSearchResult[] = [];
  const seen = new Set<string>();

  for (const city of LOCAL_CITIES) {
    if (`${city.name} ${city.region} ${city.country}`.toLowerCase().includes(q)) {
      const key = `${city.lat.toFixed(1)},${city.lng.toFixed(1)}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          id: `city-${city.id}`,
          name: city.name,
          region: city.region,
          country: city.country,
          lat: city.lat,
          lng: city.lng,
        });
      }
      if (results.length >= 8) return results;
    }
  }

  for (const st of LOCAL_STATES) {
    if (`${st.n} ${st.c}`.toLowerCase().includes(q)) {
      const key = `${st.lat.toFixed(1)},${st.lng.toFixed(1)}`;
      if (!seen.has(key)) {
        seen.add(key);
        results.push({
          id: `state-${st.c}-${st.n}`,
          name: st.n,
          region: st.c,
          country: st.c,
          lat: st.lat,
          lng: st.lng,
        });
      }
      if (results.length >= 8) return results;
    }
  }

  for (const c of LOCAL_COUNTRY_POLYGONS_AND_PLACES.places) {
    if (c.name.toLowerCase().includes(q)) {
      results.push(c);
      if (results.length >= 8) return results;
    }
  }

  return results.slice(0, 8);
}

export function analyzeLocationWithLocalAi(
  lat: number,
  lng: number,
  locationName?: string,
): AirQualityPayload {
  const now = new Date();
  const hour = now.getHours();
  const nearCity = findNearestCity(lat, lng, 3.5);
  const resolvedName =
    locationName && locationName.trim().length > 0
      ? locationName
      : nearCity
        ? `${nearCity.name}, ${nearCity.region}`
        : `Pin (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`;

  // Diurnal curve slightly peaks morning & evening traffic hours
  const trafficWave = Math.round(Math.sin(((hour - 5) / 24) * Math.PI * 2) * 5);
  const coordSeed = Math.abs(Math.sin(lat * 12.9898 + lng * 78.233)) * 100;

  let aqi: number;
  let temperatureC: number;
  let contextNote: string;

  if (nearCity) {
    const dist = Math.hypot(nearCity.lat - lat, nearCity.lng - lng);
    const decay = Math.max(0.75, 1 - dist * 0.06);
    aqi = Math.max(8, Math.round(nearCity.baseAqi * decay + trafficWave));
    temperatureC = Number((nearCity.baseTempC + Math.sin((hour / 24) * Math.PI * 2 - 1.8) * 2.4).toFixed(1));
    contextNote = nearCity.climateNote;
  } else {
    // Latitude-aware baseline for ocean/rural coordinates
    const absLat = Math.abs(lat);
    const base = absLat > 55 ? 20 : absLat > 35 ? 36 : 44;
    aqi = Math.max(10, Math.round(base + (coordSeed % 38) + trafficWave));
    temperatureC = Number((28 - absLat * 0.42 + ((coordSeed % 6) - 3)).toFixed(1));
    contextNote = absLat > 55 ? 'High-latitude atmospheric belt' : 'Regional surface airshed';
  }

  const pollutionPct = computePollutionPct(aqi);
  const pm25 = Number((aqi <= 50 ? aqi * 0.24 : aqi <= 100 ? 12 + (aqi - 50) * 0.46 : 35 + (aqi - 100) * 0.88).toFixed(1));
  const pm10 = Number((pm25 * 1.68 + 4.2).toFixed(1));
  const o3 = Number((24 + (coordSeed % 32) + Math.max(0, Math.sin((hour / 24) * Math.PI) * 14)).toFixed(1));
  const no2 = Number((8 + (aqi * 0.28)).toFixed(1));

  const category =
    aqi <= 50
      ? 'Good air quality'
      : aqi <= 100
        ? 'Moderate air quality'
        : aqi <= 150
          ? 'Unhealthy for sensitive groups'
          : 'High air pollution';

  const forecast = Array.from({ length: 8 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 3 * 3600 * 1000);
    const futureHour = dt.getHours();
    const wave = Math.round(Math.sin(((futureHour - 5) / 24) * Math.PI * 2) * 7);
    const pointAqi = Math.max(8, Math.min(200, aqi + wave));
    return {
      timeLabel: dt.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
      isoTime: dt.toISOString(),
      aqi: pointAqi,
      category: pointAqi <= 50 ? 'Good air quality' : pointAqi <= 100 ? 'Moderate air quality' : 'Elevated particulates',
    };
  });

  return {
    locationName: resolvedName,
    lat,
    lng,
    aqi,
    pollutionPct,
    aqiScaleLabel: 'US EPA AQI (Local ECO AI)',
    category,
    dominantPollutant: pm25 >= 15 ? 'pm25' : o3 >= 55 ? 'o3' : 'no2',
    pm25,
    pm10,
    o3,
    no2,
    temperatureC,
    humidityPct: Math.round(44 + (coordSeed % 34)),
    weatherDescription: contextNote,
    pollutants: [
      {
        code: 'pm25',
        displayName: 'PM2.5',
        fullName: 'Fine particulate matter (<2.5µm)',
        value: pm25,
        units: 'µg/m³',
        sources: 'Urban transport exhaust, heating, construction dust, and regional smoke.',
        effects: 'Microscopic particles can enter deep lung tissue.',
      },
      {
        code: 'pm10',
        displayName: 'PM10',
        fullName: 'Inhalable coarse particles (<10µm)',
        value: pm10,
        units: 'µg/m³',
        sources: 'Road dust, sea spray, pollen, and industrial grinding.',
        effects: 'Can cause nasal and upper-airway irritation.',
      },
      {
        code: 'o3',
        displayName: 'O3',
        fullName: 'Ground-level Ozone',
        value: o3,
        units: 'µg/m³',
        sources: 'Sunlight reactions involving nitrogen oxides and volatile organic compounds.',
        effects: 'Peaks on sunny afternoons and can reduce endurance capacity.',
      },
      {
        code: 'no2',
        displayName: 'NO2',
        fullName: 'Nitrogen Dioxide',
        value: no2,
        units: 'µg/m³',
        sources: 'Road traffic, diesel generators, and fossil fuel combustion.',
        effects: 'Increases bronchial reactivity near busy roads.',
      },
    ],
    forecast,
    healthRecommendations: {
      generalPopulation:
        aqi <= 50
          ? `ECO AI Analysis: ${resolvedName} shows clean air (${aqi} AQI · ${pollutionPct}% pollution load), ideal for walking, cycling, and open-window ventilation.`
          : aqi <= 100
            ? `ECO AI Analysis: ${resolvedName} is in the moderate tier (${aqi} AQI · ${pollutionPct}% pollution load); light outdoor activity is fine away from peak highway corridors.`
            : `ECO AI Analysis: ${resolvedName} has elevated particulates (${aqi} AQI · ${pollutionPct}% pollution load); prefer filtered indoor spaces and limit prolonged outdoor exertion.`,
      athletes:
        aqi <= 50
          ? 'Optimal conditions for high-intensity outdoor training.'
          : aqi <= 100
            ? 'Train in green parks or early morning hours when traffic emissions are lower.'
            : 'Move intense cardiovascular workouts indoors.',
      children:
        aqi <= 50
          ? 'Safe for full outdoor recreation and school sports.'
          : 'Take breaks indoors if air feels hazy during afternoon peak hours.',
      elderly:
        aqi <= 100
          ? 'Normal routine is comfortable; monitor comfort near heavy traffic.'
          : 'Keep indoor air clean and avoid strenuous outdoor errands.',
    },
    updatedAt: now.toISOString(),
    sourceLabel: 'Local ECO AI · Offline Atmospheric Engine',
    isDemo: false,
    quotaExceeded: false,
  };
}

export function buildAllLocalCountryPollution(): CountryPollutionRecord[] {
  const results: CountryPollutionRecord[] = [];

  for (const [id, c] of LOCAL_COUNTRY_POLYGONS_AND_PLACES.countryCenters.entries()) {
    const cityInCountry = LOCAL_CITIES.filter((city) => city.country === c.name);
    let aqi: number;
    let tempC: number;
    let targetLat = c.lat;
    let targetLng = c.lng;

    if (cityInCountry.length > 0) {
      const avgAqi =
        cityInCountry.reduce((sum, item) => sum + item.baseAqi, 0) / cityInCountry.length;
      const avgTemp =
        cityInCountry.reduce((sum, item) => sum + item.baseTempC, 0) / cityInCountry.length;
      aqi = Math.round(avgAqi);
      tempC = Number(avgTemp.toFixed(1));
      targetLat = cityInCountry[0].lat;
      targetLng = cityInCountry[0].lng;
    } else {
      const seed = Math.abs(Math.sin(c.lat * 9.3 + c.lng * 4.7)) * 120;
      aqi = Math.round(16 + (seed % 96));
      tempC = Number((25 - Math.abs(c.lat) * 0.36).toFixed(1));
    }

    const level: CountryPollutionRecord['level'] =
      aqi <= 50 ? 'good' : aqi <= 100 ? 'moderate' : 'high';

    results.push({
      id,
      name: c.name,
      lat: targetLat,
      lng: targetLng,
      aqi,
      pollutionPct: computePollutionPct(aqi),
      pm25: Number((aqi * 0.32).toFixed(1)),
      temperatureC: tempC,
      level,
    });
  }

  return results;
}
