import type { Metadata } from 'next';
import { APP_NAME } from '@/lib/constants';

export const metadata: Metadata = {
  title:       `Learn | ${APP_NAME}`,
  description: 'Explore any concept deeply with RUE+\'s multi-agent knowledge engine.',
};

/**
 * /learn layout — bare pass-through.
 * The 3-column chrome is owned by the page itself so that
 * future nested routes can override individual panels cleanly.
 */
export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
