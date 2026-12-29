import { STORY_COVER_IMAGE, YOUNUS_COVER_IMAGE } from './artwork.ts';
import { CHAPTERS, ChapterSpec } from './chapters.ts';
import { YOUNUS_CHAPTERS } from './younus.ts';

export type StoryStatus = 'ready' | 'coming_soon';

export interface StoryEntry {
  id: string;
  titleFa: string;
  posterTitleFa: string;
  subtitleFa: string;
  openingSubtitleFa: string;
  arabicPhrase: string;
  closingArabicPhrase: string;
  closingTitleFa: string;
  closingMessageFa: string;
  status: StoryStatus;
  chapterCount: number;
  durationLabelFa: string;
  coverImage?: string;
  accentHex: string;
}

export const STORIES: StoryEntry[] = [
  {
    id: 'isa',
    titleFa: 'حضرت عیسی پسرِ مریم',
    posterTitleFa: 'قصهٔ حضرت عیسی پسرِ مریم',
    subtitleFa: 'از گهواره‌ای که سخن گفت تا پرندهٔ گِلی و مهربانی با همه',
    openingSubtitleFa: 'داستانی قرآنی دربارهٔ پیامبر مهربانی و نور',
    arabicPhrase: '«سَلَامٌ عَلَيَّ يَوْمَ وُلِدْتُ»',
    closingArabicPhrase: '«سَلَامٌ عَلَيَّ»',
    closingTitleFa: 'پایان قصهٔ امشب',
    closingMessageFa:
      'امیدواریم از قصهٔ مهربانی حضرت عیسی پسرِ مریم علیه‌السلام لذت برده باشید. شبِ شما آرام و پر از لبخند.',
    status: 'ready',
    chapterCount: CHAPTERS.length,
    durationLabelFa: 'حدود ۵ دقیقه',
    coverImage: STORY_COVER_IMAGE,
    accentHex: '#F3C87B',
  },
  {
    id: 'younus',
    titleFa: 'حضرت یونس و دریای آرام',
    posterTitleFa: 'قصهٔ حضرت یونس و دریای آرام',
    subtitleFa: 'از نینوا و ۳۳ سال صبر و توبهٔ مردم تا دعایِ نورانی در دلِ دریا و بازگشت',
    openingSubtitleFa: 'داستانی قرآنی دربارهٔ صبر، توبه، دعا و بخششِ خدا',
    arabicPhrase: '«لَا إِلَٰهَ إِلَّا أَنْتَ»',
    closingArabicPhrase: '«فَاسْتَجَبْنَا لَهُ»',
    closingTitleFa: 'پایان قصهٔ امشب',
    closingMessageFa:
      'امیدواریم از قصهٔ صبر، توبه و امید حضرت یونس علیه‌السلام لذت برده باشید. یادمان باشد خدا همیشه صدایِ دعای ما را می‌شنود.',
    status: 'ready',
    chapterCount: YOUNUS_CHAPTERS.length,
    durationLabelFa: 'حدود ۶ دقیقه',
    coverImage: YOUNUS_COVER_IMAGE,
    accentHex: '#6BC2C8',
  },
  {
    id: 'nooh',
    titleFa: 'حضرت نوح و کشتیِ امید',
    posterTitleFa: 'قصهٔ حضرت نوح و کشتیِ امید',
    subtitleFa: 'قصهٔ صبر، باران و شروع دوبارهٔ زندگی',
    openingSubtitleFa: 'به‌زودی',
    arabicPhrase: '«سَلَامٌ عَلَىٰ نُوحٍ»',
    closingArabicPhrase: '«سَلَامٌ عَلَىٰ نُوحٍ»',
    closingTitleFa: 'پایان قصهٔ امشب',
    closingMessageFa: '',
    status: 'coming_soon',
    chapterCount: 0,
    durationLabelFa: 'به‌زودی',
    accentHex: '#8FB0C2',
  },
  {
    id: 'yousef',
    titleFa: 'حضرت یوسف و خوابِ ستاره‌ها',
    posterTitleFa: 'قصهٔ حضرت یوسف و خوابِ ستاره‌ها',
    subtitleFa: 'قصهٔ بخشش، صبر و پیوندِ دوبارهٔ خانواده',
    openingSubtitleFa: 'به‌زودی',
    arabicPhrase: '«إِنَّ رَبِّي لَطِيفٌ»',
    closingArabicPhrase: '«إِنَّ رَبِّي لَطِيفٌ»',
    closingTitleFa: 'پایان قصهٔ امشب',
    closingMessageFa: '',
    status: 'coming_soon',
    chapterCount: 0,
    durationLabelFa: 'به‌زودی',
    accentHex: '#E9956A',
  },
];

export const CHAPTERS_BY_STORY: Record<string, ChapterSpec[]> = {
  isa: CHAPTERS,
  younus: YOUNUS_CHAPTERS,
};

export function getStoryById(storyId: string): StoryEntry {
  return STORIES.find((s) => s.id === storyId) ?? STORIES[0];
}

export function getChaptersForStory(storyId: string): ChapterSpec[] {
  return CHAPTERS_BY_STORY[storyId] ?? CHAPTERS;
}
