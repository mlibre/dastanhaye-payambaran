import { useCallback, useEffect, useRef, useState } from 'react';
import { CinemaOverlay } from './components/CinemaOverlay.tsx';
import { StorybookFilm } from './components/StorybookFilm.tsx';
import { StoryLibrary } from './components/StoryLibrary.tsx';
import {
  CHAPTER_ARTWORK,
  preloadChapterArtwork,
  preloadStoryArtworkBatch,
  preloadStoryArtworkIdle,
} from './story/artwork.ts';
import { getChaptersForStory, getStoryById, STORIES } from './story/catalog.ts';
import {
  loadStoryProgress,
  pickFeaturedStoryId,
  recordFeaturedShown,
  recordStoryCompleted,
  recordStoryOpened,
} from './story/progress.ts';
import {
  DEFAULT_VOICE_ID,
  NarratorStatus,
  StorybookNarrator,
  VoiceId,
} from './story/narrator.ts';

interface StorybookDebugApi {
  getState: () => {
    view: 'library' | 'player';
    storyId: string;
    chapterIndex: number;
    chapterId: string;
    chapterCount: number;
    progress: number;
    hasStarted: boolean;
    hasEnded: boolean;
    isPlaying: boolean;
    narratorEnabled: boolean;
    narratorStatus: NarratorStatus;
    voiceId: VoiceId;
    uiVisible: boolean;
    showDrawer: boolean;
  };
  openStory: (storyId: string) => void;
  goToLibrary: () => void;
  startFilm: () => void;
  goToChapter: (index: number) => void;
  setPlaying: (playing: boolean) => void;
  setProgress: (progress: number) => void;
  setShowDrawer: (open: boolean) => void;
}

declare global {
  interface Window {
    __storybookFilm?: StorybookDebugApi;
  }
}

const CHAPTER_GAP_MS = 1000;

