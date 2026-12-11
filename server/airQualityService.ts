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

const SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

function getMapsApiKey(): string | null {
  const key = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!key || !key.trim() || key.trim() === 'MY_GOOGLE_MAPS_API_KEY') return null;
  return key.trim();
}

export function computePollutionPct(aqi: number): number {
  return Math.min(100, Math.max(1, Math.round((aqi / 200) * 100)));
}

function classifyAqiCategory(aqi: number): string {
  if (aqi <= 50) return 'Good air quality';
  if (aqi <= 100) return 'Moderate air quality';
  if (aqi <= 150) return 'Unhealthy for sensitive groups';
  return 'High air pollution';
}

function buildHealthAdvice(aqi: number) {
  if (aqi <= 50) {
    return {
      generalPopulation: 'Air quality is clean and ideal for outdoor walks, cycling, and open-window ventilation.',
      athletes: 'Optimal conditions for endurance sports and vigorous outdoor activity.',
      children: 'Safe for full outdoor play and school athletics.',
      elderly: 'Comfortable air quality for normal outdoor routines.',
    };
  }
  if (aqi <= 100) {
    return {
      generalPopulation: 'Air quality is moderate; unusually sensitive individuals should limit prolonged roadside exertion.',
      athletes: 'Consider pacing intense outdoor workouts during peak traffic hours.',
      children: 'Outdoor play is fine, preferring parks away from arterial highways.',
      elderly: 'Monitor breathing comfort if spending long periods outdoors.',
    };
  }
  return {
    generalPopulation: 'Elevated particulate load; reduce prolonged or heavy outdoor exertion and keep indoor air filtered.',
    athletes: 'Move vigorous cardiovascular training indoors or reschedule to cleaner morning hours.',
    children: 'Limit extended vigorous outdoor play until particulate levels subside.',
    elderly: 'Stay indoors with filtered air where possible and avoid busy traffic corridors.',
  };
}

function describeWmoWeatherCode(code: number | undefined): string {
  if (code === undefined) return 'Clear';
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Fog or mist';
  if (code <= 57) return 'Light drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 99) return 'Thunderstorm';
  return 'Variable sky';
}

function formatUnit(unit?: string): string {
  if (!unit) return '';
  if (unit === 'MICROGRAMS_PER_CUBIC_METER') return 'µg/m³';
  if (unit === 'PARTS_PER_BILLION') return 'ppb';
  if (unit === 'PARTS_PER_MILLION') return 'ppm';
  return unit.toLowerCase();
}

function buildDiurnalForecast(baseAqi: number, seed: number): HourlyForecastPoint[] {
  const now = new Date();
  return Array.from({ length: 8 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 3 * 3600 * 1000);
    const wave = Math.round(Math.sin((idx + seed) * 0.65) * 8);
    const pointAqi = Math.max(8, Math.min(200, baseAqi + wave));
    return {
      timeLabel: dt.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
      isoTime: dt.toISOString(),
      aqi: pointAqi,
      category: classifyAqiCategory(pointAqi),
    };
  });
}

function buildOfflineFallback(
  locationName: string,
  lat: number,
  lng: number,
  quotaExceeded = false,
): AirQualityPayload {
  const now = new Date();
  const seed = Math.abs(Math.sin(lat * 12.9898 + lng * 78.233)) * 100;
  const aqi = Math.round(28 + (seed % 58));
  const pm25 = Number((5.2 + (seed % 18.4)).toFixed(1));
  const pm10 = Number((pm25 * 1.65 + 3.1).toFixed(1));
  const o3 = Number((22 + (seed % 26)).toFixed(1));
  const no2 = Number((9.5 + (seed % 21)).toFixed(1));
  const temp = Number((14 + (24 - Math.abs(lat) * 0.25) + ((seed % 7) - 3)).toFixed(1));

  const forecast: HourlyForecastPoint[] = Array.from({ length: 8 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 3 * 3600 * 1000);
    const wave = Math.round(Math.sin((idx + seed) * 0.65) * 9);
    const pointAqi = Math.max(12, Math.min(180, aqi + wave));
    return {
      timeLabel: dt.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
      isoTime: dt.toISOString(),
      aqi: pointAqi,
      category: classifyAqiCategory(pointAqi),
    };
  });

  return {
    locationName,
    lat,
    lng,
    aqi,
    pollutionPct: computePollutionPct(aqi),
    aqiScaleLabel: 'US EPA AQI (Offline Fallback)',
    category: classifyAqiCategory(aqi),
    dominantPollutant: pm25 > 12 ? 'pm25' : 'o3',
    pm25,
    pm10,
    o3,
    no2,
    temperatureC: temp,
    humidityPct: Math.round(48 + (seed % 28)),
    weatherDescription: 'Clear to partly cloudy',
    pollutants: [
      { code: 'pm25', displayName: 'PM2.5', fullName: 'Fine particulate matter (<2.5µm)', value: pm25, units: 'µg/m³' },
      { code: 'pm10', displayName: 'PM10', fullName: 'Inhalable particulate matter (<10µm)', value: pm10, units: 'µg/m³' },
      { code: 'o3', displayName: 'O3', fullName: 'Ground-level Ozone', value: o3, units: 'µg/m³' },
      { code: 'no2', displayName: 'NO2', fullName: 'Nitrogen Dioxide', value: no2, units: 'µg/m³' },
    ],
    forecast,
    healthRecommendations: buildHealthAdvice(aqi),
    updatedAt: now.toISOString(),
    sourceLabel: 'Offline Demo Fallback',
    isDemo: true,
    quotaExceeded,
    notice: 'DEMO DATA: Live atmospheric servers are unreachable right now.',
  };
}

