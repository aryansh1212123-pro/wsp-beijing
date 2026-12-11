import * as THREE from 'three';

export interface PullCordCallbacks {
  onThresholdCrossed: () => void;
  onDragProgress: (progress: number, isDragging: boolean) => void;
  onHoverChange: (hovered: boolean) => void;
}

export class PullCordController {
  public static readonly PULL_THRESHOLD = 0.78;
  public static readonly MAX_PULL = 1.24;

  private canvas: HTMLCanvasElement;
  private camera: THREE.PerspectiveCamera;
  private hitTarget: THREE.Object3D;
  private callbacks: PullCordCallbacks;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  private activePointerId: number | null = null;
  private isDragging = false;
  private isHovered = false;
  private hasTriggeredThisPull = false;
  private touchActiveOnHandle = false;

  private startClientX = 0;
  private startClientY = 0;
  private worldPerPixel = 0.0065;

  // Physics state (second-order spring kinematics)
  public pullDistance = 0;
  private pullVelocity = 0;
  private targetPullDistance = 0;

  public swayX = 0;
  private swayVelocity = 0;
  private targetSwayX = 0;

  private lastHoverRaycastTime = 0;

  // Bind listeners cleanly for removal on dispose
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handlePointerCancelBound: (e: PointerEvent) => void;
  private handleLostPointerCaptureBound: (e: PointerEvent) => void;
  private handleTouchStartBound: (e: TouchEvent) => void;
  private handleTouchMoveBound: (e: TouchEvent) => void;
  private handleTouchEndBound: () => void;

  constructor(
    canvas: HTMLCanvasElement,
    camera: THREE.PerspectiveCamera,
    hitTarget: THREE.Object3D,
    callbacks: PullCordCallbacks,
  ) {
    this.canvas = canvas;
    this.camera = camera;
    this.hitTarget = hitTarget;
    this.callbacks = callbacks;

    // Restrict raycaster exclusively to layer 1 (the pull-cord handle hit proxy)
    this.raycaster.layers.set(1);

    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handlePointerCancelBound = this.onPointerCancel.bind(this);
    this.handleLostPointerCaptureBound = this.onPointerCancel.bind(this);
    this.handleTouchStartBound = this.onTouchStart.bind(this);
    this.handleTouchMoveBound = this.onTouchMove.bind(this);
    this.handleTouchEndBound = this.onTouchEnd.bind(this);

    canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    canvas.addEventListener('pointermove', this.handlePointerMoveBound);
    canvas.addEventListener('pointerup', this.handlePointerUpBound);
    canvas.addEventListener('pointercancel', this.handlePointerCancelBound);
    canvas.addEventListener('lostpointercapture', this.handleLostPointerCaptureBound);
    canvas.addEventListener('touchstart', this.handleTouchStartBound, { passive: false });
    canvas.addEventListener('touchmove', this.handleTouchMoveBound, { passive: false });
    canvas.addEventListener('touchend', this.handleTouchEndBound);
    canvas.addEventListener('touchcancel', this.handleTouchEndBound);
  }

  private updateNdcFromCoords(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private isCoordsOverHandle(clientX: number, clientY: number): boolean {
    this.updateNdcFromCoords(clientX, clientY);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.hitTarget, true);
    return hits.length > 0;
  }

  private isPointerOverHandle(e: PointerEvent): boolean {
    return this.isCoordsOverHandle(e.clientX, e.clientY);
  }

  private onTouchStart(e: TouchEvent): void {
    if (e.touches.length !== 1) return;
    const touch = e.touches[0];
    if (this.isCoordsOverHandle(touch.clientX, touch.clientY)) {
      this.touchActiveOnHandle = true;
      e.preventDefault();
    } else {
      this.touchActiveOnHandle = false;
    }
  }

  private onTouchMove(e: TouchEvent): void {
    if (this.touchActiveOnHandle || this.isDragging) {
      e.preventDefault();
    }
  }

  private onTouchEnd(): void {
    this.touchActiveOnHandle = false;
  }

  private computeWorldPerPixel(): number {
    const rect = this.canvas.getBoundingClientRect();
    const height = Math.max(rect.height, 320);
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const dist = this.camera.position.z;
    const visibleHeight = 2 * Math.tan(vFovRad / 2) * dist;
    return visibleHeight / height;
  }

  private onPointerDown(e: PointerEvent): void {
    // Only primary mouse button or touch/pen
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    // Strictly require hitting the pull-cord handle (never bulb, shade, or background)
    if (!this.isPointerOverHandle(e)) {
      return;
    }

    e.preventDefault();
    this.activePointerId = e.pointerId;
    this.isDragging = true;
    this.hasTriggeredThisPull = false;
    this.startClientX = e.clientX;
    this.startClientY = e.clientY;
    this.worldPerPixel = this.computeWorldPerPixel();
    this.canvas.style.cursor = 'grabbing';

    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported in synthetic tests
    }

