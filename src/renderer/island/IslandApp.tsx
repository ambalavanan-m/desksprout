import React, { useEffect, useRef, useState } from 'react';
import { FileSearchResult, MediaState, PomodoroState, UpdaterState } from '../../shared/types';
import {
  ExternalIcon,
  FileIcon,
  FolderIcon,
  LeafIcon,
  MusicIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  ResetIcon,
  SearchIcon,
  SettingsIcon,
  TimerIcon,
} from '../components/Icons';
import '../shared/themes.css';
import { useTranslation } from '../shared/useTranslation';

const EMPTY_MEDIA: MediaState = {
  available: false,
  title: '',
  artist: '',
  album: '',
  playbackStatus: 'unknown',
  appName: '',
};

const EMPTY_POMO: PomodoroState = {
  mode: 'focus',
  running: false,
  remainingSeconds: 25 * 60,
  totalSeconds: 25 * 60,
  completedSessionsToday: 0,
};

type IslandTab = 'search' | 'media' | 'focus';

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const ProgressRing: React.FC<{ pomo: PomodoroState; size: number }> = ({ pomo, size }) => {
  const radius = 9;
  const circumference = 2 * Math.PI * radius;
  const progress = pomo.totalSeconds > 0
    ? 1 - Math.max(0, Math.min(pomo.remainingSeconds, pomo.totalSeconds)) / pomo.totalSeconds
    : 0;

  return (
    <svg
      className="island-progress-ring"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle className="island-progress-track" cx="12" cy="12" r={radius} />
      <circle
        className="island-progress-value"
        cx="12"
        cy="12"
        r={radius}
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - progress)}
      />
    </svg>
  );
};

