import { useEffect, useState } from 'react';
import { BookOpen, Check, ChevronLeft, ChevronRight, Clock, ExternalLink, Play, Settings, X } from 'lucide-react';
import {
  CHAPTER_ARTWORK,
  preloadImageUrl,
  preloadStoryArtworkBatch,
  preloadStoryArtworkIdle,
} from '../story/artwork.ts';
import { getChaptersForStory, STORIES, StoryEntry } from '../story/catalog.ts';
import { toPersianDigits } from '../story/format.ts';

const AUTHORITATIVE_SOURCES: { titleFa: string; url?: string; domain?: string }[] = [
  {
    titleFa: 'پایگاه جامع قرآن مکارم شیرازی',
    url: 'https://quran.makarem.ir',
    domain: 'quran.makarem.ir',
  },
  {
    titleFa: 'دفتر حفظ و نشر آثار مقام معظم رهبری',
    url: 'https://farsi.khamenei.ir',
    domain: 'farsi.khamenei.ir',
  },
  {
    titleFa: 'ویکی‌فقه',
    url: 'https://fa.wikifeqh.ir/',
    domain: 'fa.wikifeqh.ir',
  },
  {
    titleFa: 'ویکی‌شیعه',
    url: 'https://fa.wikishia.net',
    domain: 'fa.wikishia.net',
  },
  {
    titleFa: 'پژوهه',
    url: 'https://pajoohe.ir',
    domain: 'pajoohe.ir',
  },
  {
    titleFa: 'اسلام کوئست',
    url: 'https://www.islamquest.net',
    domain: 'www.islamquest.net',
  },
  {
    titleFa: 'کتابخانه مدرسه فقاهت',
    url: 'https://lib.eshia.ir',
    domain: 'lib.eshia.ir',
  },
  {
    titleFa: 'پرتال جامع علوم و معارف قرآن',
    url: 'https://quran.isca.ac.ir',
    domain: 'quran.isca.ac.ir',
  },
  {
    titleFa: 'تابناک',
    url: 'https://tabnak.ir/',
    domain: 'tabnak.ir',
  },
];

interface StoryLibraryProps {
  featuredStoryId: string;
  completedStoryIds: string[];
  onSelectStory: (storyId: string) => void;
}

