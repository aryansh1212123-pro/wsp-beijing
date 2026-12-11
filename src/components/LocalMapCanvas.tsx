import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LocateFixed, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  LOCAL_CITIES,
  LOCAL_COUNTRY_POLYGONS_AND_PLACES,
  computePollutionPct,
} from '../data/localAtlasData.ts';

interface LocalMapCanvasProps {
  selectedCoords: { lat: number; lng: number };
  locationLabel: string;
  isLit: boolean;
  onSelectPoint: (lat: number, lng: number, label?: string) => void;
}

function getAqiPinColor(aqi: number): string {
  if (aqi <= 50) return '#34D399';
  if (aqi <= 100) return '#FBBF24';
  return '#F87171';
}

export function LocalMapCanvas({
  selectedCoords,
  locationLabel,
  isLit,
  onSelectPoint,
}: LocalMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState<number>(1.35);
  const [center, setCenter] = useState<{ lat: number; lng: number }>({
    lat: selectedCoords.lat,
    lng: selectedCoords.lng,
  });
  const [hoveredCityName, setHoveredCityName] = useState<string | null>(null);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startLat: number;
    startLng: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startLat: selectedCoords.lat,
    startLng: selectedCoords.lng,
  });

  useEffect(() => {
    setCenter({ lat: selectedCoords.lat, lng: selectedCoords.lng });
  }, [selectedCoords.lat, selectedCoords.lng]);

  const rings = useMemo(() => LOCAL_COUNTRY_POLYGONS_AND_PLACES.rings, []);

  const project = useCallback(
    (lat: number, lng: number, width: number, height: number) => {
      const scale = (width / 360) * zoom;
      const x = width / 2 + (lng - center.lng) * scale;
      const y = height / 2 - (lat - center.lat) * scale;
      return { x, y };
    },
    [center.lat, center.lng, zoom],
  );

  const unproject = useCallback(
    (x: number, y: number, width: number, height: number) => {
      const scale = (width / 360) * zoom;
      const lng = Math.max(-180, Math.min(180, center.lng + (x - width / 2) / scale));
      const lat = Math.max(-82, Math.min(82, center.lat - (y - height / 2) / scale));
      return {
        lat: Number(lat.toFixed(4)),
        lng: Number(lng.toFixed(4)),
      };
    },
    [center.lat, center.lng, zoom],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const width = Math.max(300, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Ocean backdrop
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (isLit) {
      oceanGrad.addColorStop(0, '#D4E9E2');
      oceanGrad.addColorStop(1, '#B8D8CE');
    } else {
      oceanGrad.addColorStop(0, '#071B18');
      oceanGrad.addColorStop(1, '#0B282A');
    }
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, width, height);

    // Latitude / Longitude graticule
    ctx.strokeStyle = isLit ? 'rgba(6, 78, 59, 0.12)' : 'rgba(212, 175, 106, 0.1)';
    ctx.lineWidth = 1;
    for (let lng = -180; lng <= 180; lng += 30) {
      const p1 = project(85, lng, width, height);
      const p2 = project(-85, lng, width, height);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const p1 = project(lat, -180, width, height);
      const p2 = project(lat, 180, width, height);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // World country polygons
    ctx.fillStyle = isLit ? '#EDE7D8' : '#123A32';
    ctx.strokeStyle = isLit ? 'rgba(6, 78, 59, 0.35)' : 'rgba(212, 175, 106, 0.28)';
    ctx.lineWidth = 0.85;

    for (const ring of rings) {
      if (ring.length < 3) continue;
      ctx.beginPath();
      let prevLng = ring[0][0];
      const start = project(ring[0][1], ring[0][0], width, height);
      ctx.moveTo(start.x, start.y);

      for (let i = 1; i < ring.length; i += 1) {
        const [lng, lat] = ring[i];
        // Avoid antimeridian wrap strokes across the canvas
        if (Math.abs(lng - prevLng) > 180) {
          const jump = project(lat, lng, width, height);
          ctx.moveTo(jump.x, jump.y);
        } else {
          const pt = project(lat, lng, width, height);
          ctx.lineTo(pt.x, pt.y);
        }
        prevLng = lng;
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Reference cities colored by AQI tier
    for (const city of LOCAL_CITIES) {
      const pt = project(city.lat, city.lng, width, height);
      if (pt.x < -20 || pt.x > width + 20 || pt.y < -20 || pt.y > height + 20) continue;

      const color = getAqiPinColor(city.baseAqi);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, zoom >= 2.2 ? 4.5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = isLit ? '#071B18' : '#071B18';
      ctx.stroke();

      if (zoom >= 2.1 || hoveredCityName === city.name) {
        ctx.font = '600 10px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.fillStyle = isLit ? '#071B18' : '#F5F0E5';
        ctx.fillText(city.name, pt.x + 6, pt.y + 3);
      }
    }

    // Selected active pin
    const activePt = project(selectedCoords.lat, selectedCoords.lng, width, height);
    ctx.beginPath();
    ctx.arc(activePt.x, activePt.y, 13, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(212, 175, 106, 0.25)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#D4AF6A';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(activePt.x, activePt.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#D4AF6A';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#064E3B';
    ctx.stroke();
  }, [hoveredCityName, isLit, project, rings, selectedCoords.lat, selectedCoords.lng, zoom]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => draw());
    ro.observe(container);
    return () => ro.disconnect();
  }, [draw]);

  const findCityAtPixel = (x: number, y: number, width: number, height: number) => {
    for (const city of LOCAL_CITIES) {
      const pt = project(city.lat, city.lng, width, height);
      if (Math.hypot(pt.x - x, pt.y - y) <= 10) {
        return city;
      }
    }
    return null;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-[380px] select-none overflow-hidden rounded-2xl border border-[var(--border-subtle)]"
    >
      <canvas
        ref={canvasRef}
        aria-label={`Offline interactive environmental atlas focused on ${locationLabel}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = {
            active: true,
            moved: false,
            startX: e.clientX,
            startY: e.clientY,
            startLat: center.lat,
            startLng: center.lng,
          };
        }}
        onPointerMove={(e) => {
          const canvas = canvasRef.current;
          const container = containerRef.current;
          if (!canvas || !container) return;
          const rect = canvas.getBoundingClientRect();

          if (!dragRef.current.active) {
            const hit = findCityAtPixel(
              e.clientX - rect.left,
              e.clientY - rect.top,
              container.clientWidth,
              container.clientHeight,
            );
            setHoveredCityName(hit ? hit.name : null);
            return;
          }

          const dx = e.clientX - dragRef.current.startX;
          const dy = e.clientY - dragRef.current.startY;
          if (Math.hypot(dx, dy) > 4) {
            dragRef.current.moved = true;
          }

          const scale = (container.clientWidth / 360) * zoom;
          setCenter({
            lat: Math.max(-75, Math.min(75, dragRef.current.startLat + dy / scale)),
            lng: Math.max(-180, Math.min(180, dragRef.current.startLng - dx / scale)),
          });
        }}
        onPointerUp={(e) => {
          const wasMoved = dragRef.current.moved;
          dragRef.current.active = false;
          if (wasMoved) return;

          const canvas = canvasRef.current;
          const container = containerRef.current;
          if (!canvas || !container) return;
          const rect = canvas.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          const width = container.clientWidth;
          const height = container.clientHeight;

          const hitCity = findCityAtPixel(x, y, width, height);
          if (hitCity) {
            onSelectPoint(hitCity.lat, hitCity.lng, `${hitCity.name}, ${hitCity.region}`);
            return;
          }

          const coords = unproject(x, y, width, height);
          onSelectPoint(coords.lat, coords.lng);
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
        className="w-full h-full block cursor-crosshair"
      />

      {/* Compact Top-Left Offline Atlas Indicator */}
      <div className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-xl bg-[#071B18]/88 border border-[#D4AF6A]/45 text-[#F5F0E5] text-[11px]">
        <span className="font-semibold text-[#D4AF6A]">Offline Vector Atlas</span>
        <span className="opacity-80"> · Click any city or coordinate</span>
      </div>

      {/* Compact Bottom-Right Map Controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(5.5, Number((z * 1.35).toFixed(2))))}
          aria-label="Zoom in atlas"
          className="p-2 rounded-lg bg-[#071B18]/90 border border-[#D4AF6A]/40 text-[#F5F0E5] hover:border-[#D4AF6A] cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.9, Number((z / 1.35).toFixed(2))))}
          aria-label="Zoom out atlas"
          className="p-2 rounded-lg bg-[#071B18]/90 border border-[#D4AF6A]/40 text-[#F5F0E5] hover:border-[#D4AF6A] cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setCenter({ lat: selectedCoords.lat, lng: selectedCoords.lng });
            setZoom(2.1);
          }}
          aria-label="Focus selected pin"
          title="Center on active location"
          className="p-2 rounded-lg bg-[#071B18]/90 border border-[#D4AF6A]/40 text-[#F5F0E5] hover:border-[#D4AF6A] cursor-pointer"
        >
          <LocateFixed className="w-3.5 h-3.5 text-[#D4AF6A]" />
        </button>
        <button
          type="button"
          onClick={() => {
            setCenter({ lat: 20, lng: 10 });
            setZoom(1.0);
          }}
          aria-label="Reset world atlas view"
          title="Reset world view"
          className="p-2 rounded-lg bg-[#071B18]/90 border border-[#D4AF6A]/40 text-[#F5F0E5] hover:border-[#D4AF6A] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom-Left Active Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1.5 rounded-lg bg-[#071B18]/88 border border-white/10 text-[#F5F0E5] text-[10px] flex items-center gap-3">
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#34D399]" />
          <span>Clean (≤50)</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#FBBF24]" />
          <span>Mod (51–100)</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-[#F87171]" />
          <span>High (&gt;100 · {computePollutionPct(120)}%+)</span>
        </span>
      </div>
    </div>
  );
}
