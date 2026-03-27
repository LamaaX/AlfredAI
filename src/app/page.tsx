'use client';

import React, { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { ArrowRight, Zap, BookOpen, Compass, Trophy } from 'lucide-react';
import { useTextScramble } from '@/hooks/useTextScramble';
import { useCountUp }      from '@/hooks/useCountUp';

// ─── How It Works cards ───────────────────────────────────────────────────────

const HOW_CARDS = [
  {
    icon:       BookOpen,
    step:       '01',
    title:      'Ask',
    description:
      'Pose any question — fact, concept, or rabbit hole. RUE+ decomposes it into a structured knowledge query across all its agents.',
    color: 'purple',
  },
  {
    icon:       Compass,
    step:       '02',
    title:      'Explore',
    description:
      'The live knowledge graph expands in real time. Watch agents cross-reference, challenge each other, and surface hidden connections.',
    color: 'teal',
  },
  {
    icon:       Trophy,
    step:       '03',
    title:      'Master',
    description:
      'Receive a synthesised, layered answer — from surface summary to deep-dive detail. Save insights to your personal knowledge base.',
    color: 'purple',
  },
] as const;

// ─── Stats data ───────────────────────────────────────────────────────────────

const STATS = [
  { endValue: 8,    suffix: '',  label: 'AI Agents',           isNumber: true,  special: undefined },
  { endValue: 0,    suffix: '∞', label: 'Infinite Depth',      isNumber: false, special: undefined },
  { endValue: 0,    suffix: '',  label: 'Live Knowledge Graph', isNumber: false, special: 'Live' },
] as const;

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Individual stat with count-up animation */
function StatItem({
  endValue,
  suffix,
  label,
  isNumber,
  special,
  inView,
  delay,
}: (typeof STATS)[number] & { inView: boolean; delay: number }) {
  const count = useCountUp({ end: endValue, duration: 1600, delay, inView });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay: delay / 1000, ease: 'easeOut' }}
      className="flex flex-col items-center gap-1.5 px-8 py-6"
    >
      <span className="font-display text-4xl md:text-5xl font-black text-gradient-primary tabular-nums">
        {isNumber ? count : (special ?? suffix)}
      </span>
      <span className="text-sm text-muted-foreground text-center">{label}</span>
    </motion.div>
  );
}

