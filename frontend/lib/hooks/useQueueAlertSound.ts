"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TokenItem } from "@/lib/types";

const ALERT_SOUND_PATH =
  "/Notification/mixkit-software-interface-start-2574.wav";

/**
 * Plays a notification sound when new matching tokens arrive in a queue.
 */
export function useQueueAlertSound(
  tokens: TokenItem[],
  matchToken: (token: TokenItem) => boolean,
  resetKey?: string,
) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const seenIdsRef = useRef<Set<string> | null>(null);
  const lastResetKeyRef = useRef<string | undefined>(resetKey);

  const playSound = useCallback(() => {
    const audio = new Audio(ALERT_SOUND_PATH);
    audio.play().catch(() => {});
  }, []);

  useEffect(() => {
    if (lastResetKeyRef.current !== resetKey) {
      lastResetKeyRef.current = resetKey;
      seenIdsRef.current = null;
    }

    const matchingIds = tokens.filter(matchToken).map((token) => token.id);

    if (seenIdsRef.current === null) {
      seenIdsRef.current = new Set(matchingIds);
      return;
    }

    const hasNewMatch = matchingIds.some(
      (id) => !seenIdsRef.current?.has(id),
    );
    seenIdsRef.current = new Set(matchingIds);

    if (hasNewMatch && soundEnabled) {
      playSound();
    }
  }, [tokens, matchToken, resetKey, soundEnabled, playSound]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playSound();
      }
      return next;
    });
  }, [playSound]);

  return { soundEnabled, toggleSound, playSound };
}