export default function App() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const narratorRef = useRef<StorybookNarrator | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const chapterGapTimerRef = useRef<number | null>(null);

  const readyStoryIds = STORIES.filter((s) => s.status === 'ready').map((s) => s.id);
  const [view, setView] = useState<'library' | 'player'>('library');
  const [featuredStoryId, setFeaturedStoryId] = useState<string>(() => {
    const initial = pickFeaturedStoryId(readyStoryIds, loadStoryProgress());
    if (initial) recordFeaturedShown(initial);
    return initial;
  });
  const [completedStoryIds, setCompletedStoryIds] = useState<string[]>(
    () => loadStoryProgress().completedStoryIds,
  );
  const [activeStoryId, setActiveStoryId] = useState<string>(() => featuredStoryId || 'isa');
  const [chapterIndex, setChapterIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [hasStarted, setHasStarted] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [narratorEnabled, setNarratorEnabled] = useState(true);
  const voiceId: VoiceId = DEFAULT_VOICE_ID;
  const [narratorStatus, setNarratorStatus] = useState<NarratorStatus>('idle');
  const [narratorError, setNarratorError] = useState<string | null>(null);
  const [uiVisible, setUiVisible] = useState(true);
  const [showDrawer, setShowDrawer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeStory = getStoryById(activeStoryId);
  const activeChapters = getChaptersForStory(activeStoryId);
  const chapter = activeChapters[chapterIndex] ?? activeChapters[0];
  const effectiveDuration = narratorEnabled && audioDuration > 4 ? audioDuration : chapter.duration;

  const activeStoryIdRef = useRef(activeStoryId);
  const activeChaptersRef = useRef(activeChapters);
  const isPlayingRef = useRef(isPlaying);
  const chapterIndexRef = useRef(chapterIndex);
  const narratorEnabledRef = useRef(narratorEnabled);
  const narratorStatusRef = useRef(narratorStatus);
  const hasStartedRef = useRef(hasStarted);
  const effectiveDurationRef = useRef(effectiveDuration);
  const progressRef = useRef(progress);
  const showDrawerRef = useRef(showDrawer);

  activeStoryIdRef.current = activeStoryId;
  activeChaptersRef.current = activeChapters;
  isPlayingRef.current = isPlaying;
  chapterIndexRef.current = chapterIndex;
  narratorEnabledRef.current = narratorEnabled;
  narratorStatusRef.current = narratorStatus;
  hasStartedRef.current = hasStarted;
  effectiveDurationRef.current = effectiveDuration;
  progressRef.current = progress;
  showDrawerRef.current = showDrawer;

  // Preload next chapter image & narrator MP3 quietly for seamless cinema transitions
  const preloadNext = useCallback((currentIdx: number) => {
    const next = activeChaptersRef.current[currentIdx + 1];
    if (!next) return;
    preloadChapterArtwork(next.id);
    narratorRef.current?.preload(next.id);
  }, []);

  const clearChapterGap = useCallback(() => {
    if (chapterGapTimerRef.current !== null) {
      window.clearTimeout(chapterGapTimerRef.current);
      chapterGapTimerRef.current = null;
    }
  }, []);

  const advanceToChapter = useCallback(
    (nextIdx: number, autoPlay = true) => {
      clearChapterGap();
      const chapters = activeChaptersRef.current;
      const clamped = Math.max(0, Math.min(chapters.length - 1, nextIdx));
      const target = chapters[clamped];
      chapterIndexRef.current = clamped;
      progressRef.current = 0;
      isPlayingRef.current = autoPlay;
      hasStartedRef.current = true;
      setChapterIndex(clamped);
      setProgress(0);
      setAudioDuration(0);
      setHasEnded(false);
      setNarratorError(null);
      setIsPlaying(autoPlay);
      setHasStarted(true);

      if (autoPlay) {
        if (narratorEnabledRef.current) {
          void narratorRef.current?.playChapter(target.id, 0);
        } else {
          narratorRef.current?.stop();
        }
      } else {
        narratorRef.current?.stop();
        setUiVisible(true);
      }
      preloadNext(clamped);
    },
    [clearChapterGap, preloadNext],
  );

  // Brief calm rest before auto-advancing so the next chapter never startles the listener
  const scheduleNextChapter = useCallback(
    (nextIdx: number) => {
      clearChapterGap();
      progressRef.current = 1;
      setProgress(1);
      chapterGapTimerRef.current = window.setTimeout(() => {
        chapterGapTimerRef.current = null;
        if (!isPlayingRef.current || !hasStartedRef.current) return;
        advanceToChapter(nextIdx, true);
      }, CHAPTER_GAP_MS);
    },
    [advanceToChapter, clearChapterGap],
  );

  // Initialize narrator engine once
  useEffect(() => {
    const narrator = new StorybookNarrator({
      onStatusChange: (status, error) => {
        setNarratorStatus(status);
        setNarratorError(error ?? null);
      },
      onProgress: (cur, dur) => {
        if (dur > 0) {
          setAudioDuration(dur);
        }
        if (narratorEnabledRef.current && isPlayingRef.current && dur > 0) {
          const p = Math.max(0, Math.min(1, cur / dur));
          progressRef.current = p;
          setProgress(p);
        }
      },
      onEnded: () => {
        if (!narratorEnabledRef.current || !isPlayingRef.current) return;
        const idx = chapterIndexRef.current;
        if (idx < activeChaptersRef.current.length - 1) {
          scheduleNextChapter(idx + 1);
        } else {
          const updated = recordStoryCompleted(activeStoryIdRef.current);
          setCompletedStoryIds(updated.completedStoryIds);
          progressRef.current = 1;
          isPlayingRef.current = false;
          setProgress(1);
          setIsPlaying(false);
          setHasEnded(true);
          setUiVisible(true);
        }
      },
      onUnexpectedPause: () => {
        if (!narratorEnabledRef.current) return;
        isPlayingRef.current = false;
        setIsPlaying(false);
        setUiVisible(true);
      },
    }, 'isa', DEFAULT_VOICE_ID);
    narratorRef.current = narrator;

    // Quietly preload opening image in background
    const preload1 = new Image();
    preload1.src = CHAPTER_ARTWORK[getChaptersForStory('isa')[0].id];

    return () => {
      clearChapterGap();
      narrator.dispose();
      narratorRef.current = null;
    };
  }, [clearChapterGap, scheduleNextChapter]);

  // Smooth cinema clock: updates progress smoothly at ~10Hz while CSS GPU
  // compositing interpolates Ken Burns pan/zoom seamlessly at 60fps.
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let lastCommit = 0;

    const commitProgress = (p: number, force = false) => {
      const clamped = Math.max(0, Math.min(1, p));
      progressRef.current = clamped;
      const now = performance.now();
      if (force || now - lastCommit >= 100) {
        lastCommit = now;
        setProgress(clamped);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000));
      last = now;

      if (isPlayingRef.current && hasStartedRef.current) {
        if (narratorEnabledRef.current) {
          if (narratorStatusRef.current === 'playing') {
            const dur = narratorRef.current?.getDuration() || effectiveDurationRef.current;
            if (dur > 0) {
              commitProgress((narratorRef.current?.getCurrentTime() || 0) / dur);
            }
          }
          // When loading or errored, hold the progress bar strictly still until real audio plays.
        } else {
          const dur = Math.max(10, chapter.duration);
          const next = progressRef.current + dt / dur;
          if (next >= 1) {
            if (chapterIndexRef.current < activeChaptersRef.current.length - 1) {
              if (chapterGapTimerRef.current === null) {
                commitProgress(1, true);
                scheduleNextChapter(chapterIndexRef.current + 1);
              }
            } else {
              const updated = recordStoryCompleted(activeStoryIdRef.current);
              setCompletedStoryIds(updated.completedStoryIds);
              commitProgress(1, true);
              setIsPlaying(false);
              setHasEnded(true);
            }
          } else {
            commitProgress(next);
          }
        }
      } else if (!hasStartedRef.current) {
        // Gentle living breathing motion on opening title screen (~6Hz commit, GPU eased)
        if (now - lastCommit >= 180) {
          const t = now * 0.00018;
          commitProgress((Math.sin(t) + 1) * 0.25, true);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [chapter.duration, scheduleNextChapter]);

  // Show controls briefly on mouse movement, auto-hide during serene playback
  const wakeControls = useCallback(() => {
    setUiVisible(true);
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
    }
    idleTimerRef.current = window.setTimeout(() => {
      if (isPlayingRef.current && hasStartedRef.current) {
        setUiVisible(false);
      }
    }, 3600);
  }, []);

  useEffect(() => {
    const onMove = () => wakeControls();
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [wakeControls]);

  const handleStart = useCallback(() => {
    const idx = chapterIndexRef.current;
    hasStartedRef.current = true;
    isPlayingRef.current = true;
    progressRef.current = 0;
    setHasStarted(true);
    setHasEnded(false);
    setIsPlaying(true);
    setProgress(0);
    setNarratorError(null);
    wakeControls();
    if (narratorEnabledRef.current) {
      void narratorRef.current?.playChapter(activeChaptersRef.current[idx].id, 0);
    }
    preloadNext(idx);
  }, [preloadNext, wakeControls]);

  const handleTogglePlay = useCallback(() => {
    if (hasEnded) {
      advanceToChapter(0, true);
      return;
    }
    if (!hasStartedRef.current) {
      handleStart();
      return;
    }
    const next = !isPlayingRef.current;
    isPlayingRef.current = next;
    setIsPlaying(next);
    if (next) {
      setNarratorError(null);
      wakeControls();
      if (narratorEnabledRef.current) {
        const ch = activeChaptersRef.current[chapterIndexRef.current];
        const startAt = progressRef.current * effectiveDurationRef.current;
        narratorRef.current?.resume(ch.id, startAt);
      }
    } else {
      clearChapterGap();
      narratorRef.current?.pause();
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      setUiVisible(true);
    }
  }, [advanceToChapter, clearChapterGap, handleStart, hasEnded, wakeControls]);

  const handleSeek = useCallback(
    (nextProgress: number) => {
      clearChapterGap();
      const clamped = Math.max(0, Math.min(1, nextProgress));
      progressRef.current = clamped;
      setProgress(clamped);
      setHasEnded(false);
      if (narratorEnabledRef.current && effectiveDurationRef.current > 0) {
        const targetSec = clamped * effectiveDurationRef.current;
        if (isPlayingRef.current) {
          void narratorRef.current?.playChapter(chapter.id, targetSec);
        } else {
          narratorRef.current?.seekTo(chapter.id, targetSec);
        }
      }
    },
    [chapter.id, clearChapterGap],
  );

  const handleToggleNarrator = useCallback(() => {
    clearChapterGap();
    const next = !narratorEnabledRef.current;
    narratorEnabledRef.current = next;
    setNarratorEnabled(next);
    narratorRef.current?.setMuted(!next);
    if (next && isPlayingRef.current && hasStartedRef.current) {
      void narratorRef.current?.playChapter(
        activeChaptersRef.current[chapterIndexRef.current].id,
        progressRef.current * effectiveDurationRef.current,
      );
    } else if (!next) {
      narratorRef.current?.pause();
    }
  }, [clearChapterGap]);

  const returnToLibraryState = useCallback(() => {
    clearChapterGap();
    narratorRef.current?.stop();
    isPlayingRef.current = false;
    hasStartedRef.current = false;
    setIsPlaying(false);
    setHasStarted(false);
    setHasEnded(false);
    setShowDrawer(false);
    const state = loadStoryProgress();
    const ids = STORIES.filter((s) => s.status === 'ready').map((s) => s.id);
    const nextFeatured = pickFeaturedStoryId(ids, state);
    if (nextFeatured) {
      recordFeaturedShown(nextFeatured);
      setFeaturedStoryId(nextFeatured);
    }
    setCompletedStoryIds(state.completedStoryIds);
    setView('library');
  }, [clearChapterGap]);

  const handleOpenStory = useCallback((storyId: string) => {
    clearChapterGap();
    const story = getStoryById(storyId);
    if (story.id !== storyId || story.status !== 'ready') return;
    const chapters = getChaptersForStory(storyId);
    const chapterIds = chapters.map((ch) => ch.id);
    preloadStoryArtworkBatch(chapterIds, 2);
    preloadStoryArtworkIdle(chapterIds);
    recordStoryOpened(storyId);
    if (window.history.state?.screen !== 'player' && window.history.state?.screen !== 'drawer') {
      window.history.pushState({ screen: 'player', storyId }, '');
    } else {
      window.history.replaceState({ ...window.history.state, screen: 'player', storyId }, '');
    }
    activeStoryIdRef.current = storyId;
    activeChaptersRef.current = chapters;
    chapterIndexRef.current = 0;
    progressRef.current = 0;
    hasStartedRef.current = false;
    isPlayingRef.current = false;
    setActiveStoryId(storyId);
    setView('player');
    setChapterIndex(0);
    setProgress(0);
    setAudioDuration(0);
    setHasStarted(false);
    setHasEnded(false);
    setIsPlaying(false);
    setShowDrawer(false);
    setNarratorError(null);
    setUiVisible(true);
    narratorRef.current?.setStory(storyId);
  }, []);

  const handleBackToLibrary = useCallback(() => {
    const screen = window.history.state?.screen;
    if (screen === 'drawer') {
      window.history.go(-2);
    } else if (screen === 'player') {
      window.history.back();
    } else {
      returnToLibraryState();
    }
  }, [returnToLibraryState]);

  const handleToggleDrawer = useCallback(() => {
    if (!showDrawerRef.current) {
      if (window.history.state?.screen !== 'drawer') {
        window.history.pushState({ screen: 'drawer' }, '');
      }
      setShowDrawer(true);
      return;
    }
    if (window.history.state?.screen === 'drawer') {
      window.history.back();
    } else {
      setShowDrawer(false);
    }
  }, []);

  const handleSelectChapter = useCallback(
    (idx: number) => {
      if (window.history.state?.screen === 'drawer') {
        window.history.replaceState({ screen: 'player' }, '');
      }
      setShowDrawer(false);
      advanceToChapter(idx, true);
    },
    [advanceToChapter],
  );

  // Sync browser/Android hardware Back presses with in-app navigation stack
  useEffect(() => {
    if (!window.history.state?.screen) {
      window.history.replaceState({ screen: 'library' }, '');
    }
    const onPopState = (e: PopStateEvent) => {
      const state = (e.state as { screen?: string; storyId?: string } | null) ?? {};
      const screen = state.screen ?? 'library';
      if (state.storyId && getStoryById(state.storyId).status === 'ready') {
        activeStoryIdRef.current = state.storyId;
        activeChaptersRef.current = getChaptersForStory(state.storyId);
        setActiveStoryId(state.storyId);
        narratorRef.current?.setStory(state.storyId);
      }
      if (screen === 'library' || screen === 'settings' || screen === 'sources') {
        returnToLibraryState();
      } else if (screen === 'player') {
        setView('player');
        setShowDrawer(false);
      } else if (screen === 'drawer') {
        setView('player');
        setShowDrawer(true);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [returnToLibraryState]);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      void rootRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Keyboard shortcuts for parents/desktop viewing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight') {
        if (chapterIndexRef.current < activeChaptersRef.current.length - 1) {
          advanceToChapter(chapterIndexRef.current + 1, isPlayingRef.current);
        }
      } else if (e.key === 'ArrowLeft') {
        if (chapterIndexRef.current > 0) {
          advanceToChapter(chapterIndexRef.current - 1, isPlayingRef.current);
        }
      } else if (e.key.toLowerCase() === 'h') {
        setUiVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [advanceToChapter, handleTogglePlay]);

  // Verification hook for automated browser inspection
  useEffect(() => {
    window.__storybookFilm = {
      getState: () => ({
        view,
        storyId: activeStoryId,
        chapterIndex,
        chapterId: chapter.id,
        chapterCount: activeChapters.length,
        progress,
        hasStarted,
        hasEnded,
        isPlaying,
        narratorEnabled,
        narratorStatus,
        voiceId,
        uiVisible,
        showDrawer,
      }),
      openStory: handleOpenStory,
      goToLibrary: handleBackToLibrary,
      startFilm: () => {
        setView('player');
        handleStart();
      },
      goToChapter: (idx: number) => {
        setView('player');
        advanceToChapter(idx, false);
      },
      setPlaying: (playing: boolean) => setIsPlaying(playing),
      setProgress: (p: number) => {
        const clamped = Math.max(0, Math.min(1, p));
        progressRef.current = clamped;
        setProgress(clamped);
      },
      setShowDrawer: (open: boolean) => setShowDrawer(open),
    };
    return () => {
      delete window.__storybookFilm;
    };
  }, [
    activeChapters.length,
    activeStoryId,
    advanceToChapter,
    chapter.id,
    chapterIndex,
    handleBackToLibrary,
    handleOpenStory,
    handleStart,
    hasEnded,
    hasStarted,
    isPlaying,
    narratorEnabled,
    narratorStatus,
    progress,
    showDrawer,
    uiVisible,
    view,
    voiceId,
  ]);

  if (view === 'library') {
    return (
      <StoryLibrary
        featuredStoryId={featuredStoryId}
        completedStoryIds={completedStoryIds}
        onSelectStory={handleOpenStory}
      />
    );
  }

  return (
    <div
      ref={rootRef}
      dir="rtl"
      className="relative h-screen w-screen overflow-hidden bg-[#07050a] font-persian"
    >
      <StorybookFilm
        chapter={chapter}
        progress={progress}
        isPlaying={isPlaying}
        onCanvasClick={() => {
          if (hasStarted && !showDrawer) {
            wakeControls();
          }
        }}
      />

      <CinemaOverlay
        story={activeStory}
        chapters={activeChapters}
        chapter={chapter}
        chapterIndex={chapterIndex}
        progress={progress}
        effectiveDuration={effectiveDuration}
        hasStarted={hasStarted}
        hasEnded={hasEnded}
        isPlaying={isPlaying}
        uiVisible={uiVisible}
        showDrawer={showDrawer}
        isFullscreen={isFullscreen}
        narratorEnabled={narratorEnabled}
        narratorStatus={narratorStatus}
        narratorError={narratorError}
        onStart={handleStart}
        onReplay={() => advanceToChapter(0, true)}
        onTogglePlay={handleTogglePlay}
        onPrev={() => advanceToChapter(chapterIndex - 1, true)}
        onNext={() => advanceToChapter(chapterIndex + 1, true)}
        onSelectChapter={handleSelectChapter}
        onSeek={handleSeek}
        onToggleNarrator={handleToggleNarrator}
        onToggleDrawer={handleToggleDrawer}
        onToggleFullscreen={handleToggleFullscreen}
        onRetryNarrator={() => {
          isPlayingRef.current = true;
          setIsPlaying(true);
          setNarratorError(null);
          void narratorRef.current?.playChapter(chapter.id, progressRef.current * effectiveDurationRef.current);
        }}
        onBackToLibrary={handleBackToLibrary}
      />
    </div>
  );
}
