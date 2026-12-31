import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CHAPTERS,
  STORY_DURATION_SEC,
  evaluateShotFrame,
  findChapterAtTime,
  getCaptionForChapter,
} from './chapters.ts';
import {
  YOUNUS_CHAPTERS,
  YOUNUS_DURATION_SEC,
  findYounusChapterAtTime,
} from './younus.ts';
import {
  NOOH_CHAPTERS,
  NOOH_DURATION_SEC,
  findNoohChapterAtTime,
} from './nooh.ts';

test('chapters form a contiguous 0..334s timeline with unique IDs', () => {
  assert.equal(CHAPTERS.length, 11);
  assert.equal(CHAPTERS[0].start, 0);
  assert.equal(CHAPTERS[0].id, 's1');
  assert.equal(CHAPTERS[1].id, 's2');
  assert.equal(CHAPTERS[CHAPTERS.length - 1].end, STORY_DURATION_SEC);

  const ids = new Set<string>();
  for (let i = 0; i < CHAPTERS.length; i++) {
    const ch = CHAPTERS[i];
    assert.equal(ch.index, i);
    assert.equal(ids.has(ch.id), false);
    ids.add(ch.id);
    assert.equal(ch.duration, ch.end - ch.start);
    assert.ok(ch.duration > 0);
    if (i > 0) {
      assert.equal(ch.start, CHAPTERS[i - 1].end, `gap between ${CHAPTERS[i - 1].id} and ${ch.id}`);
    }
  }
});

test('findChapterAtTime maps boundary timestamps accurately', () => {
  assert.equal(findChapterAtTime(0).chapter.id, 's1');
  assert.equal(findChapterAtTime(23.99).chapter.id, 's1');
  assert.equal(findChapterAtTime(24).chapter.id, 's2');
  assert.equal(findChapterAtTime(49.99).chapter.id, 's2');
  assert.equal(findChapterAtTime(50).chapter.id, 's3');
  assert.equal(findChapterAtTime(334).chapter.id, 's11');
  assert.equal(findChapterAtTime(-5).chapter.id, 's1');
});

test('getCaptionForChapter selects active caption cue cleanly', () => {
  const s5 = CHAPTERS[4];
  assert.ok(getCaptionForChapter(s5, 0).includes('شهر برگشت'));
  assert.ok(getCaptionForChapter(s5, 13).includes('إِنِّي عَبْدُ اللَّهِ'));
  assert.ok(getCaptionForChapter(s5, 28).includes('وَبَرّاً'));
});

test('religious fidelity copy guards: no fixed disciple count or cross references in captions or narration', () => {
  for (const ch of CHAPTERS) {
    const blob = [
      ch.titleFa,
      ch.subtitleFa,
      ch.arabicPhrase,
      ch.arabicMeaningFa,
      ch.narrationFa,
      ch.narrationTtsFa,
      ...ch.captions.map((c) => c.text),
    ].join(' ');
    assert.equal(/دوازده|۱۲|صلیب/.test(blob), false, `unexpected restricted wording in ${ch.id}`);
  }
});

