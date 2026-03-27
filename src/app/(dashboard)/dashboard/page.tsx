'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  MessageSquare, Network, Bot, Zap, ArrowRight,
  TrendingUp, Clock, CheckCircle2, AlertCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge }  from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useChatStore }  from '@/stores/chat.store';
import { useAgentStore } from '@/stores/agent.store';
import { useUIStore }    from '@/stores/ui.store';
import { cn } from '@/lib/utils';
import type { AgentStatus } from '@/types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fadeUp = {
  hidden:  { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.4, delay: i * 0.08, ease: 'easeOut' },
  }),
};

const AGENT_STATUS_MAP: Record<AgentStatus, { label: string; variant: string }> = {
  idle:    { label: 'Idle',    variant: 'idle'          },
  running: { label: 'Running', variant: 'running'       },
  success: { label: 'Done',    variant: 'success_agent' },
  error:   { label: 'Error',   variant: 'error'         },
  waiting: { label: 'Waiting', variant: 'waiting'       },
};

// ─── Quick action cards ────────────────────────────────────────────────────────

const QUICK_ACTIONS = [
  {
    href:  '/chat',
    icon:  MessageSquare,
    color: 'purple',
    title: 'New Chat',
    desc:  'Ask anything — agents collaborate on your answer.',
  },
  {
    href:  '/graph',
    icon:  Network,
    color: 'teal',
    title: 'View Graph',
    desc:  'Watch the live agent reasoning graph animate.',
  },
  {
    href:  '/agents',
    icon:  Bot,
    color: 'purple',
    title: 'Manage Agents',
    desc:  'Inspect, configure, and view agent run history.',
  },
] as const;

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const sessions  = useChatStore((s) => s.sessions);
  const agents    = useAgentStore((s) => s.agents);
  const history   = useAgentStore((s) => s.history);
  const isRunning = useAgentStore((s) => s.isRunning);
  const addNotif  = useUIStore((s) => s.addNotification);

  const totalMessages  = sessions.reduce((acc, s) => acc + s.messages.length, 0);
  const successfulRuns = history.filter((r) => r.status === 'success').length;
  const failedRuns     = history.filter((r) => r.status === 'error').length;

  const STATS = [
    { label: 'Chat Sessions',    value: sessions.length,  icon: MessageSquare, color: 'purple' },
    { label: 'Total Messages',   value: totalMessages,     icon: TrendingUp,    color: 'teal'   },
    { label: 'Completed Runs',   value: successfulRuns,    icon: CheckCircle2,  color: 'teal'   },
    { label: 'Failed Runs',      value: failedRuns,        icon: AlertCircle,   color: 'red'    },
  ] as const;

  return (
    <div className="flex flex-col h-full overflow-auto">
      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-6 py-5 border-b border-border shrink-0">
        <div>
          <h1 className="font-display text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isRunning ? 'Agents are running…' : 'All agents idle — ready for a new session.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isRunning && (
            <Badge variant="running" className="gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-pulse" />
              Running
            </Badge>
          )}
          <Link href="/chat">
            <Button size="sm" className="gap-1.5">
              <Zap className="h-4 w-4" /> New Chat
            </Button>
          </Link>
        </div>
      </header>

      <div className="flex-1 overflow-auto px-6 py-6 space-y-8">

        {/* ── Stat strip ────────────────────────────────────────────────────── */}
        <motion.div
          variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {STATS.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <motion.div key={stat.label} variants={fadeUp} custom={i}>
                <Card glass glow className="p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
                      <p className="font-display text-3xl font-bold">{stat.value}</p>
                    </div>
                    <div className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-lg',
                      stat.color === 'purple' && 'bg-purple-500/15 text-purple-400',
                      stat.color === 'teal'   && 'bg-teal-500/15   text-teal-400',
                      stat.color === 'red'    && 'bg-red-500/15    text-red-400',
                    )}>
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {/* ── Quick actions ─────────────────────────────────────────────────── */}
        <div>
          <h2 className="font-semibold text-sm text-muted-foreground uppercase tracking-widest mb-3">
            Quick Actions
          </h2>
          <motion.div
            variants={{ visible: { transition: { staggerChildren: 0.09 } } }}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-3 gap-3"
          >
            {QUICK_ACTIONS.map((action, i) => {
              const Icon = action.icon;
              return (
                <motion.div key={action.href} variants={fadeUp} custom={i}>
                  <Link href={action.href}>
                    <Card
                      glass
                      glow
                      className="group cursor-pointer h-full hover:-translate-y-1 transition-transform duration-200"
                    >
                      <CardContent className="flex items-center gap-4 p-5">
                        <div className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200',
                          action.color === 'purple'
                            ? 'bg-purple-500/15 text-purple-400 group-hover:shadow-glow-sm'
                            : 'bg-teal-500/15   text-teal-400',
                        )}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm">{action.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{action.desc}</p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 transition-all duration-150 shrink-0" />
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* ── Two-column: Agent status + Recent sessions ────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Agent roster */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={4}>
            <Card glass className="h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Bot className="h-4 w-4 text-purple-400" />
                  Agent Status
                </CardTitle>
                <CardDescription>Current state of the multi-agent system</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {agents.map((agent) => {
                  const statusInfo = AGENT_STATUS_MAP[agent.status];
                  return (
                    <div
                      key={agent.id}
                      className="flex items-center justify-between rounded-lg bg-white/[0.03] border border-border/50 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn(
                          'h-2 w-2 rounded-full shrink-0',
                          agent.status === 'idle'    && 'bg-gray-500',
                          agent.status === 'running' && 'bg-purple-400 animate-pulse',
                          agent.status === 'success' && 'bg-teal-400',
                          agent.status === 'error'   && 'bg-red-400',
                          agent.status === 'waiting' && 'bg-amber-400',
                        )} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{agent.name}</p>
                          {agent.currentTask && (
                            <p className="text-xs text-muted-foreground truncate">{agent.currentTask}</p>
                          )}
                        </div>
                      </div>
                      <Badge
                        variant={statusInfo.variant as Parameters<typeof Badge>[0]['variant']}
                        className="ml-2 shrink-0"
                      >
                        {statusInfo.label}
                      </Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent sessions */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" custom={5}>
            <Card glass className="h-full">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-4 w-4 text-teal-400" />
                  Recent Sessions
                </CardTitle>
                <CardDescription>Your last conversations</CardDescription>
              </CardHeader>
              <CardContent>
                {sessions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 gap-3 text-center">
                    <MessageSquare className="h-8 w-8 text-muted-foreground/40" />
                    <p className="text-sm text-muted-foreground">No sessions yet.</p>
                    <Link href="/chat">
                      <Button size="sm" variant="outline">Start your first chat</Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {sessions.slice(0, 6).map((session) => (
                      <Link key={session.id} href="/chat">
                        <div className="flex items-center justify-between rounded-lg px-3 py-2.5 hover:bg-white/[0.04] transition-colors cursor-pointer group">
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate group-hover:text-purple-300 transition-colors">
                              {session.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {session.messages.length} message{session.messages.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/0 group-hover:text-muted-foreground transition-all shrink-0 ml-2" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

      </div>
    </div>
  );
}
