"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TOKEN_CALL_SOUND_PATH = "/Notification/token-calling-sound.mp3";
const HIGHLIGHT_DURATION_MS = 5000;
const POLL_DEDUP_WINDOW_MS = 3000;

interface TvQueueRow {
  id: string;
  status: string;
  tokenNumber?: string;
  counter?: string;
  room?: string;
  doctor?: string;
}

export interface TokenAnnouncement {
  tokenNumber?: string;
  location?: string;
}

interface UseTokenCallNotificationOptions {
  rows: TvQueueRow[];
  hasLoaded: boolean;
}

function formatTokenForSpeech(tokenNumber: string): string {
  return tokenNumber.trim().split("").join(" ");
}

function buildAnnouncementText(
  announcement?: TokenAnnouncement,
): string | null {
  const tokenNumber = announcement?.tokenNumber?.trim();
  if (!tokenNumber) {
    return null;
  }

  const spokenToken = formatTokenForSpeech(tokenNumber);
  const location = announcement?.location?.trim();
  if (location) {
    return `Attention please. Token number, ${spokenToken}, please proceed to ${location}.`;
  }

  return `Attention please. Token number, ${spokenToken}.`;
}

/**
 * Manages temporary row highlighting, chime, and spoken announcement when a token is called or recalled on TV displays.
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
  const speechUnlockedRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const pendingAnnouncementRef = useRef<string | null>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakDelayTimerRef = useRef<number | null>(null);
  const audioFallbackTimerRef = useRef<number | null>(null);
  const rowsRef = useRef<TvQueueRow[]>(rows);
  const highlightTimersRef = useRef<Map<string, number>>(new Map());
  const lastTriggeredAtRef = useRef<Map<string, number>>(new Map());
  const hasInitializedRef = useRef(false);
  const previousInProgressIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);

  const unlockSpeechSynthesis = useCallback(() => {
    if (
      speechUnlockedRef.current ||
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      return;
    }

    speechUnlockedRef.current = true;
    const synth = window.speechSynthesis;
    synth.getVoices();
    if (synth.paused) {
      synth.resume();
    }

    const primer = new SpeechSynthesisUtterance("");
    primer.volume = 0;
    synth.speak(primer);
  }, []);

  const speakAnnouncement = useCallback((text: string) => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      return;
    }

    if (speakDelayTimerRef.current !== null) {
      window.clearTimeout(speakDelayTimerRef.current);
      speakDelayTimerRef.current = null;
    }

    const synth = window.speechSynthesis;
    const startSpeaking = () => {
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.volume = 1;
      utterance.rate = 0.85;
      utterance.pitch = 1.1;

      const voices = synth.getVoices();
      const femalePattern =
        /female|zira|samantha|heera|hazel|aria|jenny|susan|linda|eva|victoria|karen/i;
      const preferredVoice =
        voices.find(
          (voice) => voice.localService && femalePattern.test(voice.name),
        ) ??
        voices.find((voice) => femalePattern.test(voice.name)) ??
        voices.find(
          (voice) =>
            voice.localService && voice.lang.toLowerCase().startsWith("en"),
        ) ??
        voices.find((voice) => voice.lang.toLowerCase().startsWith("en-us")) ??
        voices.find((voice) => voice.lang.toLowerCase().startsWith("en"));
      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      let hasStarted = false;
      activeUtteranceRef.current = utterance;
      utterance.onstart = () => {
        hasStarted = true;
      };
      utterance.onend = () => {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
        }
      };
      utterance.onerror = () => {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
        }
      };

      synth.speak(utterance);

      window.setTimeout(() => {
        if (!hasStarted && activeUtteranceRef.current === utterance) {
          if (synth.paused) {
            synth.resume();
          }
          if (!synth.speaking && !synth.pending) {
            const fallbackUtterance = new SpeechSynthesisUtterance(text);
            fallbackUtterance.lang = "en-US";
            fallbackUtterance.volume = 1;
            fallbackUtterance.rate = 0.85;
            fallbackUtterance.pitch = 1.1;
            activeUtteranceRef.current = fallbackUtterance;
            synth.speak(fallbackUtterance);
          }
        }
      }, 600);
    };

    if (synth.speaking || synth.pending) {
      synth.cancel();
      speakDelayTimerRef.current = window.setTimeout(() => {
        speakDelayTimerRef.current = null;
        startSpeaking();
      }, 60);
      return;
    }

    startSpeaking();
  }, []);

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

  const playNotificationSound = useCallback(
    (announcementText: string | null) => {
      if (audioFallbackTimerRef.current !== null) {
        window.clearTimeout(audioFallbackTimerRef.current);
        audioFallbackTimerRef.current = null;
      }

      const audio = getOrCreateAudio();
      if (!audio) {
        if (announcementText) {
          speakAnnouncement(announcementText);
        }
        return;
      }

      let hasSpoken = false;
      const speakOnce = () => {
        if (hasSpoken) {
          return;
        }
        hasSpoken = true;
        if (audioFallbackTimerRef.current !== null) {
          window.clearTimeout(audioFallbackTimerRef.current);
          audioFallbackTimerRef.current = null;
        }
        audio.onended = null;
        audio.onerror = null;
        if (announcementText) {
          pendingAnnouncementRef.current = null;
          speakAnnouncement(announcementText);
        }
      };

      audio.onended = speakOnce;
      audio.onerror = speakOnce;
      audio.muted = false;
      audio.currentTime = 0;

      const fallbackDelayMs =
        Number.isFinite(audio.duration) && audio.duration > 0
          ? Math.ceil(audio.duration * 1000) + 250
          : 2500;
      audioFallbackTimerRef.current = window.setTimeout(
        speakOnce,
        fallbackDelayMs,
      );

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
            pendingAnnouncementRef.current = announcementText;
            if (audioFallbackTimerRef.current !== null) {
              window.clearTimeout(audioFallbackTimerRef.current);
              audioFallbackTimerRef.current = null;
            }
            audio.onended = null;
            audio.onerror = null;
            return;
          }
          speakOnce();
        });
    },
    [getOrCreateAudio, speakAnnouncement],
  );

  useEffect(() => {
    getOrCreateAudio();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    const unlockAudio = () => {
      unlockSpeechSynthesis();

      const audio = getOrCreateAudio();
      if (!audio || audioUnlockedRef.current) {
        return;
      }

      if (pendingPlayRef.current) {
        playNotificationSound(pendingAnnouncementRef.current);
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

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === "visible" &&
        "speechSynthesis" in window &&
        window.speechSynthesis.paused
      ) {
        window.speechSynthesis.resume();
      }
    };

    const speechKeepAliveTimer = window.setInterval(() => {
      if ("speechSynthesis" in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 10000);

    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(speechKeepAliveTimer);
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [getOrCreateAudio, playNotificationSound, unlockSpeechSynthesis]);

  const triggerTokenCall = useCallback(
    (tokenId: string, announcement?: TokenAnnouncement) => {
      lastTriggeredAtRef.current.set(tokenId, Date.now());

      const matchedRow = rowsRef.current.find((row) => row.id === tokenId);
      const fallbackLocation =
        matchedRow?.doctor === "Vital Counter" && matchedRow.room
          ? `${matchedRow.room}, Vital Counter`
          : matchedRow?.room || matchedRow?.counter;
      const resolvedAnnouncement: TokenAnnouncement = {
        tokenNumber: announcement?.tokenNumber ?? matchedRow?.tokenNumber,
        location: announcement?.location?.trim() || fallbackLocation,
      };

      playNotificationSound(buildAnnouncementText(resolvedAnnouncement));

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
      if (speakDelayTimerRef.current !== null) {
        window.clearTimeout(speakDelayTimerRef.current);
        speakDelayTimerRef.current = null;
      }
      if (audioFallbackTimerRef.current !== null) {
        window.clearTimeout(audioFallbackTimerRef.current);
        audioFallbackTimerRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current = null;
      }
      activeUtteranceRef.current = null;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    highlightedTokenIds,
    triggerTokenCall,
  };
}