test('narrationTtsFa includes Persian/Arabic diacritics on all chapters and disambiguates homographs', () => {
  const harakatRe = /[\u064e\u064f\u0650\u0651\u0652]/;
  for (const ch of CHAPTERS) {
    assert.ok(ch.narrationTtsFa.length > 40, `missing narrationTtsFa in ${ch.id}`);
    assert.ok(harakatRe.test(ch.narrationTtsFa), `missing diacritics in ${ch.id}`);
  }
  assert.ok(CHAPTERS[0].narrationTtsFa.includes('عیسی پِسَرِ مَرْیَم'));
  assert.ok(CHAPTERS[0].narrationTtsFa.includes('بَیْتُ‌الْمُقَدَّس'));
  assert.ok(CHAPTERS[0].narrationTtsFa.includes('حَنِّه'));
  assert.ok(!CHAPTERS[0].narrationFa.includes('زکریا'), 's1 should introduce Maryam before Zakariya appears in s2');
  assert.ok(CHAPTERS[1].narrationTtsFa.includes('زَکَرِیّا'));
  assert.ok(CHAPTERS[1].narrationTtsFa.includes('پَیامْبَرِ خُدا و اَز نَزْدیکانَش بود'));
  assert.ok(!CHAPTERS[1].narrationFa.includes('شوهرخاله'), 's2 should use simpler wording than شوهرخاله');
  assert.ok(CHAPTERS[1].narrationTtsFa.includes('غِیْرِفَصْل'));
  assert.ok(CHAPTERS[10].narrationTtsFa.includes('عیسی پِسَرِ مَرْیَم'));
  assert.ok(CHAPTERS[2].narrationTtsFa.includes('پُرْسِتارِه'));
  assert.ok(CHAPTERS[6].narrationTtsFa.includes('گِلِ نَرْم'));
  assert.ok(CHAPTERS[6].narrationTtsFa.includes('پَر می‌کِشید'));
  assert.ok(CHAPTERS[8].narrationTtsFa.includes('سُفْرِه‌ای'));
  assert.ok(CHAPTERS[9].narrationTtsFa.includes('بالا بُرْد'));
  assert.ok(CHAPTERS[10].narrationTtsFa.includes('مِهْرِ'));
  assert.ok(CHAPTERS[10].narrationTtsFa.includes('پَرَنْدِهٔ کوچولویِ گِلی'));
  assert.ok(CHAPTERS[10].narrationTtsFa.includes('شَبِ شُما بِخَیْر و پُرْ اَز آرامِش'));
  for (const ch of CHAPTERS) {
    assert.equal(/بْنِ مَرْیَم|بن مریم/.test(ch.narrationTtsFa), false, `found بن مریم in ${ch.id}`);
    assert.equal(
      /دنباله‌دار|دُنْبالِه‌دار/.test(ch.narrationFa + ' ' + ch.narrationTtsFa),
      false,
      `found literal دنباله‌دار in ${ch.id}`,
    );
    assert.equal(
      /یادت هست اول|اولِ قصه چه|درست مثل اولِ قصه|برگردیم به سال‌ها قبل|همان شبی که اول/.test(
        ch.subtitleFa + ' ' + ch.narrationFa + ' ' + ch.captions.map((c) => c.text).join(' '),
      ),
      false,
      `found flash-forward/flashback wording in ${ch.id}`,
    );
    assert.equal(
      /(?:^|[\s«(])(?:بِه|به)(?=$|[\s.,!؟؛»)])/.test(ch.narrationTtsFa),
      false,
      `found standalone بِه/به in ${ch.id} narrationTtsFa (use بِ instead)`,
    );
  }
});

test('evaluateShotFrame interpolates smoothly and clamps progress between 0 and 1', () => {
  const ch3 = CHAPTERS[2];
  const atStart = evaluateShotFrame(ch3, 0);
  const atMid = evaluateShotFrame(ch3, 0.5);
  const atEnd = evaluateShotFrame(ch3, 1);
  const underflow = evaluateShotFrame(ch3, -2);
  const overflow = evaluateShotFrame(ch3, 5);

  assert.equal(atStart.scale, ch3.shotStart.scale);
  assert.equal(atStart.x, ch3.shotStart.x);
  assert.equal(atEnd.scale, ch3.shotEnd.scale);
  assert.equal(atEnd.y, ch3.shotEnd.y);
  assert.equal(underflow.scale, atStart.scale);
  assert.equal(overflow.scale, atEnd.scale);
  assert.ok(atMid.scale > atStart.scale && atMid.scale < atEnd.scale);
});