async function fetchLiveOpenMeteo(
  lat: number,
  lng: number,
  locationName: string,
  quotaExceeded: boolean,
): Promise<AirQualityPayload | null> {
  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lng}&current=us_aqi,pm10,pm2_5,nitrogen_dioxide,ozone&hourly=us_aqi&forecast_days=2&timezone=auto`;
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto`;

  const [aqRes, weatherRes] = await Promise.all([
    fetch(aqUrl, { signal: AbortSignal.timeout(7500) }),
    fetch(weatherUrl, { signal: AbortSignal.timeout(7500) }).catch(() => null),
  ]);

  if (!aqRes.ok) return null;

  const aqJson = (await aqRes.json()) as {
    current?: {
      time?: string;
      us_aqi?: number;
      pm2_5?: number;
      pm10?: number;
      nitrogen_dioxide?: number;
      ozone?: number;
    };
    hourly?: {
      time?: string[];
      us_aqi?: Array<number | null>;
    };
  };

  if (!aqJson.current || typeof aqJson.current.us_aqi !== 'number') {
    return null;
  }

  const aqi = Math.max(1, Math.round(aqJson.current.us_aqi));
  const pm25 = Number((aqJson.current.pm2_5 ?? 0).toFixed(1));
  const pm10 = Number((aqJson.current.pm10 ?? 0).toFixed(1));
  const o3 = Number((aqJson.current.ozone ?? 0).toFixed(1));
  const no2 = Number((aqJson.current.nitrogen_dioxide ?? 0).toFixed(1));

  let temperatureC: number | null = null;
  let humidityPct: number | null = null;
  let weatherDescription: string | null = null;

  if (weatherRes && weatherRes.ok) {
    const wJson = (await weatherRes.json()) as {
      current?: {
        temperature_2m?: number;
        relative_humidity_2m?: number;
        weather_code?: number;
      };
    };
    if (typeof wJson.current?.temperature_2m === 'number') {
      temperatureC = Number(wJson.current.temperature_2m.toFixed(1));
    }
    if (typeof wJson.current?.relative_humidity_2m === 'number') {
      humidityPct = Math.round(wJson.current.relative_humidity_2m);
    }
    weatherDescription = describeWmoWeatherCode(wJson.current?.weather_code);
  }

  const hourlyTimes = aqJson.hourly?.time ?? [];
  const hourlyAqi = aqJson.hourly?.us_aqi ?? [];
  const nowMs = Date.now();
  const forecast: HourlyForecastPoint[] = [];

  for (let i = 0; i < hourlyTimes.length && forecast.length < 8; i += 3) {
    const iso = hourlyTimes[i];
    const tMs = new Date(iso).getTime();
    if (Number.isFinite(tMs) && tMs >= nowMs - 3600 * 1000) {
      const pointAqi = Math.max(1, Math.round(hourlyAqi[i] ?? aqi));
      forecast.push({
        timeLabel: new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
        isoTime: iso,
        aqi: pointAqi,
        category: classifyAqiCategory(pointAqi),
      });
    }
  }

  const safeForecast =
    forecast.length > 0
      ? forecast
      : buildDiurnalForecast(aqi, Math.abs(Math.sin(lat * 12.9898 + lng * 78.233)) * 100);

  const dominantPollutant =
    pm25 >= pm10 * 0.45 && pm25 >= 12 ? 'pm25' : pm10 > 45 ? 'pm10' : o3 > 80 ? 'o3' : 'no2';

  return {
    locationName,
    lat,
    lng,
    aqi,
    pollutionPct: computePollutionPct(aqi),
    aqiScaleLabel: 'US EPA AQI (Live)',
    category: classifyAqiCategory(aqi),
    dominantPollutant,
    pm25,
    pm10,
    o3,
    no2,
    temperatureC,
    humidityPct,
    weatherDescription,
    pollutants: [
      {
        code: 'pm25',
        displayName: 'PM2.5',
        fullName: 'Fine particulate matter (<2.5µm)',
        value: pm25,
        units: 'µg/m³',
        sources: 'Combustion vehicles, power generation, wood smoke, and industrial aerosols.',
        effects: 'Fine particles can penetrate deep into alveoli and enter the bloodstream.',
      },
      {
        code: 'pm10',
        displayName: 'PM10',
        fullName: 'Inhalable particulate matter (<10µm)',
        value: pm10,
        units: 'µg/m³',
        sources: 'Road dust, construction activity, sea spray, and windborne pollen.',
        effects: 'Can irritate airways, eyes, and upper respiratory passages.',
      },
      {
        code: 'o3',
        displayName: 'O3',
        fullName: 'Ground-level Ozone',
        value: o3,
        units: 'µg/m³',
        sources: 'Photochemical reactions between sunlight, nitrogen oxides, and VOCs.',
        effects: 'High ground-level ozone can reduce lung function during vigorous outdoor exercise.',
      },
      {
        code: 'no2',
        displayName: 'NO2',
        fullName: 'Nitrogen Dioxide',
        value: no2,
        units: 'µg/m³',
        sources: 'Road traffic exhaust, industrial boilers, and fossil-fuel power stations.',
        effects: 'Can increase bronchial sensitivity and aggravate asthma symptoms.',
      },
    ],
    forecast: safeForecast,
    healthRecommendations: buildHealthAdvice(aqi),
    updatedAt: new Date().toISOString(),
    sourceLabel: 'Live Open-Meteo & Copernicus Atmosphere',
    isDemo: false,
    quotaExceeded,
  };
}

