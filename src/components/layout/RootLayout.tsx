'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import { ParticleSystem } from '@/lib/three/particleSystem';
import { FM_DURATION_EXTRA_SLOW } from '@/lib/constants';

// ─── Types ───────────────────────────────────────────────────────────────────

interface RootLayoutProps {
  children: React.ReactNode;
}

// ─── Component ───────────────────────────────────────────────────────────────

/**
 * RootLayout
 *
 * Wraps the entire app with:
 *  1. A fixed Three.js canvas (z-0) displaying an animated particle field
 *     (purple + teal dots, connected by thin lines when close, mouse-reactive).
 *  2. A Framer Motion fade-in (opacity 0→1, 800ms) on first mount.
 *  3. A scrollable content layer (z-10) on top of the canvas.
 *
 * Three.js runs in a `useEffect` so it is guaranteed never to execute
 * during SSR (the canvas ref is null on the server).
 */
export default function RootLayout({ children }: RootLayoutProps) {
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const rendererRef  = useRef<THREE.WebGLRenderer | null>(null);
  const systemRef    = useRef<ParticleSystem | null>(null);
  const clockRef     = useRef<THREE.Clock>(new THREE.Clock());
  const rafRef       = useRef<number>(0);
  const cameraRef    = useRef<THREE.PerspectiveCamera | null>(null);

  // ── Mouse → NDC converter ─────────────────────────────────────────────────
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!systemRef.current) return;
    const ndcX =  (e.clientX / window.innerWidth)  * 2 - 1;
    const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
    systemRef.current.onMouseMove(ndcX, ndcY);
  }, []);

  // ── Resize handler ────────────────────────────────────────────────────────
  const handleResize = useCallback(() => {
    const renderer = rendererRef.current;
    const camera   = cameraRef.current;
    const system   = systemRef.current;
    if (!renderer || !camera || !system) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    system.onResize(w, h);
  }, []);

  // ── Three.js lifecycle ────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // ── Renderer ────────────────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha:     true,         // transparent background — CSS bg shows through
      antialias: false,        // not needed for points/lines; saves GPU budget
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);   // fully transparent
    rendererRef.current = renderer;

    // ── Scene ────────────────────────────────────────────────────────────────
    const scene = new THREE.Scene();

    // ── Camera ────────────────────────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      2000,
    );
    camera.position.set(0, 0, 600);
    cameraRef.current = camera;

    // ── Particle System ───────────────────────────────────────────────────────
    const system = new ParticleSystem(scene, camera, {
      spread:      500,
      depthSpread: 300,
    });
    systemRef.current = system;

    // ── Animation Loop ────────────────────────────────────────────────────────
    const clock = clockRef.current;
    clock.start();

    const animate = () => {
      rafRef.current = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      system.update(elapsed);
      renderer.render(scene, camera);
    };
    animate();

    // ── Event listeners ───────────────────────────────────────────────────────
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('resize',    handleResize,    { passive: true });

    // ── Cleanup ────────────────────────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize',    handleResize);
      system.dispose();
      renderer.dispose();
      rendererRef.current = null;
      systemRef.current   = null;
    };
  }, [handleMouseMove, handleResize]);

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <motion.div
      className="relative min-h-dvh w-full overflow-x-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{
        duration: FM_DURATION_EXTRA_SLOW,
        ease: 'easeOut',
      }}
    >
      {/* ── Fixed Three.js particle canvas (z-0) ─────────────────────────── */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position:  'fixed',
          inset:     0,
          zIndex:    0,
          width:     '100%',
          height:    '100%',
          pointerEvents: 'none',   // never blocks clicks/hover on content
        }}
      />

      {/*
        ── Gradient vignette overlay ──────────────────────────────────────────
        Darkens the outer edges so the center content pops, without hiding
        the particle system entirely.
      */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset:    0,
          zIndex:   1,
          background: [
            'radial-gradient(ellipse 70% 60% at 50% 50%, transparent 30%, rgba(8,12,26,0.55) 100%)',
            'radial-gradient(ellipse 100% 40% at 50%  0%, rgba(8,12,26,0.5) 0%, transparent 60%)',
            'radial-gradient(ellipse 100% 40% at 50% 100%, rgba(8,12,26,0.6) 0%, transparent 60%)',
          ].join(', '),
          pointerEvents: 'none',
        }}
      />

      {/* ── Scrollable content layer (z-10) ──────────────────────────────── */}
      <div
        className="relative"
        style={{ zIndex: 10 }}
      >
        {children}
      </div>
    </motion.div>
  );
}