test('younus chapters form a contiguous 0..372s timeline with globally unique IDs', () => {
  assert.equal(YOUNUS_CHAPTERS.length, 10);
  assert.equal(YOUNUS_CHAPTERS[0].start, 0);
  assert.equal(YOUNUS_CHAPTERS[0].id, 'y1');
  assert.equal(YOUNUS_CHAPTERS[YOUNUS_CHAPTERS.length - 1].end, YOUNUS_DURATION_SEC);

  const ids = new Set<string>(CHAPTERS.map((c) => c.id));
  for (let i = 0; i < YOUNUS_CHAPTERS.length; i++) {
    const ch = YOUNUS_CHAPTERS[i];
    assert.equal(ch.index, i);
    assert.equal(ids.has(ch.id), false, `duplicate id ${ch.id}`);
    ids.add(ch.id);
    assert.equal(ch.duration, ch.end - ch.start);
    assert.ok(ch.duration > 0);
    if (i > 0) {
      assert.equal(ch.start, YOUNUS_CHAPTERS[i - 1].end, `gap between ${YOUNUS_CHAPTERS[i - 1].id} and ${ch.id}`);
    }
  }
  assert.equal(findYounusChapterAtTime(0).chapter.id, 'y1');
  assert.equal(findYounusChapterAtTime(YOUNUS_CHAPTERS[0].end - 0.01).chapter.id, 'y1');
  assert.equal(findYounusChapterAtTime(YOUNUS_CHAPTERS[0].end).chapter.id, 'y2');
  assert.equal(findYounusChapterAtTime(YOUNUS_DURATION_SEC).chapter.id, 'y10');
  assert.equal(findYounusChapterAtTime(-2).chapter.id, 'y1');
});

test('younus narrationTtsFa passes diacritics, standalone بِ, homographs, linear chronology, and religious fidelity checks', () => {
  const harakatRe = /[\u064e\u064f\u0650\u0651\u0652]/;
  for (const ch of YOUNUS_CHAPTERS) {
    assert.ok(ch.narrationTtsFa.length > 40, `missing narrationTtsFa in ${ch.id}`);
    assert.ok(harakatRe.test(ch.narrationTtsFa), `missing diacritics in ${ch.id}`);
    assert.equal(
      /(?:^|[\s«(])(?:بِه|به)(?=$|[\s.,!؟؛»)])/.test(ch.narrationTtsFa),
      false,
      `found standalone بِه/به in ${ch.id} narrationTtsFa (use بِ instead)`,
    );
    assert.equal(
      /دنباله‌دار|دُنْبالِه‌دار/.test(ch.narrationFa + ' ' + ch.narrationTtsFa),
      false,
      `found literal دنباله‌دار in ${ch.id}`,
    );
    assert.equal(
      /یادت هست اول|اولِ قصه چه|درست مثل اولِ قصه|برگردیم به سال‌ها قبل/.test(
        ch.subtitleFa + ' ' + ch.narrationFa + ' ' + ch.captions.map((c) => c.text).join(' '),
      ),
      false,
      `found flash-forward/flashback wording in ${ch.id}`,
    );
    assert.equal(
      /صلیب|جسد|قبر|خون/.test(ch.narrationFa + ' ' + ch.narrationTtsFa + ' ' + ch.captions.map((c) => c.text).join(' ')),
      false,
      `found restricted wording in ${ch.id}`,
    );
  }
  assert.ok(YOUNUS_CHAPTERS[0].narrationTtsFa.includes('نِیْنَوا'));
  assert.ok(YOUNUS_CHAPTERS[1].narrationFa.includes('سی و سه سال'));
  assert.ok(YOUNUS_CHAPTERS[3].arabicPhrase.includes('مُغَاضِبًا'));
  assert.ok(YOUNUS_CHAPTERS[4].arabicPhrase.includes('إِلَّا قَوْمَ يُونُسَ'));
  assert.ok(YOUNUS_CHAPTERS[5].narrationTtsFa.includes('قُرْعِه'));
  assert.ok(YOUNUS_CHAPTERS[6].narrationTtsFa.includes('ذُوالنّون'));
  assert.ok(YOUNUS_CHAPTERS[6].narrationTtsFa.includes('لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ'));
  assert.ok(YOUNUS_CHAPTERS[7].narrationTtsFa.includes('فَاسْتَجَبْنَا لَهُ'));
  assert.ok(YOUNUS_CHAPTERS[7].narrationTtsFa.includes('پُرْ اَز شُکْر'));
  assert.ok(YOUNUS_CHAPTERS[8].arabicPhrase.includes('يَقْطِينٍ'));
  assert.ok(YOUNUS_CHAPTERS[9].narrationFa.includes('صد هزار نفر'));
});

