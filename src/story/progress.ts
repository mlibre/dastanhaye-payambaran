/**
 * Pure localStorage-backed story progress tracking & smart featured story picker.
 * Keeps no DOM imports inside pickFeaturedStoryId so node:test can verify logic directly.
 */

export interface StoryProgressState {
  lastOpenedStoryId: string | null;
  completedStoryIds: string[];
  lastFeaturedStoryId: string | null;
}

export const STORY_PROGRESS_STORAGE_KEY = 'prophets_story_progress_v1';

export function emptyStoryProgress(): StoryProgressState {
  return {
    lastOpenedStoryId: null,
    completedStoryIds: [],
    lastFeaturedStoryId: null,
  };
}

/**
 * Picks which ready story to showcase in the single wide hero card on the home screen:
 * 1. If the user's last opened story is ready and NOT yet completed, keep showing it so they can resume.
 * 2. Otherwise, show one of the ready stories they have NOT completed yet (rotating past lastFeaturedStoryId).
 * 3. If all ready stories are completed, rotate across all ready stories past lastFeaturedStoryId.
 */
export function pickFeaturedStoryId(
  readyStoryIds: string[],
  state: StoryProgressState,
): string {
  if (readyStoryIds.length === 0) return '';

  const completedSet = new Set(state.completedStoryIds);

  if (
    state.lastOpenedStoryId &&
    readyStoryIds.includes(state.lastOpenedStoryId) &&
    !completedSet.has(state.lastOpenedStoryId)
  ) {
    return state.lastOpenedStoryId;
  }

  const unseen = readyStoryIds.filter((id) => !completedSet.has(id));
  const pool = unseen.length > 0 ? unseen : readyStoryIds;

  if (pool.length === 1) {
    return pool[0];
  }

  if (state.lastFeaturedStoryId) {
    const prevIdx = pool.indexOf(state.lastFeaturedStoryId);
    if (prevIdx !== -1) {
      return pool[(prevIdx + 1) % pool.length];
    }
  }

  return pool[0];
}

export function loadStoryProgress(): StoryProgressState {
  if (typeof window === 'undefined') return emptyStoryProgress();
  try {
    const raw = window.localStorage.getItem(STORY_PROGRESS_STORAGE_KEY);
    if (!raw) return emptyStoryProgress();
    const parsed = JSON.parse(raw) as Partial<StoryProgressState>;
    return {
      lastOpenedStoryId:
        typeof parsed.lastOpenedStoryId === 'string' ? parsed.lastOpenedStoryId : null,
      completedStoryIds: Array.isArray(parsed.completedStoryIds)
        ? parsed.completedStoryIds.filter((id): id is string => typeof id === 'string')
        : [],
      lastFeaturedStoryId:
        typeof parsed.lastFeaturedStoryId === 'string' ? parsed.lastFeaturedStoryId : null,
    };
  } catch {
    return emptyStoryProgress();
  }
}

export function saveStoryProgress(state: StoryProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORY_PROGRESS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function recordStoryOpened(storyId: string): StoryProgressState {
  const state = loadStoryProgress();
  const next: StoryProgressState = {
    ...state,
    lastOpenedStoryId: storyId,
    lastFeaturedStoryId: storyId,
  };
  saveStoryProgress(next);
  return next;
}

export function recordStoryCompleted(storyId: string): StoryProgressState {
  const state = loadStoryProgress();
  const completed = state.completedStoryIds.includes(storyId)
    ? state.completedStoryIds
    : [...state.completedStoryIds, storyId];
  const next: StoryProgressState = {
    ...state,
    completedStoryIds: completed,
  };
  saveStoryProgress(next);
  return next;
}

export function recordFeaturedShown(storyId: string): StoryProgressState {
  const state = loadStoryProgress();
  if (state.lastFeaturedStoryId === storyId) return state;
  const next: StoryProgressState = {
    ...state,
    lastFeaturedStoryId: storyId,
  };
  saveStoryProgress(next);
  return next;
}
