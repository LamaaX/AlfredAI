'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, MessageSquare, Network,
  Bot, Settings, ChevronLeft, ChevronRight,
  Zap, Bell, Plus,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button }    from '@/components/ui/button';
import { Badge }     from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useUIStore }   from '@/stores/ui.store';
import { useChatStore } from '@/stores/chat.store';
import { useAgentStore } from '@/stores/agent.store';
import { APP_NAME } from '@/lib/constants';

// ─── Nav items ────────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'dashboard' as const },
  { href: '/chat',      label: 'Chat',      icon: MessageSquare,   section: 'chat'      as const },
  { href: '/graph',     label: 'Graph',     icon: Network,         section: 'graph'     as const },
  { href: '/agents',    label: 'Agents',    icon: Bot,             section: 'agents'    as const },
] as const;

// ─── Sidebar ─────────────────────────────────────────────────────────────────

export default function Sidebar() {
  const pathname       = usePathname();
  const collapsed      = useUIStore((s) => s.sidebarCollapsed);
  const toggle         = useUIStore((s) => s.toggleSidebarCollapse);
  const unread         = useUIStore((s) => s.unreadCount)();
  const sessions       = useChatStore((s) => s.sessions);
  const createSession  = useChatStore((s) => s.createSession);
  const selectSession  = useChatStore((s) => s.selectSession);
  const activeId       = useChatStore((s) => s.activeSessionId);
  const isRunning      = useAgentStore((s) => s.isRunning);

  const sidebarWidth = collapsed ? 72 : 260;

  return (
    <TooltipProvider delayDuration={300}>
      <motion.aside
        animate={{ width: sidebarWidth }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="relative flex h-full flex-col border-r border-border bg-navy-900/80 backdrop-blur-xl overflow-hidden shrink-0"
        style={{ width: sidebarWidth }}
      >
        {/* ── Logo ──────────────────────────────────────────────────────────── */}
        <div className="flex h-16 items-center px-4 gap-3 shrink-0">
          {/* Animated logo mark */}
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-teal-500 shadow-glow-sm">
            <Zap className="h-5 w-5 text-white" />
            {isRunning && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-teal-400 animate-pulse ring-2 ring-navy-900" />
            )}
          </div>

          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col min-w-0"
              >
                <span className="font-display text-base font-bold text-gradient-primary leading-none">
                  {APP_NAME}
                </span>
                <span className="text-2xs text-muted-foreground truncate">
                  Multi-Agent Learning
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Separator />

        {/* ── Nav items ─────────────────────────────────────────────────────── */}
        <nav className="flex flex-col gap-1 px-2 py-3 shrink-0">
          {NAV_ITEMS.map(({ href, label, icon: Icon, section }) => {
            const active = pathname.startsWith(href);
            const item = (
              <Link
                key={href}
                href={href}
                className={cn(
                  'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                  active
                    ? 'bg-purple-500/15 text-purple-300 shadow-glow-sm'
                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground',
                  collapsed && 'justify-center px-2',
                )}
              >
                {/* Active indicator bar */}
                {active && (
                  <motion.span
                    layoutId="sidebar-active"
                    className="absolute left-0 top-1 bottom-1 w-0.5 rounded-full bg-purple-500"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                <Icon className={cn(
                  'h-5 w-5 shrink-0 transition-colors',
                  active ? 'text-purple-400' : 'text-muted-foreground group-hover:text-foreground',
                )} />
                <AnimatePresence initial={false}>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -6 }}
                      transition={{ duration: 0.15 }}
                    >
                      {label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            );

            return collapsed ? (
              <Tooltip key={href}>
                <TooltipTrigger asChild>{item}</TooltipTrigger>
                <TooltipContent side="right">{label}</TooltipContent>
              </Tooltip>
            ) : item;
          })}
        </nav>

        <Separator />

        {/* ── Recent sessions (only when expanded) ─────────────────────────── */}
        <AnimatePresence initial={false}>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col min-h-0 flex-1"
            >
              <div className="flex items-center justify-between px-4 py-2 shrink-0">
                <span className="text-2xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Recent Chats
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={createSession}
                  aria-label="New chat"
                  className="h-6 w-6"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>

              <ScrollArea className="flex-1 px-2">
                {sessions.length === 0 ? (
                  <p className="px-2 py-3 text-xs text-muted-foreground text-center">
                    No chats yet
                  </p>
                ) : (
                  <div className="flex flex-col gap-0.5 pb-2">
                    {sessions.slice(0, 20).map((s) => (
                      <button
                        key={s.id}
                        onClick={() => selectSession(s.id)}
                        className={cn(
                          'w-full text-left rounded-md px-3 py-2 text-xs truncate transition-colors',
                          s.id === activeId
                            ? 'bg-purple-500/10 text-purple-300'
                            : 'text-muted-foreground hover:bg-white/5 hover:text-foreground',
                        )}
                      >
                        {s.title}
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Bottom actions ────────────────────────────────────────────────── */}
        <div className="mt-auto shrink-0">
          <Separator />
          <div className={cn(
            'flex items-center px-2 py-3 gap-1',
            collapsed ? 'flex-col' : 'flex-row',
          )}>
            {/* Notifications */}
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon-sm" className="relative" aria-label="Notifications">
                    <Bell className="h-4 w-4" />
                    {unread > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-purple-500 text-[9px] text-white font-bold">
                        {unread > 9 ? '9+' : unread}
                      </span>
                    )}
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Notifications</TooltipContent>
              </Tooltip>
            ) : (
              <Button variant="ghost" size="icon-sm" className="relative ml-1" aria-label="Notifications">
                <Bell className="h-4 w-4" />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-purple-500 text-[9px] text-white font-bold">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Button>
            )}

            {/* Settings */}
            {collapsed ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link href="/settings">
                    <Button variant="ghost" size="icon-sm" aria-label="Settings">
                      <Settings className="h-4 w-4" />
                    </Button>
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">Settings</TooltipContent>
              </Tooltip>
            ) : (
              <Link href="/settings" className="ml-auto">
                <Button variant="ghost" size="icon-sm" aria-label="Settings">
                  <Settings className="h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* ── Collapse toggle ───────────────────────────────────────────────── */}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggle}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="absolute -right-3 top-[72px] z-20 h-6 w-6 rounded-full border border-border bg-navy-800 shadow-card hover:bg-navy-700"
        >
          {collapsed
            ? <ChevronRight className="h-3 w-3" />
            : <ChevronLeft  className="h-3 w-3" />
          }
        </Button>
      </motion.aside>
    </TooltipProvider>
  );
}
