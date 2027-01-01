import React, { useEffect, useRef, useState } from 'react';
import {
  AMBIENT_SLEEP_TIMERS,
  AMBIENT_SOUNDS,
  AmbientSleepTimer,
  AmbientSound,
  AppSettings,
  FileSearchResult,
  MediaState,
  PetId,
  PomodoroState,
  THEME_IDS,
  ThemeId,
  UpdaterState,
} from '../../shared/types';
import {
  AMBIENT_SOUND_LABELS,
  SLEEP_TIMER_LABELS,
} from '../shared/audioEngine';
import { evaluateQuickInput } from '../../shared/quickInput';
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
  VolumeOffIcon,
  VolumeOnIcon,
} from '../components/Icons';
import {
  applyAccentTokens,
  applyFontScale,
  applyReducedMotionOverride,
} from '../shared/accentColors';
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

type IslandTab = 'search' | 'media' | 'focus' | 'notes';
const ISLAND_TAB_ORDER: IslandTab[] = ['search', 'media', 'focus', 'notes'];

const PET_IDS: PetId[] = [
  'sprout', 'kitty', 'bunny', 'robot', 'male', 'female', 'fox', 'frog', 'panda', 'ghost', 'owlet', 'cactus',
];

function renderMarkdownInline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function renderMarkdown(markdown: string): React.ReactNode {
  return markdown.split(/\r?\n/).map((line, index) => {
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      const content = renderMarkdownInline(heading[2]);
      if (heading[1].length === 1) return <h3 key={index}>{content}</h3>;
      if (heading[1].length === 2) return <h4 key={index}>{content}</h4>;
      return <h5 key={index}>{content}</h5>;
    }
    const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
    if (bullet) return <p className="island-note-bullet" key={index}>{renderMarkdownInline(bullet[1])}</p>;
    return line ? <p key={index}>{renderMarkdownInline(line)}</p> : <br key={index} />;
  });
}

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
  const [hoverExpandMs, setHoverExpandMs] = useState(350);
  const [pinned, setPinned] = useState(false);
  const [compactMode, setCompactMode] = useState<AppSettings['islandCompactMode']>('clock-pomodoro');
  const [ambientSound, setAmbientSound] = useState<AmbientSound>('off');
  const [ambientMuted, setAmbientMuted] = useState(false);
  const [ambientSleepTimer, setAmbientSleepTimer] = useState<AmbientSleepTimer>('off');
  const [recentFiles, setRecentFiles] = useState<FileSearchResult[]>([]);
  const [notes, setNotes] = useState('');
  const [notesLoaded, setNotesLoaded] = useState(false);
  const [notesPreview, setNotesPreview] = useState(false);
  const [notesStatus, setNotesStatus] = useState('');
  const [commandStatus, setCommandStatus] = useState('');
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [clock, setClock] = useState(() => new Date());
  const [inputFocused, setInputFocused] = useState(false);
  const searchTimer = useRef<number | null>(null);
  const collapseTimer = useRef<number | null>(null);
  const hoverTimer = useRef<number | null>(null);
  const noteSaveTimer = useRef<number | null>(null);
  const pinnedRef = useRef(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prevPomoRef = useRef<{ running: boolean; mode: PomodoroState['mode'] } | null>(null);

  const clearCollapseTimer = () => {
    if (collapseTimer.current) {
      window.clearTimeout(collapseTimer.current);
      collapseTimer.current = null;
    }
  };

  const clearHoverTimer = () => {
    if (hoverTimer.current) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  };

  useEffect(() => {
    const applyTheme = (
      effectiveTheme: ThemeId,
      glassyUi: boolean,
      customAccentColor?: string | null,
      uiFontScale?: AppSettings['uiFontScale'],
      reducedMotion?: boolean
    ) => {
      const resolved = effectiveTheme === 'system' ? 'emerald-dark' : effectiveTheme;
      document.documentElement.setAttribute('data-theme', resolved);
      document.documentElement.setAttribute('data-glass', String(glassyUi));
      if (customAccentColor !== undefined) {
        applyAccentTokens(document.documentElement, customAccentColor, resolved);
      }
      if (uiFontScale !== undefined) applyFontScale(document.documentElement, uiFontScale);
      if (reducedMotion !== undefined) applyReducedMotionOverride(document.documentElement, reducedMotion);
    };

    void Promise.all([
      window.deskSprout.media.getState(),
      window.deskSprout.pet.getState(),
      window.deskSprout.updater.getState(),
      window.deskSprout.pomodoro.getState(),
      window.deskSprout.settings.get(),
      window.deskSprout.scratchpad.get(),
      window.deskSprout.search.getRecentFiles(),
    ]).then(([m, p, u, pm, s, scratchpadText, recent]) => {
      setMedia(m);
      setPetVisible(p.petVisible);
      setUpdater(u);
      setPomo(pm);
      setAutoMinMs(s.islandAutoMinimizeMs);
      setHoverExpandMs(s.islandHoverExpandMs);
      setPinned(s.islandPinnedExpanded);
      pinnedRef.current = s.islandPinnedExpanded;
      setCompactMode(s.islandCompactMode);
      setAmbientSound(s.ambientSound);
      setAmbientMuted(s.ambientMuted);
      setAmbientSleepTimer(s.ambientSleepTimer);
      setExpanded(s.islandPinnedExpanded);
      setNotes(scratchpadText);
      setNotesLoaded(true);
      setRecentFiles(recent);
      prevPomoRef.current = { running: pm.running, mode: pm.mode };
      applyTheme(p.effectiveTheme, p.glassyUi, s.customAccentColor, s.uiFontScale, s.reducedMotion);
    });

    const unsubMedia = window.deskSprout.media.onStateChange(setMedia);
    const unsubPet = window.deskSprout.pet.onStateChange((s) => {
      setPetVisible(s.petVisible);
      applyTheme(s.effectiveTheme, s.glassyUi, s.customAccentColor, s.uiFontScale, s.reducedMotion);
    });
    const unsubUpdater = window.deskSprout.updater.onStateChange(setUpdater);
    const unsubPomo = window.deskSprout.pomodoro.onStateChange((next) => {
      const prev = prevPomoRef.current;
      if (prev && prev.running && !next.running && prev.mode !== next.mode) {
        setLiveAnnouncement(prev.mode === 'focus' ? t('ui.focusDone') : t('ui.breakFinished'));
      }
      prevPomoRef.current = { running: next.running, mode: next.mode };
      setPomo(next);
    });
    const unsubSettings = window.deskSprout.settings.onChanged((s) => {
      const wasPinned = pinnedRef.current;
      setAutoMinMs(s.islandAutoMinimizeMs);
      setHoverExpandMs(s.islandHoverExpandMs);
      setPinned(s.islandPinnedExpanded);
      pinnedRef.current = s.islandPinnedExpanded;
      setCompactMode(s.islandCompactMode);
      setAmbientSound(s.ambientSound);
      setAmbientMuted(s.ambientMuted);
      setAmbientSleepTimer(s.ambientSleepTimer);
      applyFontScale(document.documentElement, s.uiFontScale);
      applyReducedMotionOverride(document.documentElement, s.reducedMotion);
      if (s.islandPinnedExpanded) {
        clearCollapseTimer();
        clearHoverTimer();
        setExpanded(true);
      } else if (wasPinned) {
        clearCollapseTimer();
        setExpanded(false);
      }
    });
    const unsubTheme = window.deskSprout.theme.onChanged((t) => {
      applyTheme(t.effectiveTheme, t.glassyUi, t.customAccentColor);
    });
    const unsubCollapse = window.deskSprout.island.onRequestCollapse(() => {
      clearCollapseTimer();
      if (!pinnedRef.current) setExpanded(false);
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearCollapseTimer();
        clearHoverTimer();
        if (!pinnedRef.current) setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearCollapseTimer();
      clearHoverTimer();
      if (noteSaveTimer.current) window.clearTimeout(noteSaveTimer.current);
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
    if (!notesLoaded) return;
    if (noteSaveTimer.current) window.clearTimeout(noteSaveTimer.current);
    setNotesStatus(t('ui.notesSaving'));
    noteSaveTimer.current = window.setTimeout(() => {
      void window.deskSprout.scratchpad.save(notes).then(() => {
        setNotesStatus(t('ui.notesSaved'));
      }).catch((error: unknown) => {
        console.error('Scratchpad save failed:', error);
        setNotesStatus(t('ui.notesSaveFailed'));
      });
    }, 450);
    return () => {
      if (noteSaveTimer.current) window.clearTimeout(noteSaveTimer.current);
    };
  }, [notes, notesLoaded]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (searchTimer.current) window.clearTimeout(searchTimer.current);
    let cancelled = false;
    const trimmed = query.trim();
    const commandInput = trimmed.startsWith('>');
    const quickResult = evaluateQuickInput(trimmed);
    if (commandInput || quickResult !== null) {
      setResults([]);
      setActiveResultIndex(-1);
      setSearching(false);
      setSearchError('');
      setCommandStatus('');
      return;
    }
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
    clearHoverTimer();
    window.deskSprout.island.setIgnoreMouseEvents(false);
    if (!pinned && !expanded) {
      hoverTimer.current = window.setTimeout(() => setExpanded(true), hoverExpandMs);
    }
  };

  const leave = () => {
    clearHoverTimer();
    window.deskSprout.island.setIgnoreMouseEvents(true);
    if (expanded && !inputFocused && !pinned) {
      clearCollapseTimer();
      collapseTimer.current = window.setTimeout(() => {
        setExpanded(false);
      }, autoMinMs);
    }
  };

  const toggleAmbientMute = () => {
    void window.deskSprout.settings.update({ ambientMuted: !ambientMuted });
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
    void window.deskSprout.search.openFile(item.path).then(async (opened) => {
      if (opened) setRecentFiles(await window.deskSprout.search.getRecentFiles());
    });
  };

  const revealResult = (item: FileSearchResult) => {
    void window.deskSprout.search.revealFile(item.path);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && query.trim().startsWith('>')) {
      e.preventDefault();
      void executeCommand(query.trim());
      return;
    }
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

  const executeCommand = async (input: string) => {
    const [command = '', ...args] = input.slice(1).trim().split(/\s+/);
    const argument = args.join(' ').trim();
    try {
      if (command === 'focus' && !argument) {
        await window.deskSprout.pomodoro.reset('focus');
        await window.deskSprout.pomodoro.startPause();
        setCommandStatus(t('ui.commandFocusStarted'));
      } else if (command === 'mute' && !argument) {
        const settings = await window.deskSprout.settings.get();
        await window.deskSprout.settings.update({ muted: !settings.muted });
        setCommandStatus(settings.muted ? t('ui.commandPetUnmuted') : t('ui.commandPetMuted'));
      } else if (command === 'pet' && PET_IDS.includes(argument.toLowerCase() as PetId)) {
        const pet = argument.toLowerCase() as PetId;
        await window.deskSprout.settings.update({ selectedPet: pet });
        await window.deskSprout.pet.show();
        setCommandStatus(t('ui.commandPetShown', { pet: `${pet[0].toUpperCase()}${pet.slice(1)}` }));
      } else if (command === 'theme' && !argument) {
        setCommandStatus(t('ui.commandChooseTheme', { themes: THEME_IDS.join(', ') }));
      } else if (command === 'theme') {
        const theme = argument.toLowerCase().replace(/\s+/g, '-') as ThemeId;
        if (!THEME_IDS.includes(theme)) {
          setCommandStatus(t('ui.commandThemeMustBeOne', { themes: THEME_IDS.join(', ') }));
        } else {
          await window.deskSprout.settings.update({ theme });
          setCommandStatus(t('ui.commandThemeSet', { theme }));
        }
      } else if (command === 'todo' && argument) {
        await window.deskSprout.todos.add(argument, null, 'none', 'normal');
        setCommandStatus(t('ui.commandTodoAdded'));
      } else if (command === 'todo') {
        setCommandStatus(t('ui.commandTodoPrompt'));
      } else {
        setCommandStatus(t('ui.commandList'));
      }
    } catch (error) {
      console.error('Island command failed:', error);
      setCommandStatus(error instanceof Error ? error.message : String(error));
    }
  };

  const copyNotes = async () => {
    try {
      await navigator.clipboard.writeText(notes);
      setNotesStatus(t('ui.notesCopied'));
    } catch (error) {
      console.error('Could not copy scratchpad:', error);
      setNotesStatus(t('ui.notesCopyFailed'));
    }
  };

  const isPlaying = media.available && media.playbackStatus === 'playing';
  const showUpdateDot = updater?.status === 'downloaded';
  const quickResult = evaluateQuickInput(query.trim());
  const isCommandInput = query.trim().startsWith('>');
  const compactTitle = compactMode === 'clock-pomodoro'
    ? `${clock.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · ${formatClock(pomo.remainingSeconds)}`
    : compactMode === 'media-marquee'
      ? (isPlaying && media.title ? media.title : 'DeskSprout')
      : compactMode === 'pet-status'
        ? (petVisible ? t('ui.petVisible') : t('ui.petHidden'))
        : 'DeskSprout';

  const handleIslandTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % ISLAND_TAB_ORDER.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + ISLAND_TAB_ORDER.length) % ISLAND_TAB_ORDER.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = ISLAND_TAB_ORDER.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      setTab(ISLAND_TAB_ORDER[nextIndex]);
      requestAnimationFrame(() => tabRefs.current[nextIndex!]?.focus());
    }
  };

  return (
    <div className="island-stage">
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement || commandStatus}
      </div>
      <div
        className={`island-shell ${expanded ? 'is-expanded' : ''}`}
        onMouseEnter={enter}
        onMouseLeave={leave}
      >
        <div
          className={`island-pill mode-${compactMode}`}
          role="button"
          tabIndex={0}
          aria-expanded={expanded}
          onClick={() => {
            if (!pinned) setExpanded((v) => !v);
          }}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
              e.preventDefault();
              if (!pinned) setExpanded((v) => !v);
            }
          }}
        >
          {compactMode === 'clock-pomodoro' && <ProgressRing pomo={pomo} size={20} />}
          {compactMode === 'pet-status' ? (
            <span className={`island-pet-status-dot ${petVisible ? 'is-visible' : ''}`} title={compactTitle} />
          ) : compactMode === 'media-marquee' && isPlaying ? (
            <span className="island-playback-indicator" role="img" aria-label={t('ui.mediaPlaying')}>
              <span />
              <span />
              <span />
            </span>
          ) : compactMode === 'minimal' ? null : compactMode !== 'clock-pomodoro' ? (
            <span className="island-dot" />
          ) : null}
          <span className={`island-title ${compactMode === 'media-marquee' && isPlaying ? 'island-title-marquee' : ''}`}>
            {showUpdateDot ? t('ui.updateReady', { version: updater?.latestVersion ?? '' }) : compactTitle}
          </span>
          {compactMode !== 'minimal' && <button
            type="button"
            className="island-pet-btn"
            title={petVisible ? t('ui.hidePet') : t('ui.showPet')}
            onClick={(e) => {
              e.stopPropagation();
              togglePet();
            }}
          >
            <LeafIcon size={13} />
          </button>}
        </div>

        <div className={`island-panel ${expanded ? 'is-open' : ''}`} aria-hidden={!expanded}>
          {expanded && (
            <>
            <div className="island-actions-row">
              <div role="tablist" aria-label="Island sections" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <button
                  ref={(el) => { tabRefs.current[0] = el; }}
                  type="button"
                  role="tab"
                  aria-selected={tab === 'search'}
                  tabIndex={tab === 'search' ? 0 : -1}
                  className={`island-tab ${tab === 'search' ? 'active' : ''}`}
                  onClick={() => setTab('search')}
                  onKeyDown={(e) => handleIslandTabKeyDown(e, 0)}
                >
                  <SearchIcon size={13} /> {t('ui.files')}
                </button>
                <button
                  ref={(el) => { tabRefs.current[1] = el; }}
                  type="button"
                  role="tab"
                  aria-selected={tab === 'media'}
                  tabIndex={tab === 'media' ? 0 : -1}
                  className={`island-tab ${tab === 'media' ? 'active' : ''}`}
                  onClick={() => setTab('media')}
                  onKeyDown={(e) => handleIslandTabKeyDown(e, 1)}
                >
                  <MusicIcon size={13} /> {t('ui.media')}
                </button>
                <button
                  ref={(el) => { tabRefs.current[2] = el; }}
                  type="button"
                  role="tab"
                  aria-selected={tab === 'focus'}
                  tabIndex={tab === 'focus' ? 0 : -1}
                  className={`island-tab ${tab === 'focus' ? 'active' : ''}`}
                  onClick={() => setTab('focus')}
                  onKeyDown={(e) => handleIslandTabKeyDown(e, 2)}
                >
                  <TimerIcon size={13} /> {t('ui.focus')}
                </button>
                <button
                  ref={(el) => { tabRefs.current[3] = el; }}
                  type="button"
                  role="tab"
                  aria-selected={tab === 'notes'}
                  tabIndex={tab === 'notes' ? 0 : -1}
                  className={`island-tab ${tab === 'notes' ? 'active' : ''}`}
                  onClick={() => setTab('notes')}
                  onKeyDown={(e) => handleIslandTabKeyDown(e, 3)}
                >
                  {t('ui.islandNotes')}
                </button>
              </div>
              <button
                type="button"
                className={`island-action-btn ${ambientMuted ? 'is-muted' : ''}`}
                onClick={toggleAmbientMute}
                title={ambientMuted ? 'Unmute ambient sound' : 'Mute ambient sound'}
                aria-label={ambientMuted ? 'Unmute ambient sound' : 'Mute ambient sound'}
                aria-pressed={ambientMuted}
              >
                {ambientMuted ? <VolumeOffIcon size={13} /> : <VolumeOnIcon size={13} />}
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
                {quickResult !== null && (
                  <div className="island-quick-result" role="status">{quickResult}</div>
                )}
                {isCommandInput && (
                  <div className="island-command-help" role="status">
                    {commandStatus || t('ui.quickCommandHelp')}
                  </div>
                )}
                <div className="island-results">
                  {query.trim() === '' ? (
                    recentFiles.length === 0 ? (
                      <p className="island-hint">{t('ui.typeFilename')}</p>
                    ) : (
                      <>
                        <p className="island-recent-heading">{t('ui.recentFiles')}</p>
                        {recentFiles.map((item, index) => (
                          <div key={item.path} className="island-result-row">
                            <button
                              type="button"
                              className="island-result-main"
                              id={`island-result-${index}`}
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
                          </div>
                        ))}
                      </>
                    )
                  ) : isCommandInput || quickResult !== null ? (
                    null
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
                <div className="island-ambient-bar" aria-label="Ambient soundscape">
                  <select
                    className="island-ambient-select"
                    aria-label="Ambient sound"
                    value={ambientSound}
                    onChange={(e) => {
                      const next = e.target.value as AmbientSound;
                      setAmbientSound(next);
                      void window.deskSprout.settings.update({ ambientSound: next });
                    }}
                  >
                    {AMBIENT_SOUNDS.map((sound) => (
                      <option key={sound} value={sound}>
                        {AMBIENT_SOUND_LABELS[sound]}
                      </option>
                    ))}
                  </select>
                  <select
                    className="island-ambient-select"
                    aria-label="Ambient sleep timer"
                    value={ambientSleepTimer}
                    onChange={(e) => {
                      const next = e.target.value as AmbientSleepTimer;
                      setAmbientSleepTimer(next);
                      void window.deskSprout.settings.update({ ambientSleepTimer: next });
                    }}
                  >
                    {AMBIENT_SLEEP_TIMERS.map((timer) => (
                      <option key={timer} value={timer}>
                        {SLEEP_TIMER_LABELS[timer]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={`island-ambient-mute ${ambientMuted ? 'is-muted' : ''}`}
                    onClick={toggleAmbientMute}
                    title={ambientMuted ? 'Unmute ambient sound' : 'Mute ambient sound'}
                    aria-label={ambientMuted ? 'Unmute ambient sound' : 'Mute ambient sound'}
                    aria-pressed={ambientMuted}
                  >
                    {ambientMuted ? <VolumeOffIcon size={13} /> : <VolumeOnIcon size={13} />}
                  </button>
                </div>
              </div>
            )}
            {tab === 'notes' && (
              <div className="island-notes-area">
                <div className="island-notes-toolbar">
                  <div className="island-notes-view-toggle">
                    <button
                      type="button"
                      className={`island-tab ${!notesPreview ? 'active' : ''}`}
                      onClick={() => setNotesPreview(false)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={`island-tab ${notesPreview ? 'active' : ''}`}
                      onClick={() => setNotesPreview(true)}
                    >
                      {t('ui.preview')}
                    </button>
                  </div>
                  <button type="button" className="island-tab" onClick={() => void copyNotes()}>{t('ui.copy')}</button>
                </div>
                {notesPreview ? (
                  <div className="island-notes-preview">
                    {notes ? renderMarkdown(notes) : <p className="island-hint">{t('ui.notesEmpty')}</p>}
                  </div>
                ) : (
                  <textarea
                    className="island-notes-editor"
                    aria-label="Scratchpad notes in Markdown"
                    placeholder={t('ui.notesPlaceholder')}
                    maxLength={100_000}
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    onBlur={() => {
                      if (noteSaveTimer.current) window.clearTimeout(noteSaveTimer.current);
                      void window.deskSprout.scratchpad.save(notes).then(() => {
                        setNotesStatus(t('ui.notesSaved'));
                      }).catch((error: unknown) => {
                        console.error('Scratchpad save failed:', error);
                        setNotesStatus(t('ui.notesSaveFailed'));
                      });
                    }}
                  />
                )}
                <div className="island-notes-status" aria-live="polite">
                  {notesStatus || t('ui.notesStored')}
                </div>
              </div>
            )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
