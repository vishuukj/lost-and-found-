'use client';

import React, { useEffect, useRef } from 'react';

export const AMBIENT_BACKGROUND_VIDEO_SRC = '/backgrounds/ambient-motion.mp4';

/**
 * Full-viewport ambient motion background rendered behind all UI routes.
 * Automatically pauses when the user enables `prefers-reduced-motion`.
 */
export function AmbientBackground() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncPlaybackWithMotionPreference = () => {
      if (mediaQuery.matches) {
        video.pause();
      } else {
        void video.play().catch(() => {
          // Ignore browser autoplay policy rejections; muted inline video plays when permitted.
        });
      }
    };

    syncPlaybackWithMotionPreference();
    mediaQuery.addEventListener('change', syncPlaybackWithMotionPreference);

    return () => {
      mediaQuery.removeEventListener('change', syncPlaybackWithMotionPreference);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none"
    >
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        className="h-full w-full object-cover scale-[1.01] opacity-90 dark:opacity-80 motion-reduce:hidden"
      >
        <source src={AMBIENT_BACKGROUND_VIDEO_SRC} type="video/mp4" />
      </video>

      {/* Readability veil preserving WCAG AA contrast across light & dark civic themes */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#faf9f6]/68 via-[#faf9f6]/56 to-[#faf9f6]/76 dark:from-[#121210]/68 dark:via-[#121210]/56 dark:to-[#121210]/78" />
    </div>
  );
}
