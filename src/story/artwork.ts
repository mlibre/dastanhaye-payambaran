import ch01 from '../assets/images/ch01_cradle_covered_1797892883081.jpg';
import ch02 from '../assets/images/ch02_sanctum_garden.jpg';
import ch02Intro from '../assets/images/ch02_intro_twilight.jpg';
import ch03 from '../assets/images/ch03_annunciation_covered_1797892883678.jpg';
import ch04 from '../assets/images/ch04_oasis_covered_v2_1797892900404.jpg';
import ch05 from '../assets/images/ch05_cradle_covered_1797892886429.jpg';
import ch06 from '../assets/images/ch06_prophetic_teaching_1797881573793.jpg';
import ch07 from '../assets/images/ch07_clay_bird_miracle_1797881593895.jpg';
import ch08 from '../assets/images/ch08_disciples_covered_1798023688727.jpg';
import ch09 from '../assets/images/ch09_heavenly_table_1797881596841.jpg';
import ch10 from '../assets/images/ch10_peaceful_ascension_1797881596111.jpg';
import ch11 from '../assets/images/ch11_lasting_memories_1797881598595.jpg';

import yNinevehMorning from '../assets/images/yunus_nineveh_morning_1798489193497.jpg';
import yNinevehTwilight from '../assets/images/yunus_y1_nineveh_1798487745570.jpg';
import yDistantHearts from '../assets/images/yunus_distant_hearts_1798489193719.jpg';
import yLeavingRoad from '../assets/images/yunus_leaving_road_1798489195006.jpg';
import yRepentance from '../assets/images/yunus_nineveh_repentance_v2_1798489208387.jpg';
import yShipStorm from '../assets/images/yunus_y6_ship_original_style_1798612992245.jpg';
import yWhalePrayer from '../assets/images/yunus_y3_whale_prayer_1798487746634.jpg';
import yDawnShore from '../assets/images/yunus_y4_dawn_shore_1798487747382.jpg';
import yGourdShade from '../assets/images/yunus_y5_gourd_shade_1798487749774.jpg';
import yReturnNineveh from '../assets/images/yunus_y6_return_nineveh_1798487747982.jpg';

import nAncientDawn from '../assets/images/nooh_n1_fullbleed_1798713111245.jpg';
import nPatientCalling from '../assets/images/nooh_n2_covered_v2_1798713112723.jpg';
import nSmallGroup from '../assets/images/nooh_n3_covered_v2_1798713111716.jpg';
import nDivineCommand from '../assets/images/nooh_n4_tall_1798715299444.jpg';
import nBuildingArk from '../assets/images/nooh_n5_building_ark_1798713094585.jpg';
import nBoardingAnimals from '../assets/images/nooh_n6_camel_pair_1798714362771.jpg';
import nSonFarHill from '../assets/images/nooh_n7_ark_scale_1798715318758.jpg';
import nArkWaves from '../assets/images/nooh_n8_ark_waves_1798713113873.jpg';
import nMountJudi from '../assets/images/nooh_n9_clean_1798713156144.jpg';
import nNewEarth from '../assets/images/nooh_n10_covered_family_1798716266646.jpg';

/**
 * Story card cover artwork shown on the library screen.
 */
export const STORY_COVER_IMAGE: string = ch01;
export const YOUNUS_COVER_IMAGE: string = yWhalePrayer;
export const NOOH_COVER_IMAGE: string = nArkWaves;

/**
 * Static ES imports for all bespoke hand-painted chapter illustrations
 * across all stories (Isa s1-s11, Yunus y1-y10, and Nuh n1-n10).
 * Bundled reliably by Vite for both development and production builds.
 */
export const CHAPTER_ARTWORK: Record<string, string> = {
  s1: ch02Intro,
  s2: ch02,
  s3: ch03,
  s4: ch04,
  s5: ch05,
  s6: ch06,
  s7: ch07,
  s8: ch08,
  s9: ch09,
  s10: ch10,
  s11: ch11,
  y1: yNinevehMorning,
  y2: yNinevehTwilight,
  y3: yDistantHearts,
  y4: yLeavingRoad,
  y5: yRepentance,
  y6: yShipStorm,
  y7: yWhalePrayer,
  y8: yDawnShore,
  y9: yGourdShade,
  y10: yReturnNineveh,
  n1: nAncientDawn,
  n2: nPatientCalling,
  n3: nSmallGroup,
  n4: nDivineCommand,
  n5: nBuildingArk,
  n6: nBoardingAnimals,
  n7: nSonFarHill,
  n8: nArkWaves,
  n9: nMountJudi,
  n10: nNewEarth,
};

/**
 * Persistent decoded image cache so preloaded paintings are never evicted
 * before the player renders them — making story opening instant with zero flicker.
 */
const decodedCache = new Map<string, HTMLImageElement>();

export function preloadImageUrl(url: string | undefined): void {
  if (!url || typeof window === 'undefined' || decodedCache.has(url)) return;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  decodedCache.set(url, img);
  void img.decode?.().catch(() => {});
}

export function preloadChapterArtwork(chapterId: string): void {
  preloadImageUrl(CHAPTER_ARTWORK[chapterId]);
}

export function preloadStoryArtworkBatch(chapterIds: string[], limit?: number): void {
  const list = typeof limit === 'number' ? chapterIds.slice(0, limit) : chapterIds;
  for (const id of list) {
    preloadChapterArtwork(id);
  }
}

export function preloadStoryArtworkIdle(chapterIds: string[]): void {
  if (typeof window === 'undefined') return;
  const run = () => {
    for (const id of chapterIds) {
      preloadChapterArtwork(id);
    }
  };
  const win = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  };
  if (typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(run, { timeout: 1500 });
  } else {
    window.setTimeout(run, 180);
  }
}
