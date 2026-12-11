import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Activity,
  Droplets,
  Globe2,
  MapPin,
  MessageSquare,
  Search,
  Sprout,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useEcoPlatform } from '../context/EcoPlatformContext.tsx';
import { PRESET_CITIES } from '../data/ecoData.ts';
import { getLandAndAgricultureProfile } from '../data/landAgricultureData.ts';
import { analyzeLocationWithLocalAi, searchLocalPlaces } from '../data/localAtlasData.ts';
import { LocalMapCanvas } from './LocalMapCanvas.tsx';
import type {
  AirQualityPayload,
  AppVersionMode,
  PlaceSearchResult,
} from '../types/eco.ts';

interface AirQualityDashboardProps {
  isLit: boolean;
  appVersion: AppVersionMode;
  externalPlace?: PlaceSearchResult | null;
  onAskAiAboutPlace?: (placeName: string, aqi: number, pollutionPct: number) => void;
  onNavigateEarth?: () => void;
}

const RAW_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? '';
const MAPS_API_KEY =
  RAW_MAPS_KEY.trim() && RAW_MAPS_KEY.trim() !== 'MY_GOOGLE_MAPS_API_KEY'
    ? RAW_MAPS_KEY.trim()
    : '';

function getAqiColorSpec(aqi: number) {
  if (aqi <= 50) {
    return {
      badge: 'bg-emerald-500/18 text-emerald-300 border-emerald-400/45',
      lightBadge: 'bg-emerald-700/12 text-emerald-900 border-emerald-700/35',
      bar: '#34D399',
      pinBg: '#10B981',
      pinBorder: '#064E3B',
      label: 'Clean Air',
    };
  }
  if (aqi <= 100) {
    return {
      badge: 'bg-amber-500/18 text-amber-200 border-amber-400/45',
      lightBadge: 'bg-amber-600/15 text-amber-900 border-amber-700/35',
      bar: '#FBBF24',
      pinBg: '#F59E0B',
      pinBorder: '#78350F',
      label: 'Moderate',
    };
  }
  return {
    badge: 'bg-rose-500/18 text-rose-200 border-rose-400/45',
    lightBadge: 'bg-rose-600/15 text-rose-900 border-rose-700/35',
    bar: '#F87171',
    pinBg: '#EF4444',
    pinBorder: '#7F1D1D',
    label: 'Elevated Pollution',
  };
}

