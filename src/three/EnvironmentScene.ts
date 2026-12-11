import * as THREE from 'three';

export interface EnvironmentBuildResult {
  group: THREE.Group;
  particles: THREE.Points;
  particleBasePositions: Float32Array;
  particlePhases: Float32Array;
  update: (elapsed: number, illumination: number) => void;
  setAnchorX: (x: number) => void;
  dispose: () => void;
}

export function createBrushedGoldTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#D4AF6A';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal brushed-metal micro-grooves
  for (let y = 0; y < 512; y += 1) {
    const shade = 195 + Math.floor(Math.sin(y * 0.7) * 14 + (Math.random() - 0.5) * 20);
    ctx.fillStyle = `rgba(${shade}, ${Math.floor(shade * 0.82)}, ${Math.floor(shade * 0.48)}, 0.14)`;
    ctx.fillRect(0, y, 512, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255, 244, 210, 1)');
  grad.addColorStop(0.32, 'rgba(212, 175, 106, 0.75)');
  grad.addColorStop(0.7, 'rgba(212, 175, 106, 0.18)');
  grad.addColorStop(1, 'rgba(212, 175, 106, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(4, 18, 15, 0.72)');
  grad.addColorStop(0.55, 'rgba(4, 18, 15, 0.30)');
  grad.addColorStop(1, 'rgba(4, 18, 15, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSanctuaryEnvironment(maxAnisotropy: number): EnvironmentBuildResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Wide Sanctuary Floor Plane (extends smoothly into horizon fog)
  const floorGeo = new THREE.CircleGeometry(28, 64);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: '#0D2823',
    roughness: 0.78,
    metalness: 0.08,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -2.35;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);
  disposables.push(floorGeo, floorMat);

  // 2. Composite Architectural Botanical Plinth (grounded flush at y = -2.35)
  const plinthGroup = new THREE.Group();
  plinthGroup.position.y = -2.35;

  // Soft Radial Contact Shadow under the Plinth
  const shadowTex = createContactShadowTexture();
  const shadowPlaneGeo = new THREE.PlaneGeometry(5.6, 5.6);
  shadowPlaneGeo.rotateX(-Math.PI / 2);
  const shadowPlaneMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.58,
  });
  const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
  shadowPlane.position.y = 0.02;
  plinthGroup.add(shadowPlane);
  disposables.push(shadowTex, shadowPlaneGeo, shadowPlaneMat);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#1A3B34',
    roughness: 0.72,
    metalness: 0.08,
  });
  const goldTrimMat = new THREE.MeshPhysicalMaterial({
    color: '#D4AF6A',
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.3,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    color: '#0A4B3A',
    roughness: 0.88,
    metalness: 0.02,
  });

  // Base travertine-emerald tier
  const tier1Geo = new THREE.CylinderGeometry(1.95, 2.15, 0.16, 48);
  const tier1 = new THREE.Mesh(tier1Geo, stoneMat);
  tier1.position.y = 0.08;
  tier1.receiveShadow = true;
  tier1.castShadow = true;
  plinthGroup.add(tier1);

  // Champagne-gold chamfered bezel ring
  const ringGeo = new THREE.TorusGeometry(1.92, 0.024, 16, 64);
  ringGeo.rotateX(Math.PI / 2);
  const ringMesh = new THREE.Mesh(ringGeo, goldTrimMat);
  ringMesh.position.y = 0.165;
  plinthGroup.add(ringMesh);

  // Inner botanical terrace
  const tier2Geo = new THREE.CylinderGeometry(1.48, 1.62, 0.12, 48);
  const tier2 = new THREE.Mesh(tier2Geo, mossMat);
  tier2.position.y = 0.21;
  tier2.receiveShadow = true;
  plinthGroup.add(tier2);

  // Center reflective water-dish mirror inlay
  const poolGeo = new THREE.CircleGeometry(0.98, 48);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: '#142C46',
    roughness: 0.08,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const poolMesh = new THREE.Mesh(poolGeo, poolMat);
  poolMesh.position.y = 0.275;
  poolMesh.receiveShadow = true;
  plinthGroup.add(poolMesh);

  group.add(plinthGroup);
  disposables.push(
    stoneMat,
    goldTrimMat,
    mossMat,
    tier1Geo,
    ringGeo,
    tier2Geo,
    poolGeo,
    poolMat,
  );

  // 4. Subtle Secondary Champagne-Gold Inner Trim Ring around the water-mirror basin
  const innerRingGeo = new THREE.TorusGeometry(0.99, 0.014, 14, 64);
  innerRingGeo.rotateX(Math.PI / 2);
  const innerRingMesh = new THREE.Mesh(innerRingGeo, goldTrimMat);
  innerRingMesh.position.y = 0.278;
  plinthGroup.add(innerRingMesh);
  disposables.push(innerRingGeo);

  // 5. Floating Champagne-Gold Dust / Pollen Particles
  const particleCount = 170;
  const particleGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const basePositions = new Float32Array(particleCount * 3);
  const phases = new Float32Array(particleCount);

  for (let i = 0; i < particleCount; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 0.65 + Math.random() * 4.4;
    const x = Math.cos(angle) * radius;
    const y = -2.0 + Math.random() * 4.6;
    const z = Math.sin(angle) * radius * 0.7 - 0.3;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    basePositions[i * 3] = x;
    basePositions[i * 3 + 1] = y;
    basePositions[i * 3 + 2] = z;

    phases[i] = Math.random() * Math.PI * 2;
  }

  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleTex = createSoftParticleTexture();
  particleTex.anisotropy = maxAnisotropy;

  const particleMat = new THREE.PointsMaterial({
    map: particleTex,
    color: '#F3D492',
    size: 0.095,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const particles = new THREE.Points(particleGeo, particleMat);
  particles.frustumCulled = false;
  group.add(particles);
  disposables.push(particleGeo, particleTex, particleMat);

  const darkFloor = new THREE.Color('#0B221E');
  const lightFloor = new THREE.Color('#DCEFE5');
  const darkStone = new THREE.Color('#14352F');
  const lightStone = new THREE.Color('#E8E1D3');
  const darkMoss = new THREE.Color('#094233');
  const lightMoss = new THREE.Color('#136A52');

  const update = (elapsed: number, illumination: number) => {
    // Transition plinth & floor surfaces smoothly between Midnight Forest and Pearl Ivory/Mint
    floorMat.color.copy(darkFloor).lerp(lightFloor, illumination);
    stoneMat.color.copy(darkStone).lerp(lightStone, illumination);
    mossMat.color.copy(darkMoss).lerp(lightMoss, illumination);
    shadowPlaneMat.opacity = THREE.MathUtils.lerp(0.62, 0.28, illumination);

    // Gentle vertical drift & golden shimmer
    const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < particleCount; i += 1) {
      const ph = phases[i];
      const bx = basePositions[i * 3];
      const by = basePositions[i * 3 + 1];
      const bz = basePositions[i * 3 + 2];

      posAttr.setXYZ(
        i,
        bx + Math.sin(elapsed * 0.45 + ph) * 0.14,
        by + Math.cos(elapsed * 0.35 + ph * 1.3) * 0.18,
        bz + Math.sin(elapsed * 0.3 + ph * 0.8) * 0.1,
      );
    }
    posAttr.needsUpdate = true;
    particleMat.opacity = THREE.MathUtils.lerp(0.85, 0.45, illumination);
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
  };

  const setAnchorX = (x: number) => {
    plinthGroup.position.x = x;
  };

  return {
    group,
    particles,
    particleBasePositions: basePositions,
    particlePhases: phases,
    update,
    setAnchorX,
    dispose,
  };
}