/** Glassmorphism card for "How It Works" section */
function HowCard({
  card,
  index,
  inView,
}: {
  card: (typeof HOW_CARDS)[number];
  index: number;
  inView: boolean;
}) {
  const Icon = card.icon;
  const isPurple = card.color === 'purple';

  return (
    <motion.article
      initial={{ opacity: 0, y: 40 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{
        duration: 0.55,
        delay: index * 0.15,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
      className="group relative flex flex-col gap-5 rounded-2xl border border-white/[0.07] bg-navy-900/60 p-7 backdrop-blur-xl
                 hover:border-purple-500/25 hover:bg-navy-800/70 hover:-translate-y-1.5
                 transition-all duration-300 cursor-default"
    >
      {/* Subtle top-edge glow */}
      <div
        className={`absolute inset-x-0 top-0 h-px rounded-t-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300
          ${isPurple
            ? 'bg-gradient-to-r from-transparent via-purple-500/60 to-transparent'
            : 'bg-gradient-to-r from-transparent via-teal-500/60 to-transparent'
          }`}
      />

      {/* Step number */}
      <span className="font-mono text-xs font-semibold tracking-widest text-muted-foreground/50">
        {card.step}
      </span>

      {/* Icon */}
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl transition-all duration-300
          ${isPurple
            ? 'bg-purple-500/15 text-purple-400 group-hover:bg-purple-500/25 group-hover:shadow-glow-sm'
            : 'bg-teal-500/15   text-teal-400   group-hover:bg-teal-500/25'
          }`}
      >
        <Icon className="h-6 w-6" />
      </div>

      {/* Text */}
      <div className="flex flex-col gap-2">
        <h3 className="font-display text-xl font-bold text-foreground">{card.title}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{card.description}</p>
      </div>
    </motion.article>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LandingPage() {
  const router = useRouter();

  // ── GSAP text scramble for headline ────────────────────────────────────────
  const { displayText: scrambledHeadline, isComplete: headlineResolved } =
    useTextScramble({
      text:      'Understand Anything. Deeply.',
      duration:  1200,
      delay:     300,
      autoStart: true,
    });

  // ── Intersection observers ──────────────────────────────────────────────────
  const howRef   = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const howInView   = useInView(howRef,   { once: true, margin: '-80px' });
  const statsInView = useInView(statsRef, { once: true, margin: '-60px' });

  // ── Navigate to /learn on button click ─────────────────────────────────────
  function handleStartLearning() {
    router.push('/chat');
  }

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* ════════════════════════════════════════════
          HERO SECTION
          ════════════════════════════════════════════ */}
      <section className="relative flex min-h-dvh flex-col items-center justify-center px-6 pt-20 pb-24 text-center">

        {/* Ambient hero glow behind content */}
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" aria-hidden />

        {/* Badge pill */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
          className="mb-10 inline-flex items-center gap-2 rounded-full border border-purple-500/25
                     bg-purple-500/10 px-4 py-1.5 text-xs font-medium text-purple-300"
        >
          <Zap className="h-3.5 w-3.5 animate-pulse" />
          Multi-Agent · Mistral AI · LangGraph
        </motion.div>

        {/* ── GSAP scrambled headline ───────────────────────────────────────── */}
        <h1 className="font-display font-black text-5xl md:text-7xl lg:text-8xl
                       leading-[1.04] tracking-tight text-foreground max-w-5xl">
          {/*
            Each character is rendered individually so we can colour
            the gradient portion without breaking the scramble update.
          */}
          <span
            className={`transition-opacity duration-300 ${headlineResolved ? 'opacity-100' : 'opacity-90'}`}
            aria-label="Understand Anything. Deeply."
          >
            {/* Split at the period so first part is white, second is gradient */}
            {scrambledHeadline.startsWith('Understand') && headlineResolved ? (
              <>
                <span className="text-foreground">Understand Anything.</span>
                {' '}
                <span className="text-gradient-primary">Deeply.</span>
              </>
            ) : (
              <span className="text-foreground font-mono">{scrambledHeadline}</span>
            )}
          </span>
        </h1>

        {/* ── Framer Motion subheadline (delayed until after headline resolves) ─ */}
        <AnimatePresence>
          {headlineResolved && (
            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2, ease: 'easeOut' }}
              className="mt-7 max-w-2xl text-lg md:text-xl text-muted-foreground leading-relaxed"
            >
              RUE+ is an AI-powered multi-agent learning engine that recursively deepens
              understanding — from first question to mastery, in one living knowledge graph.
            </motion.p>
          )}
        </AnimatePresence>

        {/* ── CTA button with layoutId for page transition ─────────────────── */}
        <AnimatePresence>
          {headlineResolved && (
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.35, ease: 'easeOut' }}
              className="mt-10"
            >
              <motion.button
                layoutId="start-learning-cta"
                onClick={handleStartLearning}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="group relative inline-flex h-14 items-center gap-3 rounded-xl
                           bg-purple-500 px-8 text-base font-semibold text-white
                           shadow-glow-purple outline-none
                           hover:bg-purple-400
                           focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background
                           transition-colors duration-300"
                aria-label="Start Learning with RUE+"
                id="hero-start-learning-btn"
              >
                {/* Inner glow that brightens on hover */}
                <span
                  className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100
                             transition-opacity duration-300
                             bg-[radial-gradient(ellipse_at_center,rgba(155,51,255,0.35)_0%,transparent_70%)]"
                  aria-hidden
                />
                <Zap className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12" />
                Start Learning
                <ArrowRight className="h-5 w-5 translate-x-0 group-hover:translate-x-1 transition-transform duration-300" />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Subtle scroll nudge */}
        <motion.div
          className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          aria-hidden
        >
          <div className="h-10 w-px bg-gradient-to-b from-transparent to-border/60" />
          <span className="text-2xs uppercase tracking-[0.2em] text-muted-foreground/40">
            Scroll
          </span>
        </motion.div>
      </section>

      {/* ════════════════════════════════════════════
          HOW IT WORKS SECTION
          ════════════════════════════════════════════ */}
      <section
        id="how-it-works"
        ref={howRef}
        className="relative w-full max-w-6xl mx-auto px-6 md:px-12 py-28"
        aria-labelledby="how-heading"
      >
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={howInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="mb-16 text-center"
        >
          <span
            className="inline-block mb-4 rounded-full border border-teal-500/25
                       bg-teal-500/10 px-4 py-1.5 text-xs font-semibold tracking-widest
                       uppercase text-teal-400"
          >
            How It Works
          </span>
          <h2
            id="how-heading"
            className="font-display text-3xl md:text-5xl font-bold text-foreground"
          >
            From question to{' '}
            <span className="text-gradient-teal">mastery</span>
            {' '}in three steps
          </h2>
          <p className="mt-4 max-w-xl mx-auto text-muted-foreground">
            Each step is handled by a specialised agent cluster — coordinated by
            the LangGraph orchestrator in real time.
          </p>
        </motion.div>

        {/* Cards — staggered y-up with whileInView via prop drilling */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {HOW_CARDS.map((card, i) => (
            <HowCard key={card.title} card={card} index={i} inView={howInView} />
          ))}
        </div>

        {/* Connector line (desktop only) */}
        <div
          className="hidden md:block absolute top-[calc(50%+2rem)] left-1/2 -translate-x-1/2
                     w-2/3 h-px bg-gradient-to-r from-transparent via-border to-transparent
                     pointer-events-none"
          aria-hidden
        />
      </section>

      {/* ════════════════════════════════════════════
          STATS BAR
          ════════════════════════════════════════════ */}
      <section
        ref={statsRef}
        aria-label="Key statistics"
        className="w-full max-w-5xl mx-auto px-6 mb-28"
      >
        <div
          className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border
                     rounded-2xl border border-border overflow-hidden
                     bg-navy-900/60 backdrop-blur-xl"
        >
          {/* Stat 1 — count-up number */}
          <StatItem
            endValue={8}
            suffix=""
            label="AI Agents"
            isNumber
            special={undefined}
            inView={statsInView}
            delay={0}
          />

          {/* Stat 2 — symbolic infinity */}
          <StatItem
            endValue={0}
            suffix="∞"
            label="Infinite Depth"
            isNumber={false}
            special={undefined}
            inView={statsInView}
            delay={150}
          />

          {/* Stat 3 — text label */}
          <StatItem
            endValue={0}
            suffix=""
            label="Live Knowledge Graph"
            isNumber={false}
            special="Live"
            inView={statsInView}
            delay={300}
          />
        </div>
      </section>
    </>
  );
}
