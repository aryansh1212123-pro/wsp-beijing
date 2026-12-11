import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DARK_BG = new THREE.Color('#071B18');
const LIGHT_BG = new THREE.Color('#D3E5DB');
const DARK_SKY = new THREE.Color('#18483E');
const LIGHT_SKY = new THREE.Color('#DCEFE5');
const DARK_GROUND = new THREE.Color('#04100E');
const LIGHT_GROUND = new THREE.Color('#8CAE9F');

const _scratchBg = new THREE.Color();
const _scratchSky = new THREE.Color();
const _scratchGround = new THREE.Color();

export class LightingController {
  public illumination = 0; // 0 = Midnight Forest, 1 = Illuminated Sanctuary
  private targetLit = 0;

  private scene: THREE.Scene;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private bulbPointLight: THREE.PointLight;
  private shadeSpotLight: THREE.SpotLight;
  private fog: THREE.FogExp2;

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer, isSoftwareGl: boolean) {
    this.scene = scene;

    // Studio environment map for hardware GPUs (skipped on software WebGL to avoid float FBO context loss)
    if (!isSoftwareGl) {
      try {
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        scene.environment = pmremGenerator.fromScene(roomEnv, 0.04).texture;
        roomEnv.dispose();
        pmremGenerator.dispose();
      } catch {
        // Continue safely with analytical hemisphere, directional, point, and spot lighting
      }
    }

    scene.background = DARK_BG.clone();
    this.fog = new THREE.FogExp2(DARK_BG.getHex(), 0.036);
    scene.fog = this.fog;

    // Cool sky / deep earth HemisphereLight fill
    this.hemiLight = new THREE.HemisphereLight(DARK_SKY, DARK_GROUND, 0.65);
    this.hemiLight.position.set(0, 8, 0);
    scene.add(this.hemiLight);

    // Warm architectural key light
    this.keyLight = new THREE.DirectionalLight('#F9E4B7', 0.92);
    this.keyLight.position.set(4.5, 6.5, 5.0);
    this.keyLight.castShadow = !isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 18;
    const d = 4.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    scene.add(this.keyLight);

    // Emerald-tinted rim backlight to sculpt the gold lampshade silhouette
    this.rimLight = new THREE.DirectionalLight('#6EE7B7', 0.6);
    this.rimLight.position.set(-4.0, 3.0, -4.5);
    scene.add(this.rimLight);

    // Bulb PointLight inside the glass bulb
    this.bulbPointLight = new THREE.PointLight('#FFCE73', 0.18, 12, 1.7);
    this.bulbPointLight.position.set(0, 0.72, 0);
    scene.add(this.bulbPointLight);

    // Downward warm cone SpotLight from the lamp shade onto the botanical sanctuary plinth
    this.shadeSpotLight = new THREE.SpotLight('#FFE1A1', 0.15, 13, Math.PI / 3.4, 0.65, 1.5);
    this.shadeSpotLight.position.set(0, 0.92, 0);
    this.shadeSpotLight.target.position.set(0, -2.5, 0);
    this.shadeSpotLight.castShadow = !isSoftwareGl;
    this.shadeSpotLight.shadow.mapSize.set(1024, 1024);
    this.shadeSpotLight.shadow.bias = -0.0004;
    scene.add(this.shadeSpotLight);
    scene.add(this.shadeSpotLight.target);
  }

  public setLit(isLit: boolean, immediate = false): void {
    this.targetLit = isLit ? 1 : 0;
    if (immediate) {
      this.illumination = this.targetLit;
      this.applyState();
    }
  }

  public update(delta: number, shadePivotX = 0, shadePivotZ = 0): void {
    const dt = Math.min(delta, 0.05);
    this.illumination = THREE.MathUtils.damp(this.illumination, this.targetLit, 4.2, dt);

    // Keep bulb light and spotlight target aligned with lamp's horizontal placement
    this.bulbPointLight.position.set(shadePivotX, 0.72, shadePivotZ);
    this.shadeSpotLight.position.set(shadePivotX, 0.92, shadePivotZ);
    this.shadeSpotLight.target.position.set(shadePivotX, -2.5, shadePivotZ);
    this.shadeSpotLight.target.updateMatrixWorld();

    this.applyState();
  }

  private applyState(): void {
    const t = this.illumination;

    _scratchBg.copy(DARK_BG).lerp(LIGHT_BG, t);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_scratchBg);
    }
    this.fog.color.copy(_scratchBg);
    this.fog.density = THREE.MathUtils.lerp(0.036, 0.01, t);

    // Keep metallic reflections balanced in Light Mode so brass never blows out to background ivory
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = THREE.MathUtils.lerp(1.0, 0.62, t);
    }

    _scratchSky.copy(DARK_SKY).lerp(LIGHT_SKY, t);
    _scratchGround.copy(DARK_GROUND).lerp(LIGHT_GROUND, t);
    this.hemiLight.color.copy(_scratchSky);
    this.hemiLight.groundColor.copy(_scratchGround);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.65, 1.05, t);

    this.keyLight.intensity = THREE.MathUtils.lerp(0.92, 1.18, t);
    this.rimLight.intensity = THREE.MathUtils.lerp(0.6, 0.48, t);

    // Warm golden filament illumination without blowing out metallic shade contrast
    this.bulbPointLight.intensity = THREE.MathUtils.lerp(0.18, 5.2, t);
    this.shadeSpotLight.intensity = THREE.MathUtils.lerp(0.15, 7.2, t);
  }
}