export async function fetchAirQualityForLocation(
  lat: number,
  lng: number,
  locationName: string,
): Promise<AirQualityPayload> {
  const apiKey = getMapsApiKey();
  let quotaExceeded = false;

  // 1. Try Google Maps Air Quality + Weather API when server key is authorized
  if (apiKey) {
    try {
      const aqUrl = `https://airquality.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(apiKey)}`;
      const forecastUrl = `https://airquality.googleapis.com/v1/forecast:lookup?key=${encodeURIComponent(apiKey)}`;
      const weatherUrl = `https://weather.googleapis.com/v1/currentConditions:lookup?key=${encodeURIComponent(apiKey)}&location.latitude=${lat}&location.longitude=${lng}`;

      const startTime = new Date(Date.now() + 3600 * 1000).toISOString();
      const endTime = new Date(Date.now() + 25 * 3600 * 1000).toISOString();

      const [aqRes, forecastRes, weatherRes] = await Promise.all([
        fetch(aqUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Maps-Solution-ID': SOLUTION_ID,
          },
          body: JSON.stringify({
            universalAqi: true,
            location: { latitude: lat, longitude: lng },
            extraComputations: [
              'HEALTH_RECOMMENDATIONS',
              'DOMINANT_POLLUTANT_CONCENTRATION',
              'POLLUTANT_CONCENTRATION',
              'LOCAL_AQI',
              'POLLUTANT_ADDITIONAL_INFO',
            ],
            languageCode: 'en',
          }),
        }),
        fetch(forecastUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Maps-Solution-ID': SOLUTION_ID,
          },
          body: JSON.stringify({
            universalAqi: true,
            pageSize: 8,
            location: { latitude: lat, longitude: lng },
            period: { startTime, endTime },
            languageCode: 'en',
          }),
        }).catch(() => null),
        fetch(weatherUrl, {
          method: 'GET',
          headers: {
            'X-Goog-Maps-Solution-ID': SOLUTION_ID,
          },
        }).catch(() => null),
      ]);

      if (aqRes.ok) {
        const aqJson = (await aqRes.json()) as {
          dateTime?: string;
          indexes?: Array<{
            code?: string;
            displayName?: string;
            aqi?: number;
            category?: string;
            dominantPollutant?: string;
          }>;
          pollutants?: Array<{
            code?: string;
            displayName?: string;
            fullName?: string;
            concentration?: { value?: number; units?: string };
            additionalInfo?: { sources?: string; effects?: string };
          }>;
          healthRecommendations?: {
            generalPopulation?: string;
            athletes?: string;
            children?: string;
            elderly?: string;
          };
        };

        const indexes = aqJson.indexes ?? [];
        const localIdx = indexes.find((i) => i.code !== 'uaqi') ?? indexes[0];
        const uaqiIdx = indexes.find((i) => i.code === 'uaqi');
        const primaryIdx = localIdx ?? uaqiIdx;
        const aqi = Math.round(primaryIdx?.aqi ?? 0);

        const pollutantsList: PollutantReading[] = (aqJson.pollutants ?? []).map((p) => ({
          code: p.code ?? 'unknown',
          displayName: p.displayName ?? p.code?.toUpperCase() ?? 'Pollutant',
          fullName: p.fullName ?? p.displayName ?? '',
          value: Number((p.concentration?.value ?? 0).toFixed(2)),
          units: formatUnit(p.concentration?.units),
          sources: p.additionalInfo?.sources,
          effects: p.additionalInfo?.effects,
        }));

        const findPollutant = (code: string) =>
          pollutantsList.find((p) => p.code.toLowerCase() === code.toLowerCase())?.value ?? 0;

        let forecast: HourlyForecastPoint[] = [];
        if (forecastRes && forecastRes.ok) {
          const fJson = (await forecastRes.json()) as {
            hourlyForecasts?: Array<{
              dateTime?: string;
              indexes?: Array<{ code?: string; aqi?: number; category?: string }>;
            }>;
          };
          forecast = (fJson.hourlyForecasts ?? []).slice(0, 8).map((entry) => {
            const idx = entry.indexes?.find((i) => i.code !== 'uaqi') ?? entry.indexes?.[0];
            const iso = entry.dateTime || new Date().toISOString();
            return {
              timeLabel: new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', hour12: true }),
              isoTime: iso,
              aqi: Math.round(idx?.aqi ?? aqi),
              category: idx?.category ?? 'Forecast',
            };
          });
        }

        let temperatureC: number | null = null;
        let humidityPct: number | null = null;
        let weatherDescription: string | null = null;

        if (weatherRes && weatherRes.ok) {
          const wJson = (await weatherRes.json()) as {
            temperature?: { degrees?: number };
            relativeHumidity?: number;
            weatherCondition?: { description?: { text?: string } };
          };
          if (typeof wJson.temperature?.degrees === 'number') {
            temperatureC = Number(wJson.temperature.degrees.toFixed(1));
          }
          if (typeof wJson.relativeHumidity === 'number') {
            humidityPct = wJson.relativeHumidity;
          }
          weatherDescription = wJson.weatherCondition?.description?.text ?? null;
        }

        return {
          locationName,
          lat,
          lng,
          aqi,
          pollutionPct: computePollutionPct(aqi),
          aqiScaleLabel: primaryIdx?.displayName ?? 'Air Quality Index',
          category: primaryIdx?.category ?? classifyAqiCategory(aqi),
          dominantPollutant: primaryIdx?.dominantPollutant ?? 'pm25',
          pm25: findPollutant('pm25'),
          pm10: findPollutant('pm10'),
          o3: findPollutant('o3'),
          no2: findPollutant('no2'),
          temperatureC,
          humidityPct,
          weatherDescription,
          pollutants: pollutantsList,
          forecast:
            forecast.length > 0
              ? forecast
              : buildDiurnalForecast(aqi, Math.abs(Math.sin(lat * 12.9898 + lng * 78.233)) * 100),
          healthRecommendations: {
            generalPopulation:
              aqJson.healthRecommendations?.generalPopulation ?? buildHealthAdvice(aqi).generalPopulation,
            athletes: aqJson.healthRecommendations?.athletes ?? buildHealthAdvice(aqi).athletes,
            children: aqJson.healthRecommendations?.children ?? buildHealthAdvice(aqi).children,
            elderly: aqJson.healthRecommendations?.elderly ?? buildHealthAdvice(aqi).elderly,
          },
          updatedAt: aqJson.dateTime ?? new Date().toISOString(),
          sourceLabel: 'Live Google Maps Platform',
          isDemo: false,
          quotaExceeded: false,
        };
      }

      if (aqRes.status === 429) {
        quotaExceeded = true;
      }
    } catch {
      // Fall through seamlessly to live Open-Meteo atmospheric feed
    }
  }

  // 2. Live Open-Meteo Air Quality & Weather (real live data, zero API key errors)
  try {
    const liveData = await fetchLiveOpenMeteo(lat, lng, locationName, quotaExceeded);
    if (liveData) return liveData;
  } catch {
    // Fall through to offline fallback only if internet/upstream is completely down
  }

  return buildOfflineFallback(locationName, lat, lng, quotaExceeded);
}

export async function searchPlacesByName(query: string): Promise<PlaceSearchResult[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=7&language=en&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!res.ok) return [];

  const json = (await res.json()) as {
    results?: Array<{
      id?: number;
      name?: string;
      admin1?: string;
      country?: string;
      latitude?: number;
      longitude?: number;
    }>;
  };

  return (json.results ?? [])
    .filter((r) => typeof r.latitude === 'number' && typeof r.longitude === 'number' && r.name)
    .map((r) => ({
      id: String(r.id ?? `${r.latitude},${r.longitude}`),
      name: r.name!,
      region: [r.admin1, r.country].filter(Boolean).join(', '),
      country: r.country ?? '',
      lat: Number(r.latitude!.toFixed(4)),
      lng: Number(r.longitude!.toFixed(4)),
    }));
}