test('pickFeaturedStoryId resumes unfinished story and rotates through unseen stories when completed', async () => {
  const { pickFeaturedStoryId } = await import('./progress.ts');
  const ready = ['isa', 'younus'];

  // Fresh user sees first ready story
  assert.equal(
    pickFeaturedStoryId(ready, {
      lastOpenedStoryId: null,
      completedStoryIds: [],
      lastFeaturedStoryId: null,
    }),
    'isa',
  );

  // User started younus and did NOT finish it -> stays on younus
  assert.equal(
    pickFeaturedStoryId(ready, {
      lastOpenedStoryId: 'younus',
      completedStoryIds: [],
      lastFeaturedStoryId: 'younus',
    }),
    'younus',
  );

  // User finished isa -> shows unseen story (younus)
  assert.equal(
    pickFeaturedStoryId(ready, {
      lastOpenedStoryId: 'isa',
      completedStoryIds: ['isa'],
      lastFeaturedStoryId: 'isa',
    }),
    'younus',
  );

  // With 3 ready stories where isa is completed -> rotates between younus and nooh
  assert.equal(
    pickFeaturedStoryId(['isa', 'younus', 'nooh'], {
      lastOpenedStoryId: 'isa',
      completedStoryIds: ['isa'],
      lastFeaturedStoryId: 'younus',
    }),
    'nooh',
  );
  assert.equal(
    pickFeaturedStoryId(['isa', 'younus', 'nooh'], {
      lastOpenedStoryId: 'isa',
      completedStoryIds: ['isa'],
      lastFeaturedStoryId: 'nooh',
    }),
    'younus',
  );

  // When all stories are completed -> rotates past lastFeaturedStoryId
  assert.equal(
    pickFeaturedStoryId(ready, {
      lastOpenedStoryId: 'younus',
      completedStoryIds: ['isa', 'younus'],
      lastFeaturedStoryId: 'younus',
    }),
    'isa',
  );
  assert.equal(
    pickFeaturedStoryId(ready, {
      lastOpenedStoryId: 'isa',
      completedStoryIds: ['isa', 'younus'],
      lastFeaturedStoryId: 'isa',
    }),
    'younus',
  );
});

test('nooh chapters form a contiguous timeline with globally unique IDs', () => {
  assert.equal(NOOH_CHAPTERS.length, 10);
  assert.equal(NOOH_CHAPTERS[0].start, 0);
  assert.equal(NOOH_CHAPTERS[0].id, 'n1');
  assert.equal(NOOH_CHAPTERS[NOOH_CHAPTERS.length - 1].end, NOOH_DURATION_SEC);

  const ids = new Set<string>([
    ...CHAPTERS.map((c) => c.id),
    ...YOUNUS_CHAPTERS.map((c) => c.id),
  ]);
  for (let i = 0; i < NOOH_CHAPTERS.length; i++) {
    const ch = NOOH_CHAPTERS[i];
    assert.equal(ch.index, i);
    assert.equal(ids.has(ch.id), false, `duplicate id ${ch.id}`);
    ids.add(ch.id);
    assert.equal(ch.duration, ch.end - ch.start);
    assert.ok(ch.duration > 0);
    if (i > 0) {
      assert.equal(ch.start, NOOH_CHAPTERS[i - 1].end, `gap between ${NOOH_CHAPTERS[i - 1].id} and ${ch.id}`);
    }
  }
  assert.equal(findNoohChapterAtTime(0).chapter.id, 'n1');
  assert.equal(findNoohChapterAtTime(NOOH_CHAPTERS[0].end - 0.01).chapter.id, 'n1');
  assert.equal(findNoohChapterAtTime(NOOH_CHAPTERS[0].end).chapter.id, 'n2');
  assert.equal(findNoohChapterAtTime(NOOH_DURATION_SEC).chapter.id, 'n10');
  assert.equal(findNoohChapterAtTime(-2).chapter.id, 'n1');
});

