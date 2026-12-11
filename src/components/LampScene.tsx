import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowDown, Sparkles } from 'lucide-react';
import { ecoAudio } from '../three/audioEngine.ts';
import { PullCordController } from '../three/PullCordController.ts';
import { LightingController } from '../three/LightingController.ts';
import {
  buildSanctuaryEnvironment,
  createBrushedGoldTexture,
} from '../three/EnvironmentScene.ts';

interface LampSceneProps {
  isLit: boolean;
  onToggleLight: () => void;
  onExploreClick: () => void;
  reducedMotion: boolean;
}

const _cordCurvePoints = [
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0, -0.35, 0),
  new THREE.Vector3(0, -0.75, 0),
  new THREE.Vector3(0, -1.15, 0),
];

function RightSideSvgLampFallback({
  isLit,
  onToggleLight,
  onDragProgress,
}: {
  isLit: boolean;
  onToggleLight: () => void;
  onDragProgress: (progress: number, dragging: boolean) => void;
}) {
  const [pullPx, setPullPx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragStartYRef = useRef(0);
  const triggeredRef = useRef(false);

  const THRESHOLD_PX = 82;
  const MAX_PX = 128;

  return (
    <div
      className={`absolute inset-0 transition-colors duration-700 ${
        isLit ? 'bg-[#D3E5DB]' : 'bg-[#071B18]'
      }`}
    >
      {/* Warm Radial Aura when Lit */}
      <div
        className="pointer-events-none absolute right-[8%] md:right-[14%] top-[18%] w-[360px] h-[360px] rounded-full transition-opacity duration-700"
        style={{
          opacity: isLit ? 0.9 : 0.14,
          background:
            'radial-gradient(circle, rgba(255,224,145,0.72) 0%, rgba(212,175,106,0.22) 45%, rgba(212,175,106,0) 75%)',
        }}
      />

      {/* Right-Hand Hanging Lamp */}
      <div className="absolute top-0 right-[6%] md:right-[15%] w-[240px] sm:w-[270px] h-[520px]">
        <svg viewBox="0 0 260 520" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="fallbackGold" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9C7327" />
              <stop offset="42%" stopColor="#E6C785" />
              <stop offset="75%" stopColor="#C79A43" />
              <stop offset="100%" stopColor="#855E1B" />
            </linearGradient>
            <linearGradient id="fallbackBulb" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isLit ? '#FFF8D6' : '#E2E8F0'} />
              <stop offset="100%" stopColor={isLit ? '#FFCC66' : '#94A3B8'} />
            </linearGradient>
          </defs>

          {/* Canopy + Suspension Cord */}
          <path d="M98 0 H162 L144 16 H116 Z" fill="url(#fallbackGold)" />
          <line x1="130" y1="16" x2="130" y2="128" stroke="#112923" strokeWidth="5" />

          {/* Lampshade */}
          <path d="M116 126 H144 L148 142 H112 Z" fill="url(#fallbackGold)" />
          <path
            d="M110 142 Q70 165 44 226 L216 226 Q190 165 150 142 Z"
            fill="url(#fallbackGold)"
            stroke="#7A5516"
            strokeWidth="1.5"
          />
          <rect x="86" y="160" width="88" height="7" rx="3.5" fill="#064E3B" />

          {/* Glowing Bulb */}
          <circle
            cx="130"
            cy="228"
            r="22"
            fill="url(#fallbackBulb)"
            opacity={isLit ? 0.98 : 0.48}
          />

          {/* Dynamic Pull Cord */}
          <line
            x1="158"
            y1="210"
            x2="158"
            y2={342 + pullPx}
            stroke="#B58631"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>

        {/* Interactive Acorn Handle (Pointer Events API Drag) */}
        <button
          type="button"
          aria-label="Pull-cord brass handle"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragStartYRef.current = e.clientY;
            triggeredRef.current = false;
            setDragging(true);
            onDragProgress(0, true);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            const dy = Math.max(0, Math.min(MAX_PX, e.clientY - dragStartYRef.current));
            setPullPx(dy);
            const prog = Math.min(1, dy / THRESHOLD_PX);
            onDragProgress(prog, true);
            if (dy >= THRESHOLD_PX && !triggeredRef.current) {
              triggeredRef.current = true;
              ecoAudio.unlock();
              ecoAudio.playPullSwitchClick(!isLit);
              onToggleLight();
            }
          }}
          onPointerUp={() => {
            setDragging(false);
            setPullPx(0);
            onDragProgress(0, false);
          }}
          onPointerCancel={() => {
            setDragging(false);
            setPullPx(0);
            onDragProgress(0, false);
          }}
          style={{
            top: `${334 + pullPx}px`,
            left: '158px',
            transform: 'translateX(-50%)',
            touchAction: 'none',
          }}
          className={`absolute w-10 h-14 flex items-center justify-center ${
            dragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <span className="w-6 h-8 rounded-full bg-gradient-to-b from-[#E6C785] via-[#C79A43] to-[#855E1B] border border-[#064E3B] shadow-md flex items-center justify-center">
            <span className="w-full h-1.5 bg-[#064E3B]" />
          </span>
        </button>
      </div>
    </div>
  );
}

export function LampScene({
  isLit,
  onToggleLight,
  onExploreClick,
  reducedMotion,
}: LampSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const isLitRef = useRef(isLit);
  const lightingCtrlRef = useRef<LightingController | null>(null);
  const onToggleRef = useRef(onToggleLight);
  const reducedMotionRef = useRef(reducedMotion);

  const [pullProgress, setPullProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    isLitRef.current = isLit;
    lightingCtrlRef.current?.setLit(isLit);
  }, [isLit]);

  useEffect(() => {
    onToggleRef.current = onToggleLight;
  }, [onToggleLight]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 480);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.15, width < 640 ? 6.6 : 5.4);
    camera.lookAt(0, -0.15, 0);

    // Pre-acquire WebGL context safely so blocked/disabled WebGL never logs Three.js constructor errors
    const canvas = document.createElement('canvas');
    const contextAttrs: WebGLContextAttributes = {
      alpha: false,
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
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererString,
    );

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: activeGl,
        antialias: !isSoftwareGl,
        powerPreference: 'default',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y'; // Allows vertical page scrolling while handle touchstart captures pull gestures
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const lightingController = new LightingController(scene, renderer, isSoftwareGl);
    lightingController.setLit(isLitRef.current, true);
    lightingCtrlRef.current = lightingController;

    const getLampOffsetX = (w: number) => (w >= 1024 ? 1.25 : w >= 768 ? 0.92 : 0.36);
    const initialLampX = getLampOffsetX(width);

    const envResult = buildSanctuaryEnvironment(maxAnisotropy);
    envResult.setAnchorX(initialLampX);
    scene.add(envResult.group);

    // =========================================================================
    // COMPOSITE 10-PART PROCEDURAL CHAMPAGNE-GOLD LAMP (THREE.Group)
    // =========================================================================
    const lampPivot = new THREE.Group();
    lampPivot.position.set(initialLampX, 3.25, 0); // Right-side ceiling anchor clear of left hero copy
    scene.add(lampPivot);

    const brushedGoldTex = createBrushedGoldTexture(maxAnisotropy);

    const goldMetalMat = new THREE.MeshPhysicalMaterial({
      color: '#C79A43',
      map: brushedGoldTex,
      metalness: 0.9,
      roughness: 0.24,
      anisotropy: 0.8,
      clearcoat: 0.35,
      clearcoatRoughness: 0.2,
    });

    const innerShadeMat = new THREE.MeshStandardMaterial({
      color: '#F3D999',
      metalness: 0.55,
      roughness: 0.32,
      emissive: new THREE.Color('#FFBA49'),
      emissiveIntensity: 0.0,
      side: THREE.BackSide,
    });

    const emeraldEnamelMat = new THREE.MeshPhysicalMaterial({
      color: '#064E3B',
      metalness: 0.15,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const braidedCableMat = new THREE.MeshStandardMaterial({
      color: '#112923',
      roughness: 0.88,
      metalness: 0.05,
    });

    const glassBulbMat = new THREE.MeshPhysicalMaterial({
      color: '#FFFDF7',
      metalness: 0.05,
      roughness: 0.08,
      transparent: true,
      opacity: 0.42,
      ior: 1.5,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    const filamentMat = new THREE.MeshStandardMaterial({
      color: '#FFE6A3',
      emissive: new THREE.Color('#FFB347'),
      emissiveIntensity: 0.1,
      roughness: 0.25,
      metalness: 0.6,
    });

    // 1. Ceiling Canopy Rose (LatheGeometry)
    const canopyPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.38, -0.04),
      new THREE.Vector2(0.24, -0.09),
      new THREE.Vector2(0.09, -0.14),
      new THREE.Vector2(0.07, -0.2),
      new THREE.Vector2(0.0, -0.2),
    ];
    const canopyGeo = new THREE.LatheGeometry(canopyPoints, 36);
    const canopyMesh = new THREE.Mesh(canopyGeo, goldMetalMat);
    lampPivot.add(canopyMesh);

    // 2. Main Braided Suspension Electrical Cord
    const mainCordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.18, 0),
      new THREE.Vector3(0, -0.95, 0),
      new THREE.Vector3(0, -1.78, 0),
    ]);
    const mainCordGeo = new THREE.TubeGeometry(mainCordCurve, 16, 0.022, 10, false);
    const mainCordMesh = new THREE.Mesh(mainCordGeo, braidedCableMat);
    mainCordMesh.castShadow = true;
    lampPivot.add(mainCordMesh);

    // Swinging Lamp Head Group (pivots softly around y = -1.78)
    const lampHead = new THREE.Group();
    lampHead.position.set(0, -1.78, 0);
    lampPivot.add(lampHead);

    // 3. Brass Strain-Relief Collar & Knurled Finial
    const collarPoints = [
      new THREE.Vector2(0.0, 0.04),
      new THREE.Vector2(0.065, 0.04),
      new THREE.Vector2(0.09, -0.04),
      new THREE.Vector2(0.11, -0.11),
      new THREE.Vector2(0.16, -0.16),
      new THREE.Vector2(0.0, -0.16),
    ];
    const collarGeo = new THREE.LatheGeometry(collarPoints, 32);
    const collarMesh = new THREE.Mesh(collarGeo, goldMetalMat);
    collarMesh.castShadow = true;
    lampHead.add(collarMesh);

    // 4. Sculpted Architectural Lampshade Outer Shell (LatheGeometry)
    const shadePoints = [
      new THREE.Vector2(0.15, -0.14),
      new THREE.Vector2(0.26, -0.17),
      new THREE.Vector2(0.46, -0.27),
      new THREE.Vector2(0.72, -0.46),
      new THREE.Vector2(0.92, -0.72),
      new THREE.Vector2(0.98, -0.88),
      new THREE.Vector2(1.01, -0.92),
      new THREE.Vector2(0.97, -0.95),
    ];
    const shadeGeo = new THREE.LatheGeometry(shadePoints, 56);
    shadeGeo.computeTangents();
    const shadeMesh = new THREE.Mesh(shadeGeo, goldMetalMat);
    shadeMesh.castShadow = true;
    shadeMesh.receiveShadow = true;
    lampHead.add(shadeMesh);

    // 5. Reflective Satin Inner Shade Liner
    const innerShadeGeo = new THREE.LatheGeometry(
      shadePoints.map((p) => new THREE.Vector2(Math.max(0.02, p.x - 0.018), p.y - 0.008)),
      48,
    );
    const innerShadeMesh = new THREE.Mesh(innerShadeGeo, innerShadeMat);
    lampHead.add(innerShadeMesh);

    // 6. Royal Emerald Enamel Waist Ring
    const waistRingGeo = new THREE.TorusGeometry(0.47, 0.024, 16, 48);
    waistRingGeo.rotateX(Math.PI / 2);
    const waistRingMesh = new THREE.Mesh(waistRingGeo, emeraldEnamelMat);
    waistRingMesh.position.y = -0.275;
    lampHead.add(waistRingMesh);

    // 7. Brass Socket Cup inside the shade
    const socketGeo = new THREE.CylinderGeometry(0.12, 0.135, 0.22, 24);
    const socketMesh = new THREE.Mesh(socketGeo, goldMetalMat);
    socketMesh.position.y = -0.34;
    lampHead.add(socketMesh);

    // 8. Optical Glass Bulb Envelope
    const bulbGeo = new THREE.SphereGeometry(0.21, 32, 24);
    bulbGeo.scale(0.94, 1.15, 0.94);
    const bulbMesh = new THREE.Mesh(bulbGeo, glassBulbMat);
    bulbMesh.position.y = -0.64;
    bulbMesh.renderOrder = 2;
    lampHead.add(bulbMesh);

    // 9. Glowing Helical Filament Core
    const filamentPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 36; i += 1) {
      const t = i / 36;
      const angle = t * Math.PI * 6;
      const r = 0.052 * Math.sin(t * Math.PI);
      filamentPts.push(
        new THREE.Vector3(Math.cos(angle) * r, -0.53 - t * 0.2, Math.sin(angle) * r),
      );
    }
    const filamentCurve = new THREE.CatmullRomCurve3(filamentPts);
    const filamentGeo = new THREE.TubeGeometry(filamentCurve, 42, 0.009, 8, false);
    const filamentMesh = new THREE.Mesh(filamentGeo, filamentMat);
    lampHead.add(filamentMesh);

    // Warm halo orb inside bulb (visible glow core)
    const glowCoreGeo = new THREE.SphereGeometry(0.085, 20, 16);
    const glowCoreMat = new THREE.MeshBasicMaterial({
      color: '#FFE59E',
      transparent: true,
      opacity: 0.15,
    });
    const glowCoreMesh = new THREE.Mesh(glowCoreGeo, glowCoreMat);
    glowCoreMesh.position.y = -0.63;
    lampHead.add(glowCoreMesh);

    // 10. Separate Pull-Cord + Weighted 3-Part Acorn Handle
    const cordOrigin = new THREE.Vector3(0.32, -0.78, 0.08);
    const baseCordLength = 1.18;

    const pullCordMat = new THREE.MeshStandardMaterial({
      color: '#B58631',
      roughness: 0.45,
      metalness: 0.65,
    });

    const cordCurve = new THREE.CatmullRomCurve3(_cordCurvePoints);
    let pullCordGeo = new THREE.TubeGeometry(cordCurve, 18, 0.013, 8, false);
    const pullCordMesh = new THREE.Mesh(pullCordGeo, pullCordMat);
    pullCordMesh.castShadow = true;
    lampHead.add(pullCordMesh);

    // Grommet where pull-cord exits socket assembly
    const grommetGeo = new THREE.TorusGeometry(0.026, 0.01, 10, 20);
    grommetGeo.rotateX(Math.PI / 2);
    const grommetMesh = new THREE.Mesh(grommetGeo, goldMetalMat);
    grommetMesh.position.copy(cordOrigin);
    lampHead.add(grommetMesh);

    // Composite 3-part Brass & Emerald Acorn Handle Group
    const handleGroup = new THREE.Group();
    lampHead.add(handleGroup);

    const handleAcornPoints = [
      new THREE.Vector2(0.0, 0.14),
      new THREE.Vector2(0.032, 0.14),
      new THREE.Vector2(0.042, 0.09),
      new THREE.Vector2(0.082, 0.02),
      new THREE.Vector2(0.075, -0.05),
      new THREE.Vector2(0.038, -0.11),
      new THREE.Vector2(0.0, -0.14),
    ];
    const handleBodyGeo = new THREE.LatheGeometry(handleAcornPoints, 32);
    const handleBodyMesh = new THREE.Mesh(handleBodyGeo, goldMetalMat);
    handleBodyMesh.castShadow = true;
    handleGroup.add(handleBodyMesh);

    const handleBandGeo = new THREE.TorusGeometry(0.079, 0.014, 12, 32);
    handleBandGeo.rotateX(Math.PI / 2);
    const handleBandMesh = new THREE.Mesh(handleBandGeo, emeraldEnamelMat);
    handleBandMesh.position.y = 0.01;
    handleGroup.add(handleBandMesh);

    const handleGlowRingGeo = new THREE.TorusGeometry(0.115, 0.008, 10, 32);
    handleGlowRingGeo.rotateX(Math.PI / 2);
    const handleGlowRingMat = new THREE.MeshBasicMaterial({
      color: '#D4AF6A',
      transparent: true,
      opacity: 0.45,
    });
    const handleGlowRing = new THREE.Mesh(handleGlowRingGeo, handleGlowRingMat);
    handleGlowRing.position.y = -0.02;
    handleGroup.add(handleGlowRing);

    // Dedicated Invisible Hit-Proxy Cylinder on Layer 1 for crisp mouse & touchscreen grabbing
    const hitProxyGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.56, 12);
    const hitProxyMat = new THREE.MeshBasicMaterial({
      visible: false,
    });
    const hitProxyMesh = new THREE.Mesh(hitProxyGeo, hitProxyMat);
    hitProxyMesh.layers.set(1);
    handleGroup.add(hitProxyMesh);

    // Single-pass rendering (prevents multi-framebuffer GPU context loss & bloom white-out in Light Mode)
    // PullCordController Setup
    const pullController = new PullCordController(
      renderer.domElement,
      camera,
      hitProxyMesh,
      {
        onThresholdCrossed: () => {
          const nextLit = !isLitRef.current;
          ecoAudio.unlock();
          ecoAudio.playPullSwitchClick(nextLit);
          onToggleRef.current();
        },
        onDragProgress: (progress, dragging) => {
          setPullProgress(progress);
          setIsDragging(dragging);
        },
        onHoverChange: (hovered) => {
          setIsHovered(hovered);
        },
      },
    );

    const updateCordGeometry = (pullDist: number, swayX: number, elapsed: number) => {
      const totalLen = baseCordLength + pullDist;
      const idleSway = reducedMotionRef.current ? 0 : Math.sin(elapsed * 1.15) * 0.012;
      const tipX = cordOrigin.x + swayX + idleSway;
      const tipY = cordOrigin.y - totalLen;
      const tipZ = cordOrigin.z;

      _cordCurvePoints[0].set(cordOrigin.x, cordOrigin.y, cordOrigin.z);
      _cordCurvePoints[1].set(
        cordOrigin.x + (swayX + idleSway) * 0.2,
        cordOrigin.y - totalLen * 0.33,
        cordOrigin.z + 0.01,
      );
      _cordCurvePoints[2].set(
        cordOrigin.x + (swayX + idleSway) * 0.62,
        cordOrigin.y - totalLen * 0.67,
        cordOrigin.z + 0.005,
      );
      _cordCurvePoints[3].set(tipX, tipY, tipZ);

      const newCurve = new THREE.CatmullRomCurve3(_cordCurvePoints);
      const nextGeo = new THREE.TubeGeometry(newCurve, 14, 0.012, 8, false);
      pullCordMesh.geometry.dispose();
      pullCordMesh.geometry = nextGeo;

      handleGroup.position.set(tipX, tipY - 0.1, tipZ);
      handleGroup.rotation.z = swayX * 0.45;
    };

    updateCordGeometry(0, 0, 0);

    // Resize Observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 480);
      const nextLampX = getLampOffsetX(w);
      lampPivot.position.x = nextLampX;
      envResult.setAnchorX(nextLampX);
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 6.6 : 5.4;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    // Animation Loop (paused when scrolled offscreen so Earth & Map keep full GPU headroom)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let inView = true;

    const scheduleNext = (cb: () => void) => {
      if (disposed || !inView) return;
      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed || !inView) return;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      } else {
        frameId = requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (disposed || !inView) return;
      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      pullController.update(delta);

      // Gentle architectural pendulum swing on lamp head from pull torque & ambient air
      const ambientSwing = reducedMotionRef.current ? 0 : Math.sin(elapsed * 0.7) * 0.014;
      lampHead.rotation.z = THREE.MathUtils.damp(
        lampHead.rotation.z,
        pullController.swayX * 0.18 + ambientSwing,
        10,
        delta,
      );
      lampHead.position.y = -1.78 - pullController.pullDistance * 0.035;

      updateCordGeometry(pullController.pullDistance, pullController.swayX, elapsed);

      const shadeOffsetX = lampPivot.position.x + Math.sin(lampHead.rotation.z) * 0.5;
      lightingController.update(delta, shadeOffsetX, 0);

      const lit = lightingController.illumination;
      filamentMat.emissiveIntensity = THREE.MathUtils.lerp(0.15, 4.2, lit);
      innerShadeMat.emissiveIntensity = THREE.MathUtils.lerp(0.0, 0.72, lit);
      glowCoreMat.opacity = THREE.MathUtils.lerp(0.08, 0.78, lit);

      // Subtle breathing halo around pull-cord handle when unlit so user spots it immediately
      const ringPulse = reducedMotionRef.current
        ? 0.5
        : 0.42 + Math.sin(elapsed * 2.4) * 0.22;
      handleGlowRingMat.opacity = isLitRef.current ? 0.25 : ringPulse;
      const ringScale = 1 + pullController.pullDistance * 0.25;
      handleGlowRing.scale.setScalar(ringScale);

      envResult.update(elapsed, lit);
      renderer.render(scene, camera);

      scheduleNext(tick);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const visibilityObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              if (visible && !inView && !disposed) {
                inView = true;
                clock.getDelta();
                tick();
              } else if (!visible) {
                inView = false;
                cancelAnimationFrame(frameId);
                clearTimeout(frameId);
              }
            },
            { rootMargin: '150px 0px' },
          )
        : null;
    visibilityObserver?.observe(container);

    tick();

    return () => {
      disposed = true;
      inView = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      visibilityObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);

      pullController.dispose();
      envResult.dispose();
      brushedGoldTex.dispose();
      goldMetalMat.dispose();
      innerShadeMat.dispose();
      emeraldEnamelMat.dispose();
      braidedCableMat.dispose();
      glassBulbMat.dispose();
      filamentMat.dispose();
      glowCoreMat.dispose();
      pullCordMat.dispose();
      handleGlowRingMat.dispose();
      hitProxyMat.dispose();

      lampPivot.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleAssistiveSwitch = () => {
    ecoAudio.unlock();
    ecoAudio.playPullSwitchClick(!isLit);
    onToggleLight();
  };

  return (
    <section
      id="home"
      aria-label="ECO LUMEN 3D Pull-Cord Lamp Hero"
      className="relative w-full h-[100svh] min-h-[640px] overflow-hidden select-none"
    >
      {/* Dedicated WebGL Mount Container (isolated from React HUD overlays) */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Graceful Interactive Right-Side Lamp Fallback when WebGL is disabled */}
      {webglUnavailable && (
        <RightSideSvgLampFallback
          isLit={isLit}
          onToggleLight={onToggleLight}
          onDragProgress={(progress, dragging) => {
            setPullProgress(progress);
            setIsDragging(dragging);
          }}
        />
      )}

      {/* Left Editorial Column (100% clear of the right-hand 3D lamp & pull-cord) */}
      <div className="pointer-events-none absolute top-24 md:top-32 left-6 md:left-12 z-10 max-w-md space-y-4">
        <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#D4AF6A]">
          {isLit ? 'Sanctuary Illuminated' : 'Midnight Sanctuary'}
        </p>
        <h1
          className={`font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.08] tracking-tight transition-colors duration-700 ${
            isLit ? 'text-[#071B18]' : 'text-[#F5F0E5]'
          }`}
        >
          One small pull illuminates a living planet.
        </h1>
        <p
          className={`text-xs sm:text-sm leading-relaxed max-w-sm transition-colors duration-700 ${
            isLit ? 'text-[#26423D]' : 'text-[#B9D4CA]'
          }`}
        >
          {isLit
            ? 'Warm light now fills the sanctuary. Choose any of the six specialized AI assistants below to begin your conversation.'
            : 'Grab the brass acorn handle on the right and pull smoothly downward until the switch clicks.'}
        </p>
      </div>

      {/* Bottom-Left Interactive Prompt & Assistive Controls (No backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute bottom-6 left-6 md:left-12 right-6 z-10 flex flex-col items-start gap-3">
        {/* Pull Tension Bar (visible while dragging) */}
        {isDragging && (
          <div
            className={`px-4 py-2 rounded-xl border text-xs font-medium flex items-center gap-3 ${
              isLit
                ? 'bg-[#FAF7F0]/95 border-[#064E3B]/20 text-[#071B18]'
                : 'bg-[#071B18]/92 border-[#D4AF6A]/40 text-[#F5F0E5]'
            }`}
          >
            <span>Cord Tension</span>
            <div className="w-28 h-1.5 rounded-full bg-[#D4AF6A]/25 overflow-hidden">
              <div
                className="h-full bg-[#D4AF6A] transition-[width] duration-75"
                style={{ width: `${Math.round(pullProgress * 100)}%` }}
              />
            </div>
            <span className="font-mono-tabular text-[#D4AF6A]">
              {pullProgress >= 1 ? 'CLICK' : `${Math.round(pullProgress * 100)}%`}
            </span>
          </div>
        )}

        {/* Exact Required Instruction */}
        <div
          className={`px-5 py-2.5 rounded-full border text-left transition-colors duration-700 ${
            isLit
              ? 'bg-[#FAF7F0]/95 border-[#064E3B]/20 text-[#064E3B]'
              : 'bg-[#071B18]/90 border-[#D4AF6A]/45 text-[#D4AF6A]'
          }`}
        >
          <p className="text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase">
            {isHovered && !isDragging
              ? 'GRAB HANDLE & PULL DOWN'
              : isLit
                ? 'LAMP ILLUMINATED · PULL CORD TO TOGGLE'
                : 'HOLD THE HANDLE AND PULL DOWN TO SWITCH ON'}
          </p>
        </div>

        {/* Action Row: Accessible Alternative Switch + Explore CTA when lit */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleAssistiveSwitch}
            aria-pressed={isLit}
            aria-label="Assistive keyboard switch to toggle the lamp without dragging"
            className={`px-4 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D4AF6A] ${
              isLit
                ? 'bg-[#FAF7F0]/95 border-[#064E3B]/25 text-[#071B18] hover:bg-[#DCEFE5]'
                : 'bg-[#0C2622]/95 border-[#D4AF6A]/30 text-[#DCEFE5] hover:border-[#D4AF6A]'
            }`}
          >
            {isLit ? 'Assistive Switch: Turn Off' : 'Assistive Switch (No-Drag)'}
          </button>

          {isLit && (
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold bg-[#064E3B] text-[#F5F0E5] hover:bg-[#08634B] transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF6A]" />
              <span>Enter Illuminated World</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