function MapCameraSync({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  const prevKeyRef = useRef<string>('');

  useEffect(() => {
    if (!map) return;
    const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    if (prevKeyRef.current === key) return;
    prevKeyRef.current = key;
    map.panTo({ lat, lng });
  }, [map, lat, lng]);

  return null;
}

export function AirQualityDashboard({
  isLit,
  appVersion,
  externalPlace,
  onAskAiAboutPlace,
  onNavigateEarth,
}: AirQualityDashboardProps) {
  const { state, currentTelemetry, isBrowserOnline, setSelectedLocation } = useEcoPlatform();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PlaceSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [healthTab, setHealthTab] = useState<
    'generalPopulation' | 'athletes' | 'children' | 'elderly'
  >('generalPopulation');
  const [mapEngine, setMapEngine] = useState<'google' | 'atlas'>('google');
  const [googleMapsFailed, setGoogleMapsFailed] = useState(false);

  const canUseGoogleMaps =
    Boolean(MAPS_API_KEY) &&
    appVersion === 'online' &&
    isBrowserOnline &&
    mapEngine === 'google' &&
    !googleMapsFailed;

  const selectedCoords = useMemo(
    () => ({ lat: state.selectedLocation.lat, lng: state.selectedLocation.lng }),
    [state.selectedLocation.lat, state.selectedLocation.lng],
  );

  const lastExternalIdRef = useRef<string>('');
  useEffect(() => {
    if (!externalPlace) return;
    const extKey = `${externalPlace.id}:${externalPlace.lat}:${externalPlace.lng}`;
    if (lastExternalIdRef.current === extKey) return;
    lastExternalIdRef.current = extKey;
    const displayName =
      externalPlace.region && externalPlace.region !== 'Country'
        ? `${externalPlace.name}, ${externalPlace.region}`
        : externalPlace.name;
    setSelectedLocation({
      name: displayName,
      lat: externalPlace.lat,
      lng: externalPlace.lng,
    });
  }, [externalPlace, setSelectedLocation]);

  // Listen for Google Maps auth failure cleanly so it degrades to LocalMapCanvas instead of showing a broken frame
  useEffect(() => {
    const win = window as unknown as { gm_authFailure?: () => void };
    const prevHandler = win.gm_authFailure;
    win.gm_authFailure = () => {
      setGoogleMapsFailed(true);
      prevHandler?.();
    };
    return () => {
      win.gm_authFailure = prevHandler;
    };
  }, []);

  const handleSelectCoordinates = useCallback(
    (lat: number, lng: number, label?: string) => {
      const safeLat = Number(lat.toFixed(4));
      const safeLng = Number(lng.toFixed(4));
      const resolvedLabel =
        label && label.trim()
          ? label.trim()
          : analyzeLocationWithLocalAi(safeLat, safeLng).locationName;
      setSelectedLocation({
        name: resolvedLabel,
        lat: safeLat,
        lng: safeLng,
      });
      setSearchResults([]);
    },
    [setSelectedLocation],
  );

  const handleSearch = async (queryText: string) => {
    const q = queryText.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }

    const localHits = searchLocalPlaces(q);
    if (appVersion === 'offline' || !isBrowserOnline) {
      setSearchResults(localHits);
      return;
    }

    setSearching(true);
    try {
      const res = await fetch(`/api/search-places?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error('Search unavailable');
      const data = (await res.json()) as { results?: PlaceSearchResult[] };
      const remote = Array.isArray(data.results) ? data.results : [];
      setSearchResults(remote.length > 0 ? remote : localHits);
    } catch {
      setSearchResults(localHits);
    } finally {
      setSearching(false);
    }
  };

  const telemetry: AirQualityPayload = currentTelemetry;
  const colorSpec = getAqiColorSpec(telemetry.aqi);
  const landProfile = useMemo(
    () => getLandAndAgricultureProfile(telemetry.lat, telemetry.lng, telemetry.locationName),
    [telemetry.lat, telemetry.lng, telemetry.locationName],
  );

  return (
    <section
      id="air-quality"
      className="scroll-mt-16 py-20 px-6 md:px-12 max-w-[1280px] mx-auto border-t border-[var(--border-subtle)]"
      aria-labelledby="air-quality-heading"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
        <div>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D4AF6A] mb-2">
            Knowledge Mode · Environmental Maps &amp; Telemetry
          </p>
          <h2
            id="air-quality-heading"
            className="font-display text-3xl md:text-5xl font-semibold tracking-tight"
          >
            AQI &amp; Environmental Map
          </h2>
          <p className="text-sm opacity-80 mt-2 max-w-2xl">
            Inspect live or offline Air Quality Index (AQI), PM2.5, PM10, Ozone (O₃), NO₂, temperature, humidity, health advisories, and regional soil fertility across any city or coordinate.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {MAPS_API_KEY && appVersion === 'online' && isBrowserOnline && !googleMapsFailed && (
            <div
              className="inline-flex items-center p-1 rounded-xl border border-[var(--border-subtle)] theme-surface bg-[var(--surface-elevated)] text-xs"
              role="group"
              aria-label="Choose map renderer"
            >
              <button
                type="button"
                onClick={() => setMapEngine('google')}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                  mapEngine === 'google' ? 'bg-[#064E3B] text-[#F5F0E5]' : 'opacity-75 hover:opacity-100'
                }`}
              >
                Google Maps
              </button>
              <button
                type="button"
                onClick={() => setMapEngine('atlas')}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
                  mapEngine === 'atlas' ? 'bg-[#064E3B] text-[#F5F0E5]' : 'opacity-75 hover:opacity-100'
                }`}
              >
                Vector Atlas
              </button>
            </div>
          )}

          {onNavigateEarth && (
            <button
              type="button"
              onClick={onNavigateEarth}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] border border-[#D4AF6A]/45 text-xs font-semibold cursor-pointer"
            >
              <Globe2 className="w-4 h-4 text-[#D4AF6A]" />
              <span>Explore 3D Country Earth</span>
            </button>
          )}
        </div>
      </div>

      {/* Search Bar & Preset Quick Picks */}
      <div className="mb-6 space-y-3">
        <div className="relative max-w-2xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSearch(searchQuery);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#D4AF6A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim().length < 2) setSearchResults([]);
                }}
                placeholder="Search any city, state, or country (e.g., New Delhi, Punjab, Tokyo, London)..."
                aria-label="Search city or country for AQI and soil analysis"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-xs sm:text-sm theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] focus:outline-none focus:border-[#D4AF6A]"
              />
            </div>
            <button
              type="submit"
              disabled={searching || searchQuery.trim().length < 2}
              className="px-4 py-2.5 rounded-xl bg-[#D4AF6A] text-[#071B18] hover:bg-[#E2C284] disabled:opacity-45 text-xs font-semibold cursor-pointer shrink-0"
            >
              {searching ? 'Searching...' : 'Locate'}
            </button>
          </form>

          {searchResults.length > 0 && (
            <div
              role="listbox"
              aria-label="Location search results"
              className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl border border-[#D4AF6A]/45 theme-surface bg-[var(--surface-elevated)] shadow-2xl overflow-hidden max-h-64 overflow-y-auto"
            >
              {searchResults.map((place) => (
                <button
                  key={place.id}
                  type="button"
                  role="option"
                  onClick={() => {
                    const label =
                      place.region && place.region !== 'Country'
                        ? `${place.name}, ${place.region}`
                        : place.name;
                    handleSelectCoordinates(place.lat, place.lng, label);
                    setSearchQuery(place.name);
                  }}
                  className="w-full px-4 py-2.5 text-left text-xs flex items-center justify-between gap-3 hover:bg-[#D4AF6A]/15 border-b border-[var(--border-subtle)] last:border-b-0 cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#D4AF6A] shrink-0" />
                    <span className="font-semibold truncate">{place.name}</span>
                    {place.region && (
                      <span className="opacity-70 truncate">· {place.region}</span>
                    )}
                  </span>
                  <span className="font-mono-tabular text-[10px] opacity-65 shrink-0">
                    {place.lat.toFixed(2)}°, {place.lng.toFixed(2)}°
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Preset Reference Cities */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium opacity-70 mr-1">Quick Benchmarks:</span>
          {PRESET_CITIES.map((city) => {
            const isSelected =
              Math.abs(city.lat - selectedCoords.lat) < 0.05 &&
              Math.abs(city.lng - selectedCoords.lng) < 0.05;
            return (
              <button
                key={city.id}
                type="button"
                onClick={() =>
                  handleSelectCoordinates(city.lat, city.lng, `${city.name}, ${city.region}`)
                }
                className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A]'
                    : 'theme-surface bg-[var(--surface-elevated)] border-[var(--border-subtle)] hover:border-[#D4AF6A]'
                }`}
              >
                {city.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Grid: Interactive Map + AQI Telemetry & Health Readout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 cols: Live Google Maps or Interactive Offline Vector Atlas */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="w-full h-[400px] sm:h-[460px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] shadow-lg relative">
            {canUseGoogleMaps ? (
              <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']}>
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  internalUsageAttributionIds={[
                    'gmp_mcp_codeassist_v1_aistudio',
                    'gmp_git_agentskills_v1',
                  ]}
                  defaultCenter={selectedCoords}
                  defaultZoom={6}
                  gestureHandling="greedy"
                  onClick={(e) => {
                    const latLng = e.detail.latLng;
                    if (latLng) {
                      handleSelectCoordinates(latLng.lat, latLng.lng);
                    }
                  }}
                  style={{ width: '100%', height: '100%' }}
                >
                  <MapCameraSync lat={selectedCoords.lat} lng={selectedCoords.lng} />

                  {/* Active Selected Location Pin */}
                  <AdvancedMarker
                    position={selectedCoords}
                    title={`${telemetry.locationName} · AQI ${telemetry.aqi}`}
                  >
                    <Pin
                      background={colorSpec.pinBg}
                      borderColor={colorSpec.pinBorder}
                      glyphColor="#FFFFFF"
                      scale={1.25}
                    />
                  </AdvancedMarker>

                  {/* Benchmark Cities */}
                  {PRESET_CITIES.map((city) => (
                    <AdvancedMarker
                      key={city.id}
                      position={{ lat: city.lat, lng: city.lng }}
                      title={`${city.name}, ${city.region}`}
                      onClick={() =>
                        handleSelectCoordinates(city.lat, city.lng, `${city.name}, ${city.region}`)
                      }
                    >
                      <Pin
                        background="#064E3B"
                        borderColor="#D4AF6A"
                        glyphColor="#F5F0E5"
                        scale={0.85}
                      />
                    </AdvancedMarker>
                  ))}
                </GoogleMap>
              </APIProvider>
            ) : (
              <LocalMapCanvas
                selectedCoords={selectedCoords}
                locationLabel={telemetry.locationName}
                isLit={isLit}
                onSelectPoint={handleSelectCoordinates}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] opacity-75 px-1">
            <span>
              Click anywhere on the map to inspect real-time or offline local air quality, weather, and regional land fertility.
            </span>
            <span className="font-mono-tabular">
              {selectedCoords.lat.toFixed(3)}°, {selectedCoords.lng.toFixed(3)}°
            </span>
          </div>
        </div>

        {/* Right 5 cols: Live Telemetry Card + Pollutants + Weather */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="p-5 sm:p-6 rounded-2xl theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] space-y-5 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#D4AF6A]">
                  {telemetry.sourceLabel}
                </p>
                <h3 className="font-display text-2xl sm:text-3xl font-semibold leading-tight mt-0.5 truncate">
                  {telemetry.locationName}
                </h3>
                <p className="text-[11px] opacity-70 mt-0.5">{telemetry.aqiScaleLabel}</p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border shrink-0 ${
                  isLit ? colorSpec.lightBadge : colorSpec.badge
                }`}
              >
                {colorSpec.label}
              </span>
            </div>

            {telemetry.notice && (
              <p className="text-[11px] px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-400/35 opacity-90">
                {telemetry.notice}
              </p>
            )}

            {/* Primary AQI + Pollution % + Weather Trio */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider opacity-70">
                  <Activity className="w-3 h-3 text-[#D4AF6A]" />
                  <span>US AQI</span>
                </span>
                <p className="font-mono-tabular text-2xl font-bold mt-1">{telemetry.aqi}</p>
                <p className="text-[10px] opacity-75 truncate">{telemetry.category}</p>
              </div>

              <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider opacity-70">
                  <Wind className="w-3 h-3 text-[#D4AF6A]" />
                  <span>Pollution</span>
                </span>
                <p className="font-mono-tabular text-2xl font-bold mt-1">
                  {telemetry.pollutionPct}%
                </p>
                <div className="w-full h-1.5 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.min(100, telemetry.pollutionPct)}%`,
                      backgroundColor: colorSpec.bar,
                    }}
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider opacity-70">
                  <Thermometer className="w-3 h-3 text-[#D4AF6A]" />
                  <span>Weather</span>
                </span>
                <p className="font-mono-tabular text-2xl font-bold mt-1">
                  {telemetry.temperatureC !== null ? `${telemetry.temperatureC}°C` : '—'}
                </p>
                <p className="text-[10px] opacity-75 flex items-center gap-1 truncate">
                  <Droplets className="w-2.5 h-2.5 text-[#D4AF6A]" />
                  <span>{telemetry.humidityPct !== null ? `${telemetry.humidityPct}% RH` : 'Clear'}</span>
                </p>
              </div>
            </div>

            {/* 4 Key Pollutants Grid (PM2.5, PM10, O3, NO2) */}
            <div>
              <div className="flex items-center justify-between text-[11px] mb-2">
                <span className="font-semibold text-[#D4AF6A]">Atmospheric Pollutants</span>
                <span className="opacity-70 uppercase font-mono-tabular">
                  Dominant: {telemetry.dominantPollutant}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { code: 'PM2.5', value: telemetry.pm25, desc: 'Fine particulates' },
                  { code: 'PM10', value: telemetry.pm10, desc: 'Coarse road dust' },
                  { code: 'O₃', value: telemetry.o3, desc: 'Ground-level ozone' },
                  { code: 'NO₂', value: telemetry.no2, desc: 'Nitrogen dioxide' },
                ].map((item) => (
                  <div
                    key={item.code}
                    className="p-2.5 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold">{item.code}</p>
                      <p className="text-[10px] opacity-70">{item.desc}</p>
                    </div>
                    <p className="font-mono-tabular text-xs font-semibold text-[#D4AF6A]">
                      {item.value} <span className="text-[10px] opacity-75">µg/m³</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Hourly AQI Forecast Strip */}
            {telemetry.forecast.length > 0 && (
              <div>
                <p className="text-[11px] font-semibold text-[#D4AF6A] mb-2">
                  24-Hour AQI Outlook
                </p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                  {telemetry.forecast.slice(0, 8).map((pt, idx) => {
                    const ptColor = getAqiColorSpec(pt.aqi);
                    return (
                      <div
                        key={`${pt.timeLabel}-${idx}`}
                        className="p-1.5 rounded-lg bg-[var(--surface-canvas)] border border-[var(--border-subtle)] text-center"
                      >
                        <p className="text-[9px] opacity-70 truncate">{pt.timeLabel}</p>
                        <p
                          className="font-mono-tabular text-xs font-bold mt-0.5"
                          style={{ color: ptColor.bar }}
                        >
                          {pt.aqi}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action CTA: Ask Knowledge AI */}
            {onAskAiAboutPlace && (
              <button
                type="button"
                onClick={() =>
                  onAskAiAboutPlace(telemetry.locationName, telemetry.aqi, telemetry.pollutionPct)
                }
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] border border-[#D4AF6A]/45 text-xs font-semibold cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#D4AF6A]" />
                <span>Ask Knowledge AI About {telemetry.locationName.split(',')[0]}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Health Advisories + Regional Soil Fertility & Farming Intelligence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Health Advisories */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] space-y-3">
          <p className="text-xs font-semibold text-[#D4AF6A]">Health &amp; Outdoor Guidance</p>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Health advisory group">
            {(
              [
                { id: 'generalPopulation', label: 'General' },
                { id: 'athletes', label: 'Athletes' },
                { id: 'children', label: 'Children' },
                { id: 'elderly', label: 'Elderly' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={healthTab === tab.id}
                onClick={() => setHealthTab(tab.id)}
                className={`px-3 py-1 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                  healthTab === tab.id
                    ? 'bg-[#064E3B] text-[#F5F0E5] border-[#D4AF6A]'
                    : 'bg-[var(--surface-canvas)] border-[var(--border-subtle)] hover:border-[#D4AF6A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <p className="text-xs sm:text-[13px] leading-relaxed opacity-90 pt-1">
            {telemetry.healthRecommendations[healthTab]}
          </p>
        </div>

        {/* Regional Soil Fertility & Land Suitability */}
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl theme-surface bg-[var(--surface-elevated)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4AF6A]">
              <Sprout className="w-4 h-4" />
              <span>Regional Soil Fertility &amp; Land Intelligence · {landProfile.regionLabel}</span>
            </div>
            <span className="font-mono-tabular text-[11px] px-2.5 py-0.5 rounded bg-[#064E3B] text-[#F5F0E5] border border-[#D4AF6A]/40">
              {landProfile.fertilityScore}% · {landProfile.farmingRating}
            </span>
          </div>

          <p className="text-xs font-semibold">{landProfile.knownForHeadline}</p>
          <p className="text-xs opacity-80 leading-relaxed">{landProfile.farmingInsight}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-[11px]">
            <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
              <p className="opacity-70 uppercase text-[10px]">Dominant Soil Type</p>
              <p className="font-medium mt-0.5">{landProfile.soilType}</p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
              <p className="opacity-70 uppercase text-[10px]">Primary Regional Crops</p>
              <p className="font-medium mt-0.5">{landProfile.primaryCrops.join(', ')}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
