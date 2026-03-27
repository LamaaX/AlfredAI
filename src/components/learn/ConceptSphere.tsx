'use client';

// ═══════════════════════════════════════════════════════════════════════════
//  RUE+ — ConceptSphere
//  A small Three.js rotating wireframe sphere with the explored concept
//  words positioned on its surface as HTML labels (projected 3D → 2D).
//
//  Architecture:
//    - Single WebGL canvas for the wireframe sphere
//    - HTML <span> labels positioned via Vector3.project(camera) each frame
//    - Words distributed on the sphere via Fibonacci lattice
//    - Auto-rotates; speeds up 3× on hover
//    - Pauses when the browser tab is hidden (Page Visibility API)
// ═══════════════════════════════════════════════════════════════════════════

import React, { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useGraphStore } from '@/stores/graph.store';

// ─── Fibonacci sphere distribution ────────────────────────────────────────────

function fibonacciSphere(n: number, r: number): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const phi = Math.PI * (3 - Math.sqrt(5)); // golden angle ≈ 137.508°
  for (let i = 0; i < n; i++) {
    const y     = 1 - (i / Math.max(n - 1, 1)) * 2;
    const rxy   = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = phi * i;
    pts.push(new THREE.Vector3(
      Math.cos(theta) * rxy * r,
      y * r,
      Math.sin(theta) * rxy * r,
    ));
  }
  return pts;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const W            = 200;
const H            = 200;
const SPHERE_R     = 0.9;        // world-units radius
const CAMERA_Z     = 2.6;
const SPEED_IDLE   = 0.003;
const SPEED_HOVER  = 0.012;
const MAX_CONCEPTS = 20;         // max labels on sphere

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * ConceptSphere — a small animated 3D sphere displaying explored concept words.
 * Invisible until the first concept is added to the graph store.
 */
export default function ConceptSphere() {
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Refs shared across closures (skips re-renders)
  const isHoveredRef = useRef(false);
  const rafRef       = useRef<number>(0);
  const groupRef     = useRef<THREE.Group | null>(null);
  const cameraRef    = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef  = useRef<THREE.WebGLRenderer | null>(null);
  const labelsRef    = useRef<Array<{ el: HTMLSpanElement; pos: THREE.Vector3 }>>([]);
  const angleRef     = useRef(0);
  const isVisibleRef = useRef(!document.hidden);

  const concepts = useGraphStore((s) => s.exploredConcepts);

  // ── One-time Three.js setup ───────────────────────────────────────────────
  useEffect(() => {
    if (!canvasRef.current) return;

    const scene    = new THREE.Scene();
    const camera   = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.z = CAMERA_Z;
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas:    canvasRef.current,
      alpha:     true,
      antialias: true,
    });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    rendererRef.current = renderer;

    // Wireframe sphere
    const group  = new THREE.Group();
    const geo    = new THREE.SphereGeometry(SPHERE_R, 18, 14);
    const wfGeo  = new THREE.WireframeGeometry(geo);
    const wfMat  = new THREE.LineBasicMaterial({
      color:       0x7C00FF,
      opacity:     0.18,
      transparent: true,
    });
    group.add(new THREE.LineSegments(wfGeo, wfMat));
    scene.add(group);
    groupRef.current = group;

    // Page Visibility API — pause when tab hidden
    const onVisibility = () => {
      isVisibleRef.current = !document.hidden;
      if (!document.hidden) scheduleFrame();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Animation loop
    function scheduleFrame() {
      rafRef.current = requestAnimationFrame(tick);
    }

    function tick() {
      if (!isVisibleRef.current) return;

      const speed = isHoveredRef.current ? SPEED_HOVER : SPEED_IDLE;
      angleRef.current += speed;

      if (groupRef.current) {
        groupRef.current.rotation.y = angleRef.current;
        groupRef.current.rotation.x = angleRef.current * 0.28;
      }

      // Project label world positions onto 2D screen
      for (const { el, pos } of labelsRef.current) {
        // Apply the group's current rotation to the label's local position
        const worldPos = pos.clone().applyEuler(
          groupRef.current?.rotation ?? new THREE.Euler(),
        );
        const ndc = worldPos.clone().project(camera);

        const sx = ((ndc.x + 1) / 2) * W;
        const sy = ((1 - ndc.y) / 2) * H;
        const depth = ndc.z;

        // Hide labels that are behind the sphere
        const alpha  = depth > 0.99 ? 0 : 0.35 + (1 - Math.min(depth, 0.98)) * 0.65;
        el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        el.style.opacity   = alpha.toFixed(2);
      }

      renderer.render(scene, camera);
      scheduleFrame();
    }

    scheduleFrame();

    return () => {
      cancelAnimationFrame(rafRef.current);
      document.removeEventListener('visibilitychange', onVisibility);
      wfGeo.dispose();
      wfMat.dispose();
      geo.dispose();
      renderer.dispose();
    };
  }, []); // run once

  // ── Rebuild labels when concepts change ───────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Clear previous labels from DOM
    labelsRef.current.forEach(({ el }) => el.remove());
    labelsRef.current = [];

    const words = concepts.slice(0, MAX_CONCEPTS);
    if (words.length === 0) return;

    const positions = fibonacciSphere(words.length, SPHERE_R);

    words.forEach((word, i) => {
      const el = document.createElement('span');
      el.textContent  = word;
      el.style.cssText = [
        'position:absolute',
        'top:0',
        'left:0',
        'pointer-events:none',
        'font-size:8px',
        `font-family:var(--font-sans)`,
        'color:hsl(182,100%,72%)',
        'white-space:nowrap',
        'will-change:transform,opacity',
        'transition:opacity 0.2s',
        'user-select:none',
        'letter-spacing:0.03em',
        'font-weight:500',
      ].join(';');
      container.appendChild(el);
      labelsRef.current.push({ el, pos: positions[i] });
    });
  }, [concepts]);

  // Don't render until there's at least one concept
  if (concepts.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className="relative mx-auto overflow-hidden select-none"
      style={{ width: W, height: H }}
      onMouseEnter={() => { isHoveredRef.current = true; }}
      onMouseLeave={() => { isHoveredRef.current = false; }}
      aria-hidden="true"
    >
      {/* WebGL canvas (absolute so HTML labels overlay it) */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        width={W}
        height={H}
      />
    </div>
  );
}
