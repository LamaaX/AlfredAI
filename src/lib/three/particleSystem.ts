import * as THREE from 'three';
import {
  PARTICLE_COUNT,
  PARTICLE_CONNECTION_DIST,
  PARTICLE_MOUSE_RADIUS,
  PARTICLE_MOUSE_STRENGTH,
  PARTICLE_MIN_SPEED,
  PARTICLE_MAX_SPEED,
  COLOR_PURPLE_THREE,
  COLOR_TEAL_THREE,
} from '@/lib/constants';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Particle {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  /** Base position used for gentle drift oscillation */
  originOffset: THREE.Vector3;
  /** 0 = purple, 1 = teal */
  colorBias: number;
}

export interface ParticleSystemOptions {
  spread?: number;         // half-extent of the 3D volume  (default: 400)
  depthSpread?: number;    // Z-axis spread                 (default: 200)
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function randomRange(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function hexToThreeColor(hex: string): THREE.Color {
  return new THREE.Color(hex);
}

const PURPLE = hexToThreeColor(COLOR_PURPLE_THREE);
const TEAL   = hexToThreeColor(COLOR_TEAL_THREE);

function lerpColor(a: THREE.Color, b: THREE.Color, t: number): THREE.Color {
  return new THREE.Color(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t,
  );
}

// ─── Particle System Class ────────────────────────────────────────────────────

/**
 * Self-contained Three.js particle system for the RUE+ animated background.
 *
 * Usage:
 * ```ts
 * const ps = new ParticleSystem(scene, camera);
 * // in animation loop:
 * ps.update(mouse, clock.getDelta());
 * // on cleanup:
 * ps.dispose();
 * ```
 */
export class ParticleSystem {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private particles: Particle[] = [];
  private spread: number;
  private depthSpread: number;

  // GPU objects
  private pointsMesh!: THREE.Points;
  private pointsGeometry!: THREE.BufferGeometry;
  private pointsMaterial!: THREE.PointsMaterial;

  private linesMesh!: THREE.LineSegments;
  private linesGeometry!: THREE.BufferGeometry;
  private linesMaterial!: THREE.LineBasicMaterial;

  // Pre-allocated typed arrays (avoid per-frame GC pressure)
  private posArray!: Float32Array;
  private colorArray!: Float32Array;
  private linesPosArray!: Float32Array;
  private linesColorArray!: Float32Array;

  /** Normalised mouse position in [-1, 1] NDC space */
  private mouse = new THREE.Vector2(9999, 9999);
  /** Unprojected mouse world-space position (Z = 0 plane) */
  private mouseWorld = new THREE.Vector3();

  private raycaster = new THREE.Raycaster();
  private projPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

  /** True while the browser tab is visible (Page Visibility API) */
  private isVisible = !(
    typeof document !== 'undefined' && document.hidden
  );
  private readonly _handleVisibility = () => {
    this.isVisible = typeof document !== 'undefined' && !document.hidden;
  };

  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    options: ParticleSystemOptions = {},
  ) {
    this.scene    = scene;
    this.camera   = camera;
    this.spread      = options.spread      ?? 400;
    this.depthSpread = options.depthSpread ?? 200;

    this._initParticles();
    this._buildPointsMesh();
    this._buildLinesMesh();

    // ── Page Visibility API ────────────────────────────────────────────────
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this._handleVisibility);
    }
  }

  // ── Initialise particle data ──────────────────────────────────────────────

  private _initParticles(): void {
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const x = randomRange(-this.spread, this.spread);
      const y = randomRange(-this.spread, this.spread);
      const z = randomRange(-this.depthSpread, this.depthSpread);

      const speed = randomRange(PARTICLE_MIN_SPEED, PARTICLE_MAX_SPEED);
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.random() * Math.PI;

      this.particles.push({
        position:    new THREE.Vector3(x, y, z),
        velocity:    new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          Math.cos(phi) * speed * 0.3,      // flatter Z drift
        ),
        originOffset: new THREE.Vector3(
          Math.random() * Math.PI * 2,       // phase offsets for sinusoidal float
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
        ),
        colorBias: Math.random(),
      });
    }
  }

  // ── Build Points mesh ─────────────────────────────────────────────────────

  private _buildPointsMesh(): void {
    this.posArray   = new Float32Array(PARTICLE_COUNT * 3);
    this.colorArray = new Float32Array(PARTICLE_COUNT * 3);

    this.particles.forEach((p, i) => {
      this.posArray[i * 3]     = p.position.x;
      this.posArray[i * 3 + 1] = p.position.y;
      this.posArray[i * 3 + 2] = p.position.z;

      const c = lerpColor(PURPLE, TEAL, p.colorBias);
      this.colorArray[i * 3]     = c.r;
      this.colorArray[i * 3 + 1] = c.g;
      this.colorArray[i * 3 + 2] = c.b;
    });

    this.pointsGeometry = new THREE.BufferGeometry();
    this.pointsGeometry.setAttribute('position', new THREE.BufferAttribute(this.posArray,   3));
    this.pointsGeometry.setAttribute('color',    new THREE.BufferAttribute(this.colorArray, 3));

    this.pointsMaterial = new THREE.PointsMaterial({
      size:          2.8,
      vertexColors:  true,
      transparent:   true,
      opacity:       0.85,
      sizeAttenuation: true,
      blending:      THREE.AdditiveBlending,
      depthWrite:    false,
    });

    this.pointsMesh = new THREE.Points(this.pointsGeometry, this.pointsMaterial);
    this.scene.add(this.pointsMesh);
  }

  // ── Build LineSegments mesh ───────────────────────────────────────────────

  private _buildLinesMesh(): void {
    // Worst-case: every pair connected → n*(n-1)/2 segments × 2 vertices × 3 floats
    const maxSegments = Math.floor(PARTICLE_COUNT * (PARTICLE_COUNT - 1) / 2);
    this.linesPosArray   = new Float32Array(maxSegments * 2 * 3);
    this.linesColorArray = new Float32Array(maxSegments * 2 * 3);

    this.linesGeometry = new THREE.BufferGeometry();
    this.linesGeometry.setAttribute('position', new THREE.BufferAttribute(this.linesPosArray,   3).setUsage(THREE.DynamicDrawUsage));
    this.linesGeometry.setAttribute('color',    new THREE.BufferAttribute(this.linesColorArray, 3).setUsage(THREE.DynamicDrawUsage));

    this.linesMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent:  true,
      opacity:      0.18,
      blending:     THREE.AdditiveBlending,
      depthWrite:   false,
      linewidth:    1,
    });

    this.linesMesh = new THREE.LineSegments(this.linesGeometry, this.linesMaterial);
    this.scene.add(this.linesMesh);
  }

  // ── Update mouse world position ───────────────────────────────────────────

  /** Call this whenever the DOM mousemove event fires. */
  public onMouseMove(ndcX: number, ndcY: number): void {
    this.mouse.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    this.raycaster.ray.intersectPlane(this.projPlane, this.mouseWorld);
  }

  // ── Main update loop ──────────────────────────────────────────────────────

  /**
   * Call once per animation frame.
   * @param elapsedTime  total elapsed seconds from `THREE.Clock`
   */
  public update(elapsedTime: number): void {
    // Skip GPU work while tab is hidden
    if (!this.isVisible) return;

    let lineVertexCount = 0;
    const dist          = PARTICLE_CONNECTION_DIST;
    const distSq        = dist * dist;
    const mouseRadSq    = PARTICLE_MOUSE_RADIUS * PARTICLE_MOUSE_RADIUS;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p = this.particles[i];

      // ── Drift ────────────────────────────────────────────────────────────
      p.position.add(p.velocity);

      // Gentle sinusoidal float on top of linear drift
      p.position.y += Math.sin(elapsedTime * 0.4 + p.originOffset.y) * 0.015;
      p.position.x += Math.cos(elapsedTime * 0.3 + p.originOffset.x) * 0.010;

      // ── Boundary wrap ───────────────────────────────────────────────────
      if (p.position.x >  this.spread)    p.position.x = -this.spread;
      if (p.position.x < -this.spread)    p.position.x =  this.spread;
      if (p.position.y >  this.spread)    p.position.y = -this.spread;
      if (p.position.y < -this.spread)    p.position.y =  this.spread;
      if (p.position.z >  this.depthSpread) p.position.z = -this.depthSpread;
      if (p.position.z < -this.depthSpread) p.position.z =  this.depthSpread;

      // ── Mouse attraction ─────────────────────────────────────────────────
      const dx = this.mouseWorld.x - p.position.x;
      const dy = this.mouseWorld.y - p.position.y;
      const dSq = dx * dx + dy * dy;

      if (dSq < mouseRadSq && dSq > 0.001) {
        const strength = PARTICLE_MOUSE_STRENGTH * (1 - dSq / mouseRadSq);
        p.position.x += dx * strength;
        p.position.y += dy * strength;
      }

      // ── Write to positions buffer ────────────────────────────────────────
      this.posArray[i * 3]     = p.position.x;
      this.posArray[i * 3 + 1] = p.position.y;
      this.posArray[i * 3 + 2] = p.position.z;

      // ── Connection lines ─────────────────────────────────────────────────
      for (let j = i + 1; j < PARTICLE_COUNT; j++) {
        const q   = this.particles[j];
        const ldx = q.position.x - p.position.x;
        const ldy = q.position.y - p.position.y;
        const ldz = q.position.z - p.position.z;
        const lSq = ldx * ldx + ldy * ldy + ldz * ldz;

        if (lSq < distSq) {
          // Opacity fades with distance
          const alpha = 1 - lSq / distSq;

          const cp = lerpColor(PURPLE, TEAL, p.colorBias);
          const cq = lerpColor(PURPLE, TEAL, q.colorBias);

          const base = lineVertexCount * 3;

          // Vertex A
          this.linesPosArray[base]     = p.position.x;
          this.linesPosArray[base + 1] = p.position.y;
          this.linesPosArray[base + 2] = p.position.z;
          this.linesColorArray[base]     = cp.r * alpha;
          this.linesColorArray[base + 1] = cp.g * alpha;
          this.linesColorArray[base + 2] = cp.b * alpha;

          // Vertex B
          this.linesPosArray[base + 3] = q.position.x;
          this.linesPosArray[base + 4] = q.position.y;
          this.linesPosArray[base + 5] = q.position.z;
          this.linesColorArray[base + 3] = cq.r * alpha;
          this.linesColorArray[base + 4] = cq.g * alpha;
          this.linesColorArray[base + 5] = cq.b * alpha;

          lineVertexCount += 2;
        }
      }
    }

    // ── Flush GPU buffers ───────────────────────────────────────────────────
    (this.pointsGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    this.linesGeometry.setDrawRange(0, lineVertexCount);
    (this.linesGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.linesGeometry.attributes.color    as THREE.BufferAttribute).needsUpdate = true;
  }

  // ── Resize handler ────────────────────────────────────────────────────────

  /** Call when the canvas/window resizes. */
  public onResize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  // ── Cleanup ───────────────────────────────────────────────────────────────

  /** Dispose all Three.js resources to prevent memory leaks. */
  public dispose(): void {
    this.scene.remove(this.pointsMesh);
    this.scene.remove(this.linesMesh);
    this.pointsGeometry.dispose();
    this.pointsMaterial.dispose();
    this.linesGeometry.dispose();
    this.linesMaterial.dispose();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this._handleVisibility);
    }
  }
}