export const IslandApp: React.FC = () => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<IslandTab>('search');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FileSearchResult[]>([]);
  const [activeResultIndex, setActiveResultIndex] = useState(-1);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [media, setMedia] = useState<MediaState>(EMPTY_MEDIA);
  const [pomo, setPomo] = useState<PomodoroState>(EMPTY_POMO);
  const [updater, setUpdater] = useState<UpdaterState | null>(null);
  const [petVisible, setPetVisible] = useState(false);
  const [autoMinMs, setAutoMinMs] = useState(1500);
  const [inputFocused, setInputFocused] = useState(false);
  const searchTimer = useRef<number | null>(null);
  const collapseTimer = useRef<number | null>(null);

  const clearCollapseTimer = () => {
    if (collapseTimer.current) {
      window.clearTimeout(collapseTimer.current);
      collapseTimer.current = null;
    }
  };

  useEffect(() => {
    const applyTheme = (effectiveTheme: string, glassyUi: boolean) => {
      document.documentElement.setAttribute('data-theme', effectiveTheme);
      document.documentElement.setAttribute('data-glass', String(glassyUi));
    };

    void Promise.all([
      window.deskSprout.media.getState(),
      window.deskSprout.pet.getState(),
      window.deskSprout.updater.getState(),
      window.deskSprout.pomodoro.getState(),
      window.deskSprout.settings.get(),
    ]).then(([m, p, u, pm, s]) => {
      setMedia(m);
      setPetVisible(p.petVisible);
      setUpdater(u);
      setPomo(pm);
      setAutoMinMs(s.islandAutoMinimizeMs);
      applyTheme(p.effectiveTheme, p.glassyUi);
    });

    const unsubMedia = window.deskSprout.media.onStateChange(setMedia);
    const unsubPet = window.deskSprout.pet.onStateChange((s) => {
      setPetVisible(s.petVisible);
      applyTheme(s.effectiveTheme, s.glassyUi);
    });
    const unsubUpdater = window.deskSprout.updater.onStateChange(setUpdater);
    const unsubPomo = window.deskSprout.pomodoro.onStateChange(setPomo);
    const unsubSettings = window.deskSprout.settings.onChanged((s) => {
      setAutoMinMs(s.islandAutoMinimizeMs);
    });
    const unsubTheme = window.deskSprout.theme.onChanged((t) => {
      applyTheme(t.effectiveTheme, t.glassyUi);
    });
    const unsubCollapse = window.deskSprout.island.onRequestCollapse(() => {
      clearCollapseTimer();
      setExpanded(false);
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearCollapseTimer();
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearCollapseTimer();
      unsubMedia();
      unsubPet();
      unsubUpdater();
      unsubPomo();
      unsubSettings();
      unsubTheme();
      unsubCollapse();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    window.deskSprout.island.setExpanded(expanded);
  }, [expanded]);

  useEffect(() => {
    if (searchTimer.current) window.clearTimeout(searchTimer.current);
    let cancelled = false;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setActiveResultIndex(-1);
      setSearching(false);
      setSearchError('');
      return;
    }
    setResults([]);
    setActiveResultIndex(-1);
    setSearching(true);
    setSearchError('');
    searchTimer.current = window.setTimeout(() => {
      void window.deskSprout.search.query(trimmed).then((matches) => {
        if (cancelled) return;
        setResults(matches);
        setActiveResultIndex(matches.length > 0 ? 0 : -1);
        setSearching(false);
      }).catch((error: unknown) => {
        if (cancelled) return;
        console.error('File search failed:', error);
        setSearchError(error instanceof Error ? error.message : String(error));
        setSearching(false);
      });
    }, 140);
    return () => {
      cancelled = true;
      if (searchTimer.current) window.clearTimeout(searchTimer.current);
    };
  }, [query]);

  const enter = () => {
    clearCollapseTimer();
    window.deskSprout.island.setIgnoreMouseEvents(false);
  };

  const leave = () => {
    window.deskSprout.island.setIgnoreMouseEvents(true);
    if (expanded && !inputFocused) {
      clearCollapseTimer();
      collapseTimer.current = window.setTimeout(() => {
        setExpanded(false);
      }, autoMinMs);
    }
  };

  const togglePet = () => {
    if (petVisible) {
      void window.deskSprout.pet.hide();
    } else {
      void window.deskSprout.pet.show();
    }
  };

  const openResult = (item: FileSearchResult) => {
    setExpanded(false);
    void window.deskSprout.search.openFile(item.path);
  };

  const revealResult = (item: FileSearchResult) => {
    void window.deskSprout.search.revealFile(item.path);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && results.length > 0) {
      e.preventDefault();
      const direction = e.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = activeResultIndex < 0
        ? (direction > 0 ? 0 : results.length - 1)
        : Math.max(0, Math.min(results.length - 1, activeResultIndex + direction));
      setActiveResultIndex(nextIndex);
      requestAnimationFrame(() => {
        document.getElementById(`island-result-${nextIndex}`)?.scrollIntoView({ block: 'nearest' });
      });
      return;
    }

    if (e.key === 'Enter' && activeResultIndex >= 0 && activeResultIndex < results.length) {
      e.preventDefault();
      const result = results[activeResultIndex];
      if (e.ctrlKey) revealResult(result);
      else openResult(result);
    }
  };

  const isPlaying = media.available && media.playbackStatus === 'playing';
  const showUpdateDot = updater?.status === 'downloaded';
  const showProgressRing = pomo.running || pomo.remainingSeconds !== pomo.totalSeconds;

  return (
    <div className="island-stage">
      <div
        className={`island-shell ${expanded ? 'is-expanded' : ''}`}
        onMouseEnter={enter}
        onMouseLeave={leave}
      >
        <div className="island-pill" onClick={() => setExpanded((v) => !v)}>
          {showProgressRing && <ProgressRing pomo={pomo} size={20} />}
          {isPlaying ? (
            <span className="island-playback-indicator" role="img" aria-label={t('ui.mediaPlaying')}>
              <span />
              <span />
              <span />
            </span>
          ) : !showProgressRing ? (
            <span className="island-dot" />
          ) : null}
          <span className="island-title">
            {pomo.running
              ? `${pomo.mode === 'focus' ? t('ui.focus') : pomo.mode === 'longBreak' ? t('ui.longBreak') : t('ui.shortBreak')} ${formatClock(pomo.remainingSeconds)}`
              : isPlaying && media.title
                ? media.title
                : showUpdateDot
                  ? t('ui.updateReady', { version: updater?.latestVersion ?? '' })
                  : 'DeskSprout'}
          </span>
          <button
            type="button"
            className="island-pet-btn"
            title={petVisible ? t('ui.hidePet') : t('ui.showPet')}
            onClick={(e) => {
              e.stopPropagation();
              togglePet();
            }}
          >
            <LeafIcon size={13} />
          </button>
        </div>

        <div className={`island-panel ${expanded ? 'is-open' : ''}`} aria-hidden={!expanded}>
          {expanded && (
            <>
            <div className="island-actions-row">
              <button
                type="button"
                className={`island-tab ${tab === 'search' ? 'active' : ''}`}
                onClick={() => setTab('search')}
              >
                <SearchIcon size={13} /> {t('ui.files')}
              </button>
              <button
                type="button"
                className={`island-tab ${tab === 'media' ? 'active' : ''}`}
                onClick={() => setTab('media')}
              >
                <MusicIcon size={13} /> {t('ui.media')}
              </button>
              <button
                type="button"
                className={`island-tab ${tab === 'focus' ? 'active' : ''}`}
                onClick={() => setTab('focus')}
              >
                <TimerIcon size={13} /> {t('ui.focus')}
              </button>
              <button type="button" className="island-action-btn" onClick={togglePet} title={petVisible ? t('ui.hidePet') : t('ui.openPet')}>
                <LeafIcon size={13} />
              </button>
              <button
                type="button"
                className="island-action-btn"
                onClick={() => {
                  setExpanded(false);
                  void window.deskSprout.settings.open();
                }}
                title={t('ui.settings')}
              >
                <SettingsIcon size={13} />
              </button>
            </div>

            {showUpdateDot && (
              <div className="island-update-bar">
                <span>v{updater?.latestVersion} ready</span>
                <button
                  type="button"
                  onClick={() => void window.deskSprout.updater.installNow()}
                >
                  {t('ui.restartToUpdate')}
                </button>
              </div>
            )}

            {tab === 'search' && (
              <div className="island-search-area">
                <input
                  type="text"
                  className="island-search-input"
                  placeholder={t('ui.searchFilesPlaceholder')}
                  aria-label={t('ui.searchFiles')}
                  value={query}
                  autoFocus
                  onFocus={() => {
                    clearCollapseTimer();
                    setInputFocused(true);
                  }}
                  onBlur={() => setInputFocused(false)}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleSearchKeyDown}
                />
                <div className="island-results">
                  {query.trim() === '' ? (
                    <p className="island-hint">{t('ui.typeFilename')}</p>
                  ) : searching ? (
                    <p className="island-hint">{t('ui.searchingFiles')}</p>
                  ) : searchError ? (
                    <p className="island-hint island-error">{t('ui.searchFailed', { error: searchError })}</p>
                  ) : results.length === 0 ? (
                    <p className="island-hint">{t('ui.noFilesFound')}</p>
                  ) : (
                    results.map((item, index) => (
                      <div
                        key={item.path}
                        id={`island-result-${index}`}
                        className={`island-result-row ${activeResultIndex === index ? 'is-selected' : ''}`}
                      >
                        <button
                          type="button"
                          className="island-result-main"
                          aria-current={activeResultIndex === index ? 'true' : undefined}
                          onClick={() => openResult(item)}
                        >
                          <span className="island-result-icon">
                            {item.iconDataUrl ? (
                              <img src={item.iconDataUrl} alt="" width={16} height={16} />
                            ) : item.isDirectory ? (
                              <FolderIcon size={15} />
                            ) : (
                              <FileIcon size={15} />
                            )}
                          </span>
                          <span className="island-result-text">
                            <span className="island-result-name" title={item.name}>{item.name}</span>
                            <span className="island-result-dir" title={item.dir}>{item.dir}</span>
                          </span>
                        </button>
                        <button
                          type="button"
                          className="island-reveal-btn"
                          title={t('ui.showInFolder')}
                          onClick={() => revealResult(item)}
                        >
                          <ExternalIcon size={13} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'media' && (
              <div className="island-media-area">
                {media.available ? (
                  <>
                    <div className="island-media-meta">
                      <p className="island-media-title" title={media.title || t('ui.playingMedia')}>
                        {media.title || t('ui.playingMedia')}
                      </p>
                      <p
                        className="island-media-artist"
                        title={media.artist || media.album || media.appName || t('ui.activeSession')}
                      >
                        {media.artist || media.album || media.appName || t('ui.activeSession')}
                      </p>
                    </div>
                    <div className="island-media-controls">
                      <button
                        type="button"
                        onClick={() => void window.deskSprout.media.control('previous')}
                        aria-label={t('ui.previousTrack')}
                      >
                        <PrevIcon size={16} />
                      </button>
                      <button
                        type="button"
                        className="play-btn"
                        onClick={() => void window.deskSprout.media.control('playPause')}
                        aria-label={isPlaying ? t('ui.pause') : t('ui.play')}
                      >
                        {isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void window.deskSprout.media.control('next')}
                        aria-label={t('ui.nextTrack')}
                      >
                        <NextIcon size={16} />
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="island-hint">{t('ui.nothingPlaying')}</p>
                )}
              </div>
            )}

            {tab === 'focus' && (
              <div className="island-focus-area">
                <div className="focus-mode-row">
                  <button
                    type="button"
                    className={`island-tab ${pomo.mode === 'focus' ? 'active' : ''}`}
                    onClick={() => void window.deskSprout.pomodoro.reset('focus')}
                  >
                    {t('ui.focus')}
                  </button>
                  <button
                    type="button"
                    className={`island-tab ${pomo.mode === 'break' ? 'active' : ''}`}
                    onClick={() => void window.deskSprout.pomodoro.reset('break')}
                  >
                    {t('ui.shortBreak')}
                  </button>
                  <button
                    type="button"
                    className={`island-tab ${pomo.mode === 'longBreak' ? 'active' : ''}`}
                    onClick={() => void window.deskSprout.pomodoro.reset('longBreak')}
                  >
                    {t('ui.longBreak')}
                  </button>
                </div>
                <div
                  className="focus-timer"
                  role="img"
                  aria-label={`${pomo.mode === 'focus' ? t('ui.focusTimer') : t('ui.breakTimer')}, ${t('ui.remaining', { time: formatClock(pomo.remainingSeconds) })}`}
                >
                  <ProgressRing pomo={pomo} size={76} />
                  <span>{formatClock(pomo.remainingSeconds)}</span>
                </div>
                <div className="island-media-controls">
                  <button
                    type="button"
                    className="play-btn"
                    onClick={() => void window.deskSprout.pomodoro.startPause()}
                    aria-label={pomo.running ? t('ui.pauseTimer') : t('ui.startTimer')}
                  >
                    {pomo.running ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
                  </button>
                  <button
                    type="button"
                    onClick={() => void window.deskSprout.pomodoro.reset(pomo.mode)}
                    aria-label={t('ui.resetTimer')}
                  >
                    <ResetIcon size={16} />
                  </button>
                </div>
                <p className="island-hint" style={{ margin: '2px 0 0' }}>
                  {t('ui.completedFocusSessions', { count: pomo.completedSessionsToday })}
                </p>
              </div>
            )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
