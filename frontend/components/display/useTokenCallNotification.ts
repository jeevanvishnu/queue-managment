"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TOKEN_CALL_SOUND_PATH = "/Notification/token-calling-sound.mp3";
const HIGHLIGHT_DURATION_MS = 5000;
const POLL_DEDUP_WINDOW_MS = 3000;

interface TvQueueRow {
  id: string;
  status: string;
}

interface UseTokenCallNotificationOptions {
  rows: TvQueueRow[];
  hasLoaded: boolean;
}

/**
 * Manages temporary row highlighting and audio notification when a token is called or recalled on TV displays.
 */
export function useTokenCallNotification({
  rows,
  hasLoaded,
}: UseTokenCallNotificationOptions) {
  const [highlightedTokenIds, setHighlightedTokenIds] = useState<Set<string>>(
    () => new Set(),
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUnlockedRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const highlightTimersRef = useRef<Map<string, number>>(new Map());
  const lastTriggeredAtRef = useRef<Map<string, number>>(new Map());
  const hasInitializedRef = useRef(false);
  const previousInProgressIdsRef = useRef<Set<string>>(new Set());

  const getOrCreateAudio = useCallback((): HTMLAudioElement | null => {
    if (typeof window === "undefined") {
      return null;
    }
    if (!audioRef.current) {
      const audio = new Audio(TOKEN_CALL_SOUND_PATH);
      audio.preload = "auto";
      audio.load();
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const playNotificationSound = useCallback(() => {
    const audio = getOrCreateAudio();
    if (!audio) {
      return;
    }

    audio.muted = false;
    audio.currentTime = 0;
    void audio
      .play()
      .then(() => {
        audioUnlockedRef.current = true;
        pendingPlayRef.current = false;
      })
      .catch((error: unknown) => {
        const isAutoplayBlocked =
          error instanceof DOMException && error.name === "NotAllowedError";
        if (isAutoplayBlocked) {
          pendingPlayRef.current = true;
        }
      });
  }, [getOrCreateAudio]);

  useEffect(() => {
    getOrCreateAudio();

    const unlockAudio = () => {
      const audio = getOrCreateAudio();
      if (!audio || audioUnlockedRef.current) {
        return;
      }

      if (pendingPlayRef.current) {
        playNotificationSound();
        return;
      }

      audio.muted = true;
      audio.currentTime = 0;
      void audio
        .play()
        .then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
          audioUnlockedRef.current = true;
        })
        .catch(() => {
          audio.muted = false;
        });
    };

    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
  }, [getOrCreateAudio, playNotificationSound]);

  const triggerTokenCall = useCallback(
    (tokenId: string) => {
      lastTriggeredAtRef.current.set(tokenId, Date.now());
      playNotificationSound();

      setHighlightedTokenIds((prev) => {
        const next = new Set(prev);
        next.add(tokenId);
        return next;
      });

      const existingTimer = highlightTimersRef.current.get(tokenId);
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
      }

      const timer = window.setTimeout(() => {
        highlightTimersRef.current.delete(tokenId);
        setHighlightedTokenIds((prev) => {
          if (!prev.has(tokenId)) {
            return prev;
          }
          const next = new Set(prev);
          next.delete(tokenId);
          return next;
        });
      }, HIGHLIGHT_DURATION_MS);

      highlightTimersRef.current.set(tokenId, timer);
    },
    [playNotificationSound],
  );

  useEffect(() => {
    if (!hasLoaded) {
      return;
    }

    const currentInProgressIds = new Set(
      rows.filter((row) => row.status === "In Progress").map((row) => row.id),
    );

    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      previousInProgressIdsRef.current = currentInProgressIds;
      return;
    }

    const now = Date.now();
    for (const tokenId of currentInProgressIds) {
      if (!previousInProgressIdsRef.current.has(tokenId)) {
        const lastTriggeredAt = lastTriggeredAtRef.current.get(tokenId) ?? 0;
        if (now - lastTriggeredAt > POLL_DEDUP_WINDOW_MS) {
          triggerTokenCall(tokenId);
        }
      }
    }

    previousInProgressIdsRef.current = currentInProgressIds;
  }, [hasLoaded, rows, triggerTokenCall]);

  useEffect(() => {
    const timers = highlightTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  return {
    highlightedTokenIds,
    triggerTokenCall,
  };
}