test('nooh narrationTtsFa passes diacritics, standalone بِ, موج pronunciation, linear chronology, and religious fidelity checks', () => {
  const harakatRe = /[\u064e\u064f\u0650\u0651\u0652]/;
  for (const ch of NOOH_CHAPTERS) {
    assert.ok(ch.narrationTtsFa.length > 40, `missing narrationTtsFa in ${ch.id}`);
    assert.ok(harakatRe.test(ch.narrationTtsFa), `missing diacritics in ${ch.id}`);
    assert.equal(
      /(?:^|[\s«(])(?:بِه|به)(?=$|[\s.,!؟؛»)])/.test(ch.narrationTtsFa),
      false,
      `found standalone بِه/به in ${ch.id} narrationTtsFa (use بِ instead)`,
    );
    assert.equal(
      /مَوْج/.test(ch.narrationTtsFa),
      false,
      `found مَوْج instead of مُوْج in ${ch.id} narrationTtsFa`,
    );
    assert.equal(
      /دنباله‌دار|دُنْبالِه‌دار/.test(ch.narrationFa + ' ' + ch.narrationTtsFa),
      false,
      `found literal دنباله‌دار in ${ch.id}`,
    );
    assert.equal(
      /یادت هست اول|اولِ قصه چه|درست مثل اولِ قصه|برگردیم به سال‌ها قبل/.test(
        ch.subtitleFa + ' ' + ch.narrationFa + ' ' + ch.captions.map((c) => c.text).join(' '),
      ),
      false,
      `found flash-forward/flashback wording in ${ch.id}`,
    );
    assert.equal(
      /صلیب|جسد|قبر|خون|سنگسار|غرق|بن مریم|اولوالعزم|اُوْلُوالْعَزْم/.test(
        ch.subtitleFa + ' ' + ch.narrationFa + ' ' + ch.narrationTtsFa + ' ' + ch.captions.map((c) => c.text).join(' '),
      ),
      false,
      `found restricted wording in ${ch.id}`,
    );
  }
  assert.ok(NOOH_CHAPTERS[0].narrationTtsFa.includes('کِتاب و شَریعَت'));
  assert.ok(NOOH_CHAPTERS[1].narrationFa.includes('نهصد و پنجاه سال'));
  assert.ok(NOOH_CHAPTERS[2].narrationTtsFa.includes('والِیِه'));
  assert.ok(NOOH_CHAPTERS[2].narrationFa.includes('سام و حام و یافث'));
  assert.ok(NOOH_CHAPTERS[3].arabicPhrase.includes('اصْنَعِ الْفُلْكَ'));
  assert.ok(NOOH_CHAPTERS[5].narrationTtsFa.includes('تَنّورِ'));
  assert.ok(NOOH_CHAPTERS[6].narrationTtsFa.includes('کَنْعان'));
  assert.ok(NOOH_CHAPTERS[6].narrationTtsFa.includes('مُوْجْهایِ بُلَنْد'));
  assert.ok(NOOH_CHAPTERS[6].narrationTtsFa.includes('پِیْوَنْدِ'));
  assert.equal(/پَیْوَنْد/.test(NOOH_CHAPTERS[6].narrationTtsFa), false);
  assert.ok(NOOH_CHAPTERS[7].narrationTtsFa.includes('مُوْجْهایِ بُلَنْدِ کوه‌مانَند'));
  assert.ok(NOOH_CHAPTERS[8].arabicPhrase.includes('عَلَى الْجُودِيِّ'));
  assert.ok(NOOH_CHAPTERS[9].arabicPhrase.includes('عَبْدًا شَكُورًا'));
});




