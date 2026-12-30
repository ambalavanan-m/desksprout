import { MediaCommand, MediaState } from '../shared/types';
import { getCurrentMediaState, sendMediaCommand } from './powerShellWorker';

export const EMPTY_MEDIA_STATE: MediaState = {
  available: false,
  title: '',
  artist: '',
  album: '',
  playbackStatus: 'unknown',
  appName: '',
};

function normalizeMediaState(raw: unknown): MediaState {
  if (typeof raw !== 'object' || raw === null || (raw as { available?: unknown }).available !== true) {
    return { ...EMPTY_MEDIA_STATE };
  }
  const media = raw as Record<string, unknown>;
  const status = media.playbackStatus;
  return {
    available: true,
    title: typeof media.title === 'string' ? media.title.trim() : '',
    artist: typeof media.artist === 'string' ? media.artist.trim() : '',
    album: typeof media.album === 'string' ? media.album.trim() : '',
    playbackStatus: status === 'playing' || status === 'paused' || status === 'stopped' ? status : 'unknown',
    appName: typeof media.appName === 'string' ? media.appName.trim() : '',
  };
}

export class MediaTracker {
  private timer: NodeJS.Timeout | null = null;
  private state: MediaState = { ...EMPTY_MEDIA_STATE };
  private polling = false;
  private enabled = true;
  private onBatteryPower = false;
  private pollIntervalMs = 5000;
  private generation = 0;
  private readonly onUpdate: (state: MediaState) => void;

  constructor(onUpdate: (state: MediaState) => void) {
    this.onUpdate = onUpdate;
  }

  public getState(): MediaState {
    return this.state;
  }

  public start(): void {
    if (process.platform !== 'win32' || !this.enabled || this.timer) return;
    void this.poll();
    this.timer = setInterval(() => {
      void this.poll();
    }, this.getActivePollIntervalMs());
  }

  public setEnabled(enabled: boolean): void {
    if (this.enabled === enabled) return;
    this.enabled = enabled;
    if (enabled) {
      this.start();
    } else {
      this.stop();
      if (JSON.stringify(this.state) !== JSON.stringify(EMPTY_MEDIA_STATE)) {
        this.state = { ...EMPTY_MEDIA_STATE };
        this.onUpdate(this.state);
      }
    }
  }

  public setPollIntervalMs(intervalMs: number): void {
    this.pollIntervalMs = Math.min(15000, Math.max(3000, Math.round(intervalMs)));
    if (this.timer) this.scheduleNextPoll();
  }

  public setOnBatteryPower(onBatteryPower: boolean): void {
    if (this.onBatteryPower === onBatteryPower) return;
    this.onBatteryPower = onBatteryPower;
    if (this.timer) this.scheduleNextPoll();
  }

  public getActivePollIntervalMs(): number {
    return this.pollIntervalMs * (this.onBatteryPower ? 2 : 1);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.generation += 1;
  }

  public control(command: MediaCommand): Promise<void> {
    if (process.platform !== 'win32') return Promise.resolve();
    return sendMediaCommand(command).then(() => {
      if (this.enabled) setTimeout(() => void this.poll(), 350);
    });
  }

  private scheduleNextPoll(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      void this.poll();
    }, this.getActivePollIntervalMs());
  }

  private async poll(): Promise<void> {
    if (this.polling || !this.enabled || process.platform !== 'win32') return;
    this.polling = true;
    const generation = this.generation;
    try {
      const next = normalizeMediaState(await getCurrentMediaState());
      if (!this.enabled || generation !== this.generation) return;
      const changed = JSON.stringify(next) !== JSON.stringify(this.state);
      this.state = next;
      if (changed) this.onUpdate(next);
    } catch (error) {
      if (this.enabled && generation === this.generation) {
        console.warn('[DeskSprout] Media polling failed:', error);
      }
    } finally {
      this.polling = false;
    }
  }
}
