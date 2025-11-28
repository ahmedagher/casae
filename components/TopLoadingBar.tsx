'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FC } from 'react';

/**
 * TopLoadingBar displays an animated gradient bar at the top of the app
 * to indicate loading/progress between route/navigation changes.
 * Provides a visual loading cue for better perceived performance.
 */
const TopLoadingBar: FC = () => {
  // Current route pathname (e.g. "/tickets", "/login", etc.)
  const pathname: string = usePathname();
  // Current search params (e.g. "?q=value")
  const searchParams = useSearchParams();

  // Show/hide the loading bar
  const [visible, setVisible] = useState<boolean>(false);
  // Progress of the loading bar (0 to 100), controls bar width
  const [progress, setProgress] = useState<number>(0);

  /**
   * Store timeouts so we can clear them when needed.
   * We use setTimeout to smoothly animate the progress property in increments.
   */
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    // When route or search params change, restart loading bar animation

    // Clear any previous timeouts before setting new ones
    timeoutsRef.current.forEach((timeoutId) => clearTimeout(timeoutId));
    timeoutsRef.current = [];

    // Show the loading bar and reset progress
    setVisible(true);
    setProgress(0);

    // Animate to 35% after 50ms (quick feedback)
    timeoutsRef.current.push(setTimeout(() => setProgress(35), 50));
    // Animate to 65% after 200ms (smooth)
    timeoutsRef.current.push(setTimeout(() => setProgress(65), 200));
    // Animate to 85% after 500ms (simulate optimism)
    timeoutsRef.current.push(setTimeout(() => setProgress(85), 500));
    // Complete loading to 100% after 900ms (finish)
    timeoutsRef.current.push(setTimeout(() => setProgress(100), 900));

    // Cleanup timeouts on unmount or route/search change
    return () => {
      timeoutsRef.current.forEach((timeoutId) => clearTimeout(timeoutId));
      timeoutsRef.current = [];
    };
  }, [pathname, searchParams?.toString()]);

  useEffect(() => {
    // Hide bar a short moment after reaching 100%
    if (progress < 100) {
      return;
    }
    // Hide the bar with a fade after 250ms
    const timeout: ReturnType<typeof setTimeout> = setTimeout(() => setVisible(false), 250);
    return () => clearTimeout(timeout);
  }, [progress]);

  return (
    <div
      className={`fixed top-0 left-0 z-[9999] h-1 w-full transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!visible}
      role="presentation"
    >
      <div
        className="h-full rounded-b bg-gradient-to-r from-orange-400 via-amber-300 via-green-400 via-sky-400 to-purple-400 shadow-lg"
        // Progress as width; smoothly animate
        style={{
          width: `${progress}%`,
          transition: 'width 0.2s ease',
          backgroundSize: '200% 200%',
          animation: visible ? 'loading-bar-gradient 1.2s linear infinite' : 'none',
        }}
      />
    </div>
  );
};

export default TopLoadingBar;
