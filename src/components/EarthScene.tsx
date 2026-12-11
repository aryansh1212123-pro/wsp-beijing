import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { feature } from 'topojson-client';
import countriesAtlas from 'world-atlas/countries-50m.json';
import {
  Compass,
  Globe,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Thermometer,
  Wind,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EARTH_HOTSPOTS } from '../data/ecoData.ts';
import { buildAllLocalCountryPollution } from '../data/localAtlasData.ts';
import type {
  AppVersionMode,
  CountryPollutionRecord,
  EarthHotspot,
  PlaceSearchResult,
} from '../types/eco.ts';

interface EarthSceneProps {
  isLit: boolean;
  reducedMotion: boolean;
  appVersion: AppVersionMode;
  selectedPlace?: PlaceSearchResult | null;
  onSelectCountryOnMap?: (place: PlaceSearchResult) => void;
  onAskAi?: (topic: string) => void;
}

interface CountryGeoFeature {
  id: string;
  name: string;
  rings: number[][][];
}

const GLOBE_RADIUS = 2.05;

const COUNTRY_GEO_FEATURES: CountryGeoFeature[] = (() => {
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
  const out: CountryGeoFeature[] = [];
  for (const feat of geo.features) {
    if (!feat.geometry) continue;
    const rings: number[][][] = [];
    if (feat.geometry.type === 'Polygon') {
      const coords = feat.geometry.coordinates as number[][][];
      if (coords[0]) rings.push(coords[0]);
    } else {
      const polys = feat.geometry.coordinates as number[][][][];
      for (const poly of polys) {
        if (poly[0]) rings.push(poly[0]);
      }
    }
    const name = feat.properties?.name || String(feat.id || 'Region');
    const id = String(feat.id ?? name);
    out.push({ id, name, rings });
  }
  return out;
})();

function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const theta = ((90 - lat) * Math.PI) / 180;
  const phi = ((lng + 180) * Math.PI) / 180;
  const x = -radius * Math.cos(phi) * Math.sin(theta);
  const y = radius * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

function vector3ToLatLng(point: THREE.Vector3): { lat: number; lng: number } {
  const r = point.length() || 1;
  const lat = 90 - (Math.acos(THREE.MathUtils.clamp(point.y / r, -1, 1)) * 180) / Math.PI;
  let phi = Math.atan2(point.z, -point.x);
  if (phi < 0) phi += Math.PI * 2;
  const lng = (phi * 180) / Math.PI - 180;
  return { lat, lng };
}

function getTierColors(aqi: number, isLit: boolean) {
  if (aqi <= 50) {
    return {
      fill: isLit ? '#16A34A' : '#22C55E',
      badge: 'Clean Air',
      textClass: isLit ? 'text-emerald-700' : 'text-emerald-300',
      pillClass: isLit
        ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
        : 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40',
    };
  }
  if (aqi <= 100) {
    return {
      fill: isLit ? '#CA8A04' : '#EAB308',
      badge: 'Moderate Load',
      textClass: isLit ? 'text-amber-700' : 'text-amber-300',
      pillClass: isLit
        ? 'bg-amber-100 text-amber-800 border-amber-200'
        : 'bg-amber-950/70 text-amber-300 border-amber-500/40',
    };
  }
  return {
    fill: isLit ? '#DC2626' : '#EF4444',
    badge: 'High Pollution',
    textClass: isLit ? 'text-rose-700' : 'text-rose-300',
    pillClass: isLit
      ? 'bg-rose-100 text-rose-800 border-rose-200'
      : 'bg-rose-950/70 text-rose-300 border-rose-500/40',
  };
}

