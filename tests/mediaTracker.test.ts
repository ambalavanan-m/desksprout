import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/main/powerShellWorker', () => ({
  getCurrentMediaState: vi.fn(),
  sendMediaCommand: vi.fn(),
}));

import { getCurrentMediaState } from '../src/main/powerShellWorker';
import { MediaTracker } from '../src/main/mediaTracker';

describe('MediaTracker', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('applies the adaptive interval and battery slowdown', () => {
    const tracker = new MediaTracker(vi.fn());
    tracker.setPollIntervalMs(12000);
    expect(tracker.getActivePollIntervalMs()).toBe(12000);
    tracker.setOnBatteryPower(true);
    expect(tracker.getActivePollIntervalMs()).toBe(24000);
    tracker.setPollIntervalMs(20000);
    expect(tracker.getActivePollIntervalMs()).toBe(30000);
  });

  it.skipIf(process.platform !== 'win32')('stops polling when disabled and resumes when enabled', async () => {
    vi.useFakeTimers();
    const pollMedia = vi.mocked(getCurrentMediaState);
    pollMedia.mockResolvedValue({
      available: true,
      title: 'Local test track',
      artist: '',
      album: '',
      playbackStatus: 'playing',
      appName: 'test',
    });
    const tracker = new MediaTracker(vi.fn());
    tracker.start();
    await Promise.resolve();
    expect(pollMedia).toHaveBeenCalledTimes(1);

    tracker.setEnabled(false);
    expect(tracker.getState().available).toBe(false);
    await vi.advanceTimersByTimeAsync(30000);
    expect(pollMedia).toHaveBeenCalledTimes(1);

    tracker.setEnabled(true);
    await Promise.resolve();
    expect(pollMedia).toHaveBeenCalledTimes(2);
    tracker.stop();
  });
});