export function StoryLibrary({
  featuredStoryId,
  completedStoryIds,
  onSelectStory,
}: StoryLibraryProps) {
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'main' | 'sources'>('main');

  const readyStories = STORIES.filter((s) => s.status === 'ready');
  const featured =
    readyStories.find((s) => s.id === featuredStoryId) ?? readyStories[0] ?? STORIES[0];
  const otherReady = readyStories.filter((s) => s.id !== featured.id);
  const upcoming = STORIES.filter((s) => s.status === 'coming_soon');
  const completedSet = new Set(completedStoryIds);

  // Eagerly preload & decode cover images and opening chapters of every ready story
  // so clicking any story opens the painted opening scene instantaneously.
  useEffect(() => {
    for (const story of readyStories) {
      preloadImageUrl(story.coverImage);
      const ids = getChaptersForStory(story.id).map((ch) => ch.id);
      preloadStoryArtworkBatch(ids, 2);
    }
    const featuredIds = getChaptersForStory(featured.id).map((ch) => ch.id);
    preloadStoryArtworkIdle(featuredIds);
  }, [featured.id]);

  const warmStory = (storyId: string) => {
    const ids = getChaptersForStory(storyId).map((ch) => ch.id);
    preloadStoryArtworkBatch(ids, 3);
  };

  const openSettings = () => {
    if (window.history.state?.screen !== 'settings') {
      window.history.pushState({ screen: 'settings' }, '');
    }
    setSettingsTab('main');
    setShowSettings(true);
  };

  const openSources = () => {
    if (window.history.state?.screen !== 'sources') {
      window.history.pushState({ screen: 'sources' }, '');
    }
    setSettingsTab('sources');
  };

  const closeSources = () => {
    if (window.history.state?.screen === 'sources') {
      window.history.back();
    } else {
      setSettingsTab('main');
    }
  };

  const closeSettings = () => {
    const screen = window.history.state?.screen;
    if (screen === 'sources') {
      window.history.go(-2);
    } else if (screen === 'settings') {
      window.history.back();
    } else {
      setShowSettings(false);
      setSettingsTab('main');
    }
  };

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const screen = (e.state as { screen?: string } | null)?.screen;
      if (screen === 'sources') {
        setShowSettings(true);
        setSettingsTab('sources');
      } else if (screen === 'settings') {
        setShowSettings(true);
        setSettingsTab('main');
      } else {
        setShowSettings(false);
        setSettingsTab('main');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!showSettings) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (settingsTab === 'sources') {
          closeSources();
        } else {
          closeSettings();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSettings, settingsTab]);

  const lowerCardsCount = otherReady.length + upcoming.length;
  const lowerGridCols =
    lowerCardsCount === 2 ? 'sm:grid-cols-2' : lowerCardsCount === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3';

  return (
    <div
      dir="rtl"
      className="relative flex h-screen w-screen flex-col overflow-y-auto bg-[#07050a] font-persian text-[#f6ecd7]"
    >
      {/* Atmospheric softly dimmed backdrop from the featured hand-painted artwork */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <img
          src={featured.coverImage || CHAPTER_ARTWORK.s1}
          alt=""
          className="h-full w-full scale-105 object-cover opacity-26"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 90% 80% at 50% 22%, rgba(20,14,24,0.62) 0%, rgba(7,5,10,0.92) 68%, rgba(5,4,8,0.98) 100%)',
          }}
        />
      </div>

      {/* Content */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-between gap-5 px-5 py-5 sm:px-8 sm:py-7">
        {/* Header with subtle app settings button */}
        <header className="animate-fade-in-up relative flex flex-col items-center gap-2 text-center">
          <div className="flex w-full justify-end sm:pointer-events-none sm:absolute sm:inset-x-0 sm:top-0">
            <button
              type="button"
              onClick={openSettings}
              aria-label="تنظیمات"
              title="تنظیمات"
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#f3d89f]/28 bg-[#120d13]/78 px-3.5 py-2 text-xs font-medium text-[#f5e8cf] transition-colors hover:border-[#f3c87b]/65 hover:bg-[#1e151d]/90 cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5 text-[#f3c87b]" />
              <span>تنظیمات</span>
            </button>
          </div>

          <div className="flex items-center gap-2.5 text-xs font-medium text-[#f7dca2]/90">
            <BookOpen className="h-4 w-4 text-[#f3c87b]" />
            <span>مجموعهٔ قصه‌های شبانه برای کودکان و خانواده‌ها</span>
          </div>
          <h1
            className="font-arabic text-4xl font-bold leading-tight text-[#fff7e6] sm:text-5xl"
            style={{ textShadow: '0 4px 24px rgba(0,0,0,0.85)' }}
          >
            داستان‌های پیامبران
          </h1>
        </header>

        {/* Single Wide Featured Story Hero Card */}
        <main className="animate-fade-in-up flex flex-col gap-5">
          <button
            type="button"
            data-testid="featured-story-card"
            data-story-id={featured.id}
            onPointerEnter={() => warmStory(featured.id)}
            onPointerDown={() => warmStory(featured.id)}
            onFocus={() => warmStory(featured.id)}
            onClick={() => onSelectStory(featured.id)}
            className="group relative grid w-full overflow-hidden rounded-3xl border border-[#f3d89f]/35 bg-[#120d13]/82 text-right shadow-[0_24px_70px_rgba(0,0,0,0.68)] transition-all duration-300 hover:border-[#f3c87b]/70 hover:shadow-[0_24px_80px_rgba(243,200,123,0.18)] md:grid-cols-12 cursor-pointer"
          >
            {/* Cover painting */}
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-black md:col-span-7 md:aspect-auto md:min-h-[300px]">
              <img
                src={featured.coverImage}
                alt={featured.titleFa}
                decoding="sync"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to left, rgba(18,13,19,0.72) 0%, rgba(18,13,19,0.12) 45%, rgba(18,13,19,0) 100%)',
                }}
              />
            </div>

            {/* Info column */}
            <div className="flex flex-col justify-between gap-4 p-6 md:col-span-5 md:p-7">
              <div className="flex flex-col gap-2.5">
                <span className="font-arabic text-xl" style={{ color: featured.accentHex }}>
                  {featured.arabicPhrase}
                </span>
                <h2 className="font-arabic text-3xl font-bold leading-snug text-[#fff7e6] sm:text-[34px]">
                  {featured.titleFa}
                </h2>
                <p className="text-sm leading-relaxed text-[#f2e5cb]/82">{featured.subtitleFa}</p>

                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#ecdab8]/80">
                  <span>{toPersianDigits(featured.chapterCount)} فصل مصور</span>
                  <span className="h-1 w-1 rounded-full bg-[#f3c87b]/60" />
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#f3c87b]/80" />
                    {featured.durationLabelFa}
                  </span>
                </div>
              </div>

              <div className="flex items-center">
                <span className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-l from-[#d9a24a] via-[#f1c772] to-[#e4b35d] px-7 py-3 text-sm font-semibold text-[#1a1207] shadow-[0_10px_28px_rgba(241,199,114,0.32)] transition-transform duration-200 group-hover:scale-[1.03]">
                  <Play className="h-4 w-4 fill-[#1a1207]" />
                  <span>دیدن داستان</span>
                </span>
              </div>
            </div>
          </button>

          {/* Other Ready & Upcoming Stories Row */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-px flex-1 bg-gradient-to-l from-[#f3c87b]/30 to-transparent" />
              <span className="text-xs font-medium text-[#f3d89f]/80">دیگر قصه‌ها</span>
              <span className="h-px flex-1 bg-gradient-to-r from-[#f3c87b]/30 to-transparent" />
            </div>

            <div className={`grid grid-cols-1 gap-3 ${lowerGridCols}`}>
              {otherReady.map((story: StoryEntry) => {
                const isDone = completedSet.has(story.id);
                return (
                  <button
                    key={story.id}
                    type="button"
                    data-story-id={story.id}
                    onPointerEnter={() => warmStory(story.id)}
                    onPointerDown={() => warmStory(story.id)}
                    onFocus={() => warmStory(story.id)}
                    onClick={() => onSelectStory(story.id)}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#f3d89f]/30 bg-[#120d13]/82 text-right transition-all duration-200 hover:border-[#f3c87b]/70 hover:shadow-[0_12px_34px_rgba(243,200,123,0.14)] cursor-pointer"
                  >
                    <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-black">
                      <img
                        src={story.coverImage}
                        alt={story.titleFa}
                        decoding="sync"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                      {isDone && (
                        <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-[#f3c87b]/40 bg-[#120d10]/84 px-2.5 py-0.5 text-[10px] font-medium text-[#f8e1a9]">
                          <Check className="h-3 w-3 text-[#f3c87b]" />
                          <span>دیده شده</span>
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                      <div className="flex flex-col gap-1">
                        <span className="font-arabic text-sm" style={{ color: story.accentHex }}>
                          {story.arabicPhrase}
                        </span>
                        <h3 className="text-base font-semibold text-[#fff3dc]">{story.titleFa}</h3>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[#ecdab8]/75">
                        <span>{toPersianDigits(story.chapterCount)} فصل · {story.durationLabelFa}</span>
                        <span className="inline-flex items-center gap-1 font-medium text-[#f3c87b]">
                          <Play className="h-3 w-3 fill-[#f3c87b]" />
                          <span>پخش</span>
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}

              {upcoming.map((story: StoryEntry) => (
                <div
                  key={story.id}
                  aria-disabled="true"
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#f3d89f]/16 bg-[#110c12]/66 text-right opacity-85"
                >
                  <div
                    className="relative flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden"
                    style={{
                      background: `radial-gradient(ellipse 80% 75% at 50% 45%, ${story.accentHex}1f 0%, rgba(17,12,18,0.92) 78%)`,
                    }}
                  >
                    <span
                      className="font-arabic px-4 text-center text-xl opacity-80 sm:text-2xl"
                      style={{ color: story.accentHex }}
                    >
                      {story.arabicPhrase}
                    </span>
                    <span className="absolute right-2.5 top-2.5 rounded-full border border-white/15 bg-black/45 px-2.5 py-0.5 text-[10px] text-[#e7d7ba]/85">
                      به‌زودی
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-1.5 p-3.5">
                    <h3 className="text-base font-semibold text-[#fff3dc]">{story.titleFa}</h3>
                    <p className="text-xs leading-relaxed text-[#e7d7ba]/68">{story.subtitleFa}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        {/* Quiet footer */}
        <footer className="text-center text-[11px] text-[#e7d7ba]/55">
          طراحی‌شده برای تماشا و شنیدن، بدون تبلیغ و بدون موسیقی پس‌زمینه
        </footer>
      </div>

      {/* App Settings Modal */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050307]/78 p-4 backdrop-blur-md"
          onClick={closeSettings}
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-title"
        >
          <div
            className="animate-fade-in-up w-full max-w-md rounded-2xl border border-[#f3d89f]/30 bg-[#120d13] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.82)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[#f3d89f]/15 pb-3">
              <div className="flex items-center gap-2">
                {settingsTab === 'sources' && (
                  <button
                    type="button"
                    onClick={closeSources}
                    aria-label="بازگشت به تنظیمات"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3c87b] hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
                <div>
                  <h2 id="settings-title" className="text-base font-semibold text-[#fff4de]">
                    {settingsTab === 'sources' ? 'منابع داستان‌ها' : 'تنظیمات اپلیکیشن'}
                  </h2>
                  <p className="text-xs text-[#e7d7ba]/68">
                    {settingsTab === 'sources'
                      ? 'منابع معتبر محتوای قرآنی و تاریخی داستان‌ها'
                      : 'منابع معتبر و اطلاعات اپلیکیشن'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeSettings}
                aria-label="بستن تنظیمات"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#f3e6cb] hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {settingsTab === 'main' ? (
              <button
                type="button"
                onClick={openSources}
                className="flex w-full items-center justify-between rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-3 text-right transition-colors hover:border-[#f3d89f]/45 hover:bg-white/[0.05] cursor-pointer"
              >
                <span className="flex items-center gap-2 text-sm font-medium text-[#f5e8cf]">
                  <BookOpen className="h-4 w-4 text-[#f3c87b]" />
                  <span>منابع</span>
                </span>
                <ChevronLeft className="h-4 w-4 text-[#e7d7ba]/70" />
              </button>
            ) : (
              <ul className="flex max-h-[55vh] flex-col gap-2.5 overflow-y-auto pl-1">
                {AUTHORITATIVE_SOURCES.map((src) => (
                  <li key={src.titleFa}>
                    {src.url ? (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-3 text-right transition-colors hover:border-[#f3d89f]/45 hover:bg-white/[0.05]"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-medium text-[#fff4de]">{src.titleFa}</span>
                          <span dir="ltr" className="text-right text-xs text-[#f3c87b]/80">
                            {src.domain}
                          </span>
                        </div>
                        <ExternalLink className="h-4 w-4 shrink-0 text-[#e7d7ba]/60" />
                      </a>
                    ) : (
                      <div className="rounded-xl border border-white/12 bg-white/[0.03] px-3.5 py-3 text-sm font-medium text-[#fff4de]">
                        {src.titleFa}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-4 border-t border-[#f3d89f]/12 pt-3 text-center text-[11px] text-[#e7d7ba]/55">
              نسخه {toPersianDigits(__APP_VERSION__)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