function paintGlobeTextureCanvas(
  canvas: HTMLCanvasElement,
  countries: CountryPollutionRecord[],
  selectedCountryId: string | null,
  isLit: boolean,
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Ocean backdrop gradient
  const oceanGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isLit) {
    oceanGrad.addColorStop(0, '#0C324A');
    oceanGrad.addColorStop(0.5, '#0F415E');
    oceanGrad.addColorStop(1, '#092B3F');
  } else {
    oceanGrad.addColorStop(0, '#04121B');
    oceanGrad.addColorStop(0.5, '#071D2B');
    oceanGrad.addColorStop(1, '#030E16');
  }
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle lat/lng graticule
  ctx.strokeStyle = isLit ? 'rgba(212, 175, 106, 0.14)' : 'rgba(212, 175, 106, 0.12)';
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let lng = -150; lng <= 180; lng += 30) {
    const x = ((lng + 180) / 360) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const byId = new Map<string, CountryPollutionRecord>();
  const byName = new Map<string, CountryPollutionRecord>();
  for (const c of countries) {
    byId.set(c.id, c);
    byName.set(c.name.toLowerCase(), c);
  }

  const traceRing = (ring: number[][], offsetLngDeg: number) => {
    if (ring.length < 3) return;
    let prevLng = ring[0][0];
    let unwrappedLng = prevLng;
    ctx.moveTo(((unwrappedLng + offsetLngDeg + 180) / 360) * w, ((90 - ring[0][1]) / 180) * h);
    for (let i = 1; i < ring.length; i += 1) {
      let lng = ring[i][0];
      const lat = ring[i][1];
      while (lng - prevLng > 180) lng -= 360;
      while (lng - prevLng < -180) lng += 360;
      prevLng = ring[i][0];
      unwrappedLng = lng;
      const x = ((unwrappedLng + offsetLngDeg + 180) / 360) * w;
      const y = ((90 - lat) / 180) * h;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  for (const feat of COUNTRY_GEO_FEATURES) {
    const rec = byId.get(feat.id) || byName.get(feat.name.toLowerCase());
    const isSelected = selectedCountryId != null && rec?.id === selectedCountryId;
    const fillHex = rec ? getTierColors(rec.aqi, isLit).fill : isLit ? '#265347' : '#173A32';

    ctx.fillStyle = fillHex;
    ctx.strokeStyle = isSelected ? '#FFF4CC' : isLit ? 'rgba(6, 78, 59, 0.55)' : 'rgba(6, 20, 17, 0.72)';
    ctx.lineWidth = isSelected ? 2.6 : 0.9;

    for (const ring of feat.rings) {
      if (ring.length < 3) continue;
      ctx.beginPath();
      traceRing(ring, 0);
      ctx.fill();
      ctx.stroke();

      // Wrap-around edge if ring crosses -180/+180
      let minLng = Infinity;
      let maxLng = -Infinity;
      let prev = ring[0][0];
      for (const pt of ring) {
        let lng = pt[0];
        while (lng - prev > 180) lng -= 360;
        while (lng - prev < -180) lng += 360;
        prev = pt[0];
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
      }
      if (maxLng > 180) {
        ctx.beginPath();
        traceRing(ring, -360);
        ctx.fill();
        ctx.stroke();
      } else if (minLng < -180) {
        ctx.beginPath();
        traceRing(ring, 360);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
}

export function EarthScene({
  isLit,
  reducedMotion,
  appVersion,
  selectedPlace,
  onSelectCountryOnMap,
  onAskAi,
}: EarthSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [countries, setCountries] = useState<CountryPollutionRecord[]>(() =>
    buildAllLocalCountryPollution(),
  );
  const [isLiveDataset, setIsLiveDataset] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string>(new Date().toISOString());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(() => {
    const initial = buildAllLocalCountryPollution();
    const india = initial.find((c) => c.name.toLowerCase().includes('india'));
    return india?.id ?? initial[0]?.id ?? null;
  });
  const [selectedHotspot, setSelectedHotspot] = useState<EarthHotspot | null>(null);
  const [autoSpin, setAutoSpin] = useState(!reducedMotion);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const isLitRef = useRef(isLit);
  const autoSpinRef = useRef(autoSpin);
  const countriesRef = useRef(countries);
  const selectedCountryIdRef = useRef(selectedCountryId);
  const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const globeTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const cameraFlyTargetRef = useRef<THREE.Vector3 | null>(null);
  const cameraZoomDeltaRef = useRef<number>(0);
  const resetViewRef = useRef<boolean>(false);
  const selectedPinMeshRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    isLitRef.current = isLit;
    if (textureCanvasRef.current && globeTextureRef.current) {
      paintGlobeTextureCanvas(
        textureCanvasRef.current,
        countriesRef.current,
        selectedCountryIdRef.current,
        isLit,
      );
      globeTextureRef.current.needsUpdate = true;
    }
  }, [isLit]);

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    countriesRef.current = countries;
    if (textureCanvasRef.current && globeTextureRef.current) {
      paintGlobeTextureCanvas(
        textureCanvasRef.current,
        countries,
        selectedCountryIdRef.current,
        isLitRef.current,
      );
      globeTextureRef.current.needsUpdate = true;
    }
  }, [countries]);

  useEffect(() => {
    selectedCountryIdRef.current = selectedCountryId;
    if (textureCanvasRef.current && globeTextureRef.current) {
      paintGlobeTextureCanvas(
        textureCanvasRef.current,
        countriesRef.current,
        selectedCountryId,
        isLitRef.current,
      );
      globeTextureRef.current.needsUpdate = true;
    }
  }, [selectedCountryId]);

  // Fetch global country AQI index when Online
  useEffect(() => {
    const onlineAllowed =
      appVersion === 'online' && (typeof navigator === 'undefined' || navigator.onLine);
    if (!onlineAllowed) {
      setCountries(buildAllLocalCountryPollution());
      setIsLiveDataset(false);
      return;
    }

    let cancelled = false;
    fetch('/api/global-pollution')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { countries?: CountryPollutionRecord[]; isLive?: boolean; updatedAt?: string } | null) => {
        if (cancelled || !data?.countries?.length) return;
        setCountries(data.countries);
        setIsLiveDataset(Boolean(data.isLive));
        if (data.updatedAt) setUpdatedAt(data.updatedAt);
      })
      .catch(() => {
        if (!cancelled) setIsLiveDataset(false);
      });

    return () => {
      cancelled = true;
    };
  }, [appVersion]);

  const activeCountry = useMemo(
    () => countries.find((c) => c.id === selectedCountryId) ?? countries[0] ?? null,
    [countries, selectedCountryId],
  );

  // Sync camera & selected country if Knowledge AI or AQI Map selects a place
  useEffect(() => {
    if (!selectedPlace) return;
    const lowerCountry = selectedPlace.country.toLowerCase();
    const match =
      countries.find((c) => c.name.toLowerCase() === lowerCountry) ||
      countries.find((c) => c.name.toLowerCase().includes(lowerCountry) || lowerCountry.includes(c.name.toLowerCase()));
    if (match) {
      setSelectedCountryId(match.id);
      setSelectedHotspot(null);
    }
    const targetDir = latLngToVector3(selectedPlace.lat, selectedPlace.lng, 1).normalize();
    cameraFlyTargetRef.current = targetDir;
    setAutoSpin(false);
  }, [selectedPlace, countries]);

  // Move 3D selected pin when activeCountry or selectedHotspot changes
  useEffect(() => {
    const pin = selectedPinMeshRef.current;
    if (!pin) return;
    const lat = selectedHotspot ? selectedHotspot.lat : activeCountry?.lat;
    const lng = selectedHotspot ? selectedHotspot.lng : activeCountry?.lng;
    if (typeof lat === 'number' && typeof lng === 'number') {
      pin.visible = true;
      pin.position.copy(latLngToVector3(lat, lng, GLOBE_RADIUS + 0.055));
    } else {
      pin.visible = false;
    }
  }, [activeCountry, selectedHotspot]);

  const focusCoordinates = useCallback((lat: number, lng: number) => {
    cameraFlyTargetRef.current = latLngToVector3(lat, lng, 1).normalize();
    setAutoSpin(false);
  }, []);

  const handleSelectCountry = useCallback(
    (country: CountryPollutionRecord) => {
      setSelectedCountryId(country.id);
      setSelectedHotspot(null);
      focusCoordinates(country.lat, country.lng);
    },
    [focusCoordinates],
  );

  const handleSelectHotspot = useCallback(
    (hotspot: EarthHotspot) => {
      setSelectedHotspot(hotspot);
      focusCoordinates(hotspot.lat, hotspot.lng);
    },
    [focusCoordinates],
  );

  // Initialize Three.js Globe
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 380);

    const canvas = document.createElement('canvas');
    const contextAttrs: WebGLContextAttributes = {
      alpha: true,
      antialias: true,
      depth: true,
      stencil: false,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    };
    const activeGl =
      (canvas.getContext('webgl2', contextAttrs) as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl', contextAttrs) as WebGLRenderingContext | null);

    if (!activeGl || activeGl.isContextLost()) {
      setWebglUnavailable(true);
      return;
    }

    const debugInfo = activeGl.getExtension('WEBGL_debug_renderer_info');
    const rendererString = String(
      activeGl.getParameter(debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : activeGl.RENDERER),
    );
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: activeGl,
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    // Start facing India / Eurasia (~lat 22, lng 75)
    const startVec = latLngToVector3(22, 76, 5.85);
    camera.position.copy(startVec);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.4;
    controls.rotateSpeed = 0.7;
    controls.zoomSpeed = 0.85;

    // Stop auto-spin on user drag
    const handleControlStart = () => {
      cameraFlyTargetRef.current = null;
      setAutoSpin(false);
    };
    controls.addEventListener('start', handleControlStart);

    // Lighting
    const ambientLight = new THREE.AmbientLight('#F8FAFC', 1.45);
    scene.add(ambientLight);
    const keyLight = new THREE.DirectionalLight('#FFF5DF', 1.75);
    keyLight.position.set(6, 4, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#5EEAD4', 0.65);
    rimLight.position.set(-5, -3, -5);
    scene.add(rimLight);

    // Equirectangular Country Pollution Texture
    const texCanvas = document.createElement('canvas');
    texCanvas.width = 2048;
    texCanvas.height = 1024;
    textureCanvasRef.current = texCanvas;
    paintGlobeTextureCanvas(
      texCanvas,
      countriesRef.current,
      selectedCountryIdRef.current,
      isLitRef.current,
    );
    const globeTex = new THREE.CanvasTexture(texCanvas);
    globeTex.colorSpace = THREE.SRGBColorSpace;
    globeTex.anisotropy = isSoftwareGl ? 1 : 4;
    globeTextureRef.current = globeTex;

    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const globeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, isSoftwareGl ? 40 : 64, isSoftwareGl ? 24 : 40);
    const globeMat = new THREE.MeshStandardMaterial({
      map: globeTex,
      roughness: 0.68,
      metalness: 0.08,
    });
    const globeMesh = new THREE.Mesh(globeGeo, globeMat);
    earthGroup.add(globeMesh);

    // Subtle Atmosphere Halo
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.045, 36, 24);
    const atmoMat = new THREE.MeshBasicMaterial({
      color: '#34D399',
      transparent: true,
      opacity: 0.08,
      side: THREE.BackSide,
      depthWrite: false,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    earthGroup.add(atmoMesh);

    // Selected Active Country/Hotspot Beacon Pin
    const activePinGeo = new THREE.SphereGeometry(0.065, 16, 16);
    const activePinMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });
    const activePinMesh = new THREE.Mesh(activePinGeo, activePinMat);
    activePinMesh.visible = false;
    earthGroup.add(activePinMesh);
    selectedPinMeshRef.current = activePinMesh;

    // Hotspot Markers
    const hotspotGeo = new THREE.SphereGeometry(0.048, 12, 12);
    const hotspotMeshes: THREE.Mesh[] = [];
    const hotspotMats: THREE.MeshBasicMaterial[] = [];
    for (const hs of EARTH_HOTSPOTS) {
      const mat = new THREE.MeshBasicMaterial({ color: hs.accentColor });
      const mesh = new THREE.Mesh(hotspotGeo, mat);
      mesh.position.copy(latLngToVector3(hs.lat, hs.lng, GLOBE_RADIUS + 0.032));
      mesh.userData = { hotspot: hs };
      earthGroup.add(mesh);
      hotspotMeshes.push(mesh);
      hotspotMats.push(mat);
    }

    // Starfield dust (lightweight Points)
    const starPositions = new Float32Array(260 * 3);
    for (let i = 0; i < 260; i += 1) {
      const r = 12 + (i % 7) * 1.6;
      const theta = Math.acos(1 - (2 * (i + 0.5)) / 260);
      const phi = Math.PI * (1 + Math.sqrt(5)) * i;
      starPositions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      starPositions[i * 3 + 1] = r * Math.cos(theta);
      starPositions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
    }
    const starsGeo = new THREE.BufferGeometry();
    starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starsMat = new THREE.PointsMaterial({
      color: '#D4AF6A',
      size: 0.065,
      transparent: true,
      opacity: 0.45,
    });
    const starsPoints = new THREE.Points(starsGeo, starsMat);
    scene.add(starsPoints);

    // Raycaster Click Handler
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 6) return; // Was a drag, not a click

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hsHits = raycaster.intersectObjects(hotspotMeshes, false);
      if (hsHits.length > 0) {
        const hs = hsHits[0].object.userData.hotspot as EarthHotspot | undefined;
        if (hs) {
          setSelectedHotspot(hs);
          cameraFlyTargetRef.current = latLngToVector3(hs.lat, hs.lng, 1).normalize();
          setAutoSpin(false);
          return;
        }
      }

      const globeHits = raycaster.intersectObject(globeMesh, false);
      if (globeHits.length > 0) {
        const localPoint = globeMesh.worldToLocal(globeHits[0].point.clone());
        const { lat, lng } = vector3ToLatLng(localPoint);
        const list = countriesRef.current;
        if (list.length > 0) {
          let best = list[0];
          let bestDist = Infinity;
          for (const item of list) {
            let dLng = Math.abs(item.lng - lng);
            if (dLng > 180) dLng = 360 - dLng;
            const d = Math.hypot(item.lat - lat, dLng);
            if (d < bestDist) {
              bestDist = d;
              best = item;
            }
          }
          setSelectedCountryId(best.id);
          setSelectedHotspot(null);
          cameraFlyTargetRef.current = latLngToVector3(best.lat, best.lng, 1).normalize();
          setAutoSpin(false);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 380);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    // IntersectionObserver so off-screen GPU usage is paused
    let disposed = false;
    let inView = true;
    let frameId = 0;

    const scheduleNext = (cb: () => void) => {
      if (disposed || !inView) return;
      if (isSoftwareGl) {
        frameId = window.setTimeout(cb, 85);
      } else {
        frameId = requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (disposed || !inView) return;

      // Handle manual reset
      if (resetViewRef.current) {
        resetViewRef.current = false;
        cameraFlyTargetRef.current = null;
        camera.position.copy(latLngToVector3(22, 76, 5.85));
        controls.update();
      }

      // Handle zoom buttons
      if (cameraZoomDeltaRef.current !== 0) {
        const dist = camera.position.length();
        const nextDist = THREE.MathUtils.clamp(dist + cameraZoomDeltaRef.current, 3.2, 8.4);
        camera.position.setLength(nextDist);
        cameraZoomDeltaRef.current = 0;
      }

      // Smoothly rotate camera towards selected country/hotspot
      if (cameraFlyTargetRef.current) {
        const currentDist = camera.position.length();
        const currentDir = camera.position.clone().normalize();
        currentDir.lerp(cameraFlyTargetRef.current, 0.08).normalize();
        camera.position.copy(currentDir.multiplyScalar(currentDist));
        if (currentDir.distanceTo(cameraFlyTargetRef.current) < 0.01) {
          cameraFlyTargetRef.current = null;
        }
      } else if (autoSpinRef.current && !reducedMotion) {
        // Gentle orbital rotation around Y axis
        const angle = 0.0022;
        const x = camera.position.x;
        const z = camera.position.z;
        camera.position.x = x * Math.cos(angle) - z * Math.sin(angle);
        camera.position.z = x * Math.sin(angle) + z * Math.cos(angle);
      }

      controls.update();
      renderer.render(scene, camera);
      scheduleNext(tick);
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries[0]?.isIntersecting ?? true;
              if (visible && !inView) {
                inView = true;
                scheduleNext(tick);
              } else if (!visible) {
                inView = false;
              }
            },
            { threshold: 0.05 },
          )
        : null;
    io?.observe(container);

    scheduleNext(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      io?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', handleControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      globeGeo.dispose();
      globeMat.dispose();
      globeTex.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      activePinGeo.dispose();
      activePinMat.dispose();
      hotspotGeo.dispose();
      for (const m of hotspotMats) m.dispose();
      starsGeo.dispose();
      starsMat.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...countries].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return sorted.slice(0, 16);
    return sorted.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 16);
  }, [countries, searchQuery]);

  const summaryCounts = useMemo(() => {
    let good = 0;
    let moderate = 0;
    let high = 0;
    for (const c of countries) {
      if (c.aqi <= 50) good += 1;
      else if (c.aqi <= 100) moderate += 1;
      else high += 1;
    }
    return { good, moderate, high };
  }, [countries]);

  const inspectCountryPlace = (c: CountryPollutionRecord): PlaceSearchResult => ({
    id: `earth-${c.id}`,
    name: c.name,
    region: 'Global Country',
    country: c.name,
    lat: c.lat,
    lng: c.lng,
  });

  const activeTier = activeCountry ? getTierColors(activeCountry.aqi, isLit) : null;

  return (
    <section
      id="earth"
      className={`relative py-20 px-4 sm:px-6 transition-colors duration-700 ${
        isLit ? 'bg-[#DCECE3]' : 'bg-[#071B18]'
      }`}
    >
      <div className="max-w-7xl mx-auto">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p
              className={`text-xs uppercase tracking-[0.22em] font-semibold mb-2 ${
                isLit ? 'text-[#064E3B]' : 'text-[#D4AF6A]'
              }`}
            >
              Knowledge Mode · Interactive Planetary Atlas
            </p>
            <h2
              className={`font-serif text-3xl sm:text-4xl font-semibold tracking-tight ${
                isLit ? 'text-[#0D211B]' : 'text-[#F6F9F7]'
              }`}
            >
              3D Country Pollution Earth Globe
            </h2>
            <p
              className={`mt-2 max-w-2xl text-sm sm:text-base ${
                isLit ? 'text-[#2D473F]' : 'text-[#B5CDC4]'
              }`}
            >
              Rotate the interactive 3D globe or click any country and environmental hotspot to inspect
              country-wide AQI tiers, particulate loads, and cross-link directly to Knowledge Map or AI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                isLit
                  ? 'bg-white/80 border-[#064E3B]/15 text-[#064E3B]'
                  : 'bg-[#0C2B25] border-[#D4AF6A]/25 text-[#E5C98E]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              {isLiveDataset ? 'Live + OpenAQ Country Index' : 'Offline Country Pollution Atlas'} ·{' '}
              {countries.length} Countries
            </span>
          </div>
        </div>

        {/* Main Split Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left/Center 3D Canvas Column (never apply backdrop-blur over WebGL) */}
          <div className="lg:col-span-7 space-y-4">
            <div
              className={`relative rounded-2xl overflow-hidden border ${
                isLit
                  ? 'border-[#064E3B]/20 bg-[#072638]'
                  : 'border-[#D4AF6A]/20 bg-[#031018]'
              }`}
            >
              {webglUnavailable ? (
                <div className="p-8 min-h-[420px] flex flex-col items-center justify-center text-center text-[#F6F9F7]">
                  <Globe className="w-12 h-12 text-[#D4AF6A] mb-3" />
                  <h3 className="font-serif text-xl font-semibold mb-2">
                    Interactive 3D WebGL Preview Unavailable
                  </h3>
                  <p className="text-sm text-[#B5CDC4] max-w-md mb-4">
                    Select any country or environmental hotspot from the list on the right to inspect AQI
                    data or jump straight into the 2D Knowledge Map.
                  </p>
                  {activeCountry && onSelectCountryOnMap && (
                    <button
                      type="button"
                      onClick={() => onSelectCountryOnMap(inspectCountryPlace(activeCountry))}
                      className="px-4 py-2 rounded-xl bg-[#D4AF6A] text-[#071B18] font-semibold text-sm"
                    >
                      Open {activeCountry.name} on Knowledge Map
                    </button>
                  )}
                </div>
              ) : (
                <div
                  ref={mountRef}
                  className="w-full h-[420px] sm:h-[490px] cursor-grab active:cursor-grabbing"
                  aria-label="Interactive 3D Earth country pollution globe"
                />
              )}

              {/* Bottom Control Bar below/alongside canvas corner (opaque, no backdrop-blur) */}
              <div
                className={`px-4 py-3 border-t flex flex-wrap items-center justify-between gap-3 ${
                  isLit
                    ? 'bg-[#082231] border-white/10 text-[#F6F9F7]'
                    : 'bg-[#051620] border-[#D4AF6A]/15 text-[#F6F9F7]'
                }`}
              >
                {/* Color Legend */}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
                    Clean ≤50 ({summaryCounts.good})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EAB308]" />
                    Moderate 51–100 ({summaryCounts.moderate})
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]" />
                    High &gt;100 ({summaryCounts.high})
                  </span>
                </div>

                {/* Globe Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      cameraZoomDeltaRef.current = -0.65;
                    }}
                    title="Zoom in"
                    aria-label="Zoom in"
                    className="p-2 rounded-lg bg-[#0F3346] hover:bg-[#16445C] text-[#F6F9F7] transition-colors"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      cameraZoomDeltaRef.current = 0.65;
                    }}
                    title="Zoom out"
                    aria-label="Zoom out"
                    className="p-2 rounded-lg bg-[#0F3346] hover:bg-[#16445C] text-[#F6F9F7] transition-colors"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoSpin((s) => !s)}
                    title={autoSpin ? 'Pause spin' : 'Auto-spin globe'}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0F3346] hover:bg-[#16445C] text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    {autoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {autoSpin ? 'Spin On' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetViewRef.current = true;
                      setSelectedHotspot(null);
                      setAutoSpin(!reducedMotion);
                    }}
                    title="Reset globe camera"
                    aria-label="Reset globe camera"
                    className="p-2 rounded-lg bg-[#0F3346] hover:bg-[#16445C] text-[#D4AF6A] transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Hotspot Quick Chips */}
            <div
              className={`rounded-2xl p-4 border ${
                isLit
                  ? 'bg-white/90 border-[#064E3B]/15'
                  : 'bg-[#0B241F] border-[#D4AF6A]/18'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span
                  className={`text-xs uppercase tracking-[0.16em] font-semibold flex items-center gap-1.5 ${
                    isLit ? 'text-[#064E3B]' : 'text-[#D4AF6A]'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  Global Planetary Zones
                </span>
                <span className={`text-[11px] ${isLit ? 'text-[#3C5B50]' : 'text-[#8BB0A3]'}`}>
                  Click to focus globe
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {EARTH_HOTSPOTS.map((hs) => {
                  const isActive = selectedHotspot?.id === hs.id;
                  return (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => handleSelectHotspot(hs)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                        isActive
                          ? isLit
                            ? 'bg-[#064E3B] text-white border-[#064E3B]'
                            : 'bg-[#D4AF6A] text-[#071B18] border-[#D4AF6A]'
                          : isLit
                            ? 'bg-[#F0F7F3] text-[#17392E] border-[#064E3B]/15 hover:bg-[#E1EFE7]'
                            : 'bg-[#103029] text-[#D4E6DF] border-[#D4AF6A]/20 hover:bg-[#163F36]'
                      }`}
                    >
                      {hs.title}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Inspector & Country Directory Column */}
          <div className="lg:col-span-5 space-y-4">
            {/* Active Country OR Hotspot Card */}
            {selectedHotspot ? (
              <div
                className={`rounded-2xl p-5 border ${
                  isLit
                    ? 'bg-white/95 border-[#064E3B]/15 text-[#0D211B]'
                    : 'bg-[#0B241F] border-[#D4AF6A]/22 text-[#F6F9F7]'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <span
                      className="inline-block text-[11px] uppercase tracking-[0.16em] font-semibold px-2.5 py-0.5 rounded-lg mb-2"
                      style={{
                        backgroundColor: `${selectedHotspot.accentColor}22`,
                        color: isLit ? '#064E3B' : selectedHotspot.accentColor,
                      }}
                    >
                      {selectedHotspot.category}
                    </span>
                    <h3 className="font-serif text-2xl font-semibold">{selectedHotspot.title}</h3>
                    <p className={`text-xs mt-0.5 ${isLit ? 'text-[#3C5B50]' : 'text-[#8BB0A3]'}`}>
                      {selectedHotspot.region} · {selectedHotspot.lat.toFixed(1)}°,{' '}
                      {selectedHotspot.lng.toFixed(1)}°
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedHotspot(null)}
                    className={`text-xs px-2.5 py-1 rounded-lg border ${
                      isLit
                        ? 'border-[#064E3B]/20 text-[#064E3B]'
                        : 'border-[#D4AF6A]/25 text-[#D4AF6A]'
                    }`}
                  >
                    Country View
                  </button>
                </div>

                <p className={`text-sm leading-relaxed mb-3 ${isLit ? 'text-[#244038]' : 'text-[#C6DDD4]'}`}>
                  {selectedHotspot.issueSummary}
                </p>

                <div
                  className={`rounded-xl p-3 mb-4 text-xs leading-relaxed ${
                    isLit ? 'bg-[#F1F8F4] text-[#17392E]' : 'bg-[#081C18] text-[#B9D3C9]'
                  }`}
                >
                  <strong className="block mb-1">Solutions & Stewardship:</strong>
                  <ul className="list-disc pl-4 space-y-1">
                    {selectedHotspot.solutions.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2">
                  {onSelectCountryOnMap && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectCountryOnMap({
                          id: selectedHotspot.id,
                          name: selectedHotspot.title,
                          region: selectedHotspot.region,
                          country: selectedHotspot.region,
                          lat: selectedHotspot.lat,
                          lng: selectedHotspot.lng,
                        })
                      }
                      className={`flex-1 min-w-[140px] px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                        isLit
                          ? 'bg-[#064E3B] text-white hover:bg-[#053E2F]'
                          : 'bg-[#D4AF6A] text-[#071B18] hover:bg-[#E2C282]'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Inspect on AQI Map
                    </button>
                  )}
                  {onAskAi && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Explain ${selectedHotspot.title} (${selectedHotspot.category}) and how citizens can help mitigate it.`,
                        )
                      }
                      className={`flex-1 min-w-[140px] px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border ${
                        isLit
                          ? 'border-[#064E3B]/25 text-[#064E3B] hover:bg-[#ECF6F0]'
                          : 'border-[#D4AF6A]/35 text-[#E5C98E] hover:bg-[#123830]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Ask Knowledge AI
                    </button>
                  )}
                </div>
              </div>
            ) : activeCountry && activeTier ? (
              <div
                className={`rounded-2xl p-5 border ${
                  isLit
                    ? 'bg-white/95 border-[#064E3B]/15 text-[#0D211B]'
                    : 'bg-[#0B241F] border-[#D4AF6A]/22 text-[#F6F9F7]'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <p
                      className={`text-[11px] uppercase tracking-[0.16em] font-semibold ${
                        isLit ? 'text-[#3C5B50]' : 'text-[#8BB0A3]'
                      }`}
                    >
                      Selected Country Inspector
                    </p>
                    <h3 className="font-serif text-2xl font-semibold mt-0.5">{activeCountry.name}</h3>
                    <p className={`text-xs ${isLit ? 'text-[#4B6B60]' : 'text-[#9BBDB0]'}`}>
                      {activeCountry.lat.toFixed(2)}°, {activeCountry.lng.toFixed(2)}°
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-xl text-xs font-semibold border ${activeTier.pillClass}`}
                  >
                    {activeTier.badge}
                  </span>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                  <div
                    className={`rounded-xl p-3 border ${
                      isLit ? 'bg-[#F4FAF6] border-[#064E3B]/10' : 'bg-[#081D19] border-white/10'
                    }`}
                  >
                    <p className="text-[11px] opacity-75">US AQI</p>
                    <p className={`text-xl font-bold ${activeTier.textClass}`}>{activeCountry.aqi}</p>
                  </div>
                  <div
                    className={`rounded-xl p-3 border ${
                      isLit ? 'bg-[#F4FAF6] border-[#064E3B]/10' : 'bg-[#081D19] border-white/10'
                    }`}
                  >
                    <p className="text-[11px] opacity-75">Pollution %</p>
                    <p className="text-xl font-bold">{activeCountry.pollutionPct}%</p>
                  </div>
                  <div
                    className={`rounded-xl p-3 border ${
                      isLit ? 'bg-[#F4FAF6] border-[#064E3B]/10' : 'bg-[#081D19] border-white/10'
                    }`}
                  >
                    <p className="text-[11px] opacity-75 flex items-center gap-1">
                      <Wind className="w-3 h-3" /> PM2.5
                    </p>
                    <p className="text-lg font-bold">
                      {activeCountry.pm25} <span className="text-[10px] font-normal">µg/m³</span>
                    </p>
                  </div>
                  <div
                    className={`rounded-xl p-3 border ${
                      isLit ? 'bg-[#F4FAF6] border-[#064E3B]/10' : 'bg-[#081D19] border-white/10'
                    }`}
                  >
                    <p className="text-[11px] opacity-75 flex items-center gap-1">
                      <Thermometer className="w-3 h-3" /> Temp
                    </p>
                    <p className="text-lg font-bold">
                      {activeCountry.temperatureC !== null ? `${activeCountry.temperatureC}°C` : '—'}
                    </p>
                  </div>
                </div>

                {/* CTAs */}
                <div className="flex flex-wrap gap-2">
                  {onSelectCountryOnMap && (
                    <button
                      type="button"
                      onClick={() => onSelectCountryOnMap(inspectCountryPlace(activeCountry))}
                      className={`flex-1 min-w-[140px] px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        isLit
                          ? 'bg-[#064E3B] text-white hover:bg-[#053E2F]'
                          : 'bg-[#D4AF6A] text-[#071B18] hover:bg-[#E2C282]'
                      }`}
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Inspect on AQI Map
                    </button>
                  )}
                  {onAskAi && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Give me an environmental briefing on ${activeCountry.name} (AQI ${activeCountry.aqi}, PM2.5 ${activeCountry.pm25} µg/m³) including air, climate, and sustainability actions.`,
                        )
                      }
                      className={`flex-1 min-w-[140px] px-3.5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition-colors ${
                        isLit
                          ? 'border-[#064E3B]/25 text-[#064E3B] hover:bg-[#ECF6F0]'
                          : 'border-[#D4AF6A]/35 text-[#E5C98E] hover:bg-[#123830]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Ask Knowledge AI
                    </button>
                  )}
                </div>
              </div>
            ) : null}

            {/* Country Search & Quick Picker */}
            <div
              className={`rounded-2xl p-4 border ${
                isLit
                  ? 'bg-white/90 border-[#064E3B]/15 text-[#0D211B]'
                  : 'bg-[#0B241F] border-[#D4AF6A]/18 text-[#F6F9F7]'
              }`}
            >
              <div className="relative mb-3">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search country on globe (e.g., India, Japan, Brazil)..."
                  className={`w-full pl-9 pr-3 py-2 rounded-xl text-sm border outline-none ${
                    isLit
                      ? 'bg-[#F4FAF6] border-[#064E3B]/20 text-[#0D211B] placeholder:text-[#58786C]'
                      : 'bg-[#081D19] border-[#D4AF6A]/25 text-[#F6F9F7] placeholder:text-[#7DA094]'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                {filteredCountries.map((c) => {
                  const selected = c.id === activeCountry?.id && !selectedHotspot;
                  const dotColor =
                    c.aqi <= 50 ? 'bg-emerald-500' : c.aqi <= 100 ? 'bg-amber-500' : 'bg-rose-500';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handleSelectCountry(c)}
                      className={`text-left px-2.5 py-2 rounded-xl text-xs border flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? isLit
                            ? 'bg-[#064E3B] text-white border-[#064E3B]'
                            : 'bg-[#D4AF6A] text-[#071B18] border-[#D4AF6A] font-semibold'
                          : isLit
                            ? 'bg-[#F7FBF8] hover:bg-[#E7F3EC] border-[#064E3B]/10 text-[#17392E]'
                            : 'bg-[#0D2B25] hover:bg-[#143D35] border-white/10 text-[#D7EAE3]'
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="shrink-0 font-semibold opacity-80">{c.aqi}</span>
                    </button>
                  );
                })}
                {filteredCountries.length === 0 && (
                  <p className="col-span-2 text-xs opacity-70 py-3 text-center">
                    No matching countries in atlas.
                  </p>
                )}
              </div>

              <p className={`mt-2.5 text-[11px] opacity-70`}>
                Updated {new Date(updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