    this.callbacks.onHoverChange(true);
    this.callbacks.onDragProgress(0, true);
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.isDragging && e.pointerId === this.activePointerId) {
      e.preventDefault();
      const deltaY = Math.max(0, e.clientY - this.startClientY);
      const deltaX = e.clientX - this.startClientX;

      const rawWorldPull = deltaY * this.worldPerPixel * 1.35;
      // Progressive physical cord tension curve
      const dampedPull = rawWorldPull / (1 + rawWorldPull * 0.22);
      this.targetPullDistance = THREE.MathUtils.clamp(
        dampedPull,
        0,
        PullCordController.MAX_PULL,
      );

      this.targetSwayX = THREE.MathUtils.clamp(
        deltaX * this.worldPerPixel * 0.45,
        -0.38,
        0.38,
      );

      const progress = THREE.MathUtils.clamp(
        this.targetPullDistance / PullCordController.PULL_THRESHOLD,
        0,
        1,
      );
      this.callbacks.onDragProgress(progress, true);

      if (
        !this.hasTriggeredThisPull &&
        this.targetPullDistance >= PullCordController.PULL_THRESHOLD
      ) {
        this.hasTriggeredThisPull = true;
        this.callbacks.onThresholdCrossed();
      }
      return;
    }

    // Hover raycast throttled at ~60fps to avoid unnecessary pointermove overhead
    const now = performance.now();
    if (now - this.lastHoverRaycastTime < 16) return;
    this.lastHoverRaycastTime = now;

    const hovered = this.isPointerOverHandle(e);
    if (hovered !== this.isHovered) {
      this.isHovered = hovered;
      this.canvas.style.cursor = hovered ? 'grab' : 'default';
      this.callbacks.onHoverChange(hovered);
    }
  }

  private releaseDrag(pointerId?: number): void {
    if (!this.isDragging) return;
    if (pointerId !== undefined && pointerId !== this.activePointerId) return;

    if (this.activePointerId !== null) {
      try {
        if (this.canvas.hasPointerCapture(this.activePointerId)) {
          this.canvas.releasePointerCapture(this.activePointerId);
        }
      } catch {
        // Ignore
      }
    }

    this.activePointerId = null;
    this.isDragging = false;
    this.touchActiveOnHandle = false;
    this.targetPullDistance = 0;
    this.targetSwayX = 0;
    this.lastHoverRaycastTime = 0;
    this.canvas.style.cursor = this.isHovered ? 'grab' : 'default';
    this.callbacks.onDragProgress(0, false);
  }

  private onPointerUp(e: PointerEvent): void {
    this.releaseDrag(e.pointerId);
  }

  private onPointerCancel(e: PointerEvent): void {
    this.releaseDrag(e.pointerId);
  }

  public update(delta: number): void {
    const dt = Math.min(delta, 0.05);

    if (this.isDragging) {
      // Responsive taut cord follow while held
      this.pullDistance = THREE.MathUtils.damp(
        this.pullDistance,
        this.targetPullDistance,
        28,
        dt,
      );
      this.swayX = THREE.MathUtils.damp(this.swayX, this.targetSwayX, 18, dt);
      this.pullVelocity = 0;
      this.swayVelocity = 0;
    } else {
      // Second-order damped harmonic spring return when released
      const stiffness = 240;
      const damping = 15;
      const force = -stiffness * (this.pullDistance - 0) - damping * this.pullVelocity;
      this.pullVelocity += force * dt;
      this.pullDistance += this.pullVelocity * dt;
      if (this.pullDistance < 0) {
        this.pullDistance = 0;
        this.pullVelocity = -this.pullVelocity * 0.25;
      }

      const swayStiffness = 95;
      const swayDamping = 6.5;
      const swayForce = -swayStiffness * this.swayX - swayDamping * this.swayVelocity;
      this.swayVelocity += swayForce * dt;
      this.swayX += this.swayVelocity * dt;
    }
  }

  public dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    this.canvas.removeEventListener('pointermove', this.handlePointerMoveBound);
    this.canvas.removeEventListener('pointerup', this.handlePointerUpBound);
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancelBound);
    this.canvas.removeEventListener('lostpointercapture', this.handleLostPointerCaptureBound);
    this.canvas.removeEventListener('touchstart', this.handleTouchStartBound);
    this.canvas.removeEventListener('touchmove', this.handleTouchMoveBound);
    this.canvas.removeEventListener('touchend', this.handleTouchEndBound);
    this.canvas.removeEventListener('touchcancel', this.handleTouchEndBound);
    this.canvas.style.cursor = 'default';
  }
}
