import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { getCurrentMediaStateMock, sendMediaCommandMock } = vi.hoisted(() => ({
  getCurrentMediaStateMock: vi.fn(),
  sendMediaCommandMock: vi.fn(async () => undefined),
}));

vi.mock('../src/main/powerShellWorker', () => ({
  getCurrentMediaState: getCurrentMediaStateMock,
  sendMediaCommand: sendMediaCommandMock,
}));

import { EMPTY_MEDIA_STATE, MediaTracker } from '../src/main/mediaTracker';

describe('MediaTracker', () => {
  const originalPlatform = process.platform;

  beforeEach(() => {
    vi.useFakeTimers();
    getCurrentMediaStateMock.mockReset();
    sendMediaCommandMock.mockReset();
    Object.defineProperty(process, 'platform', { value: 'win32', configurable: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(process, 'platform', { value: originalPlatform, configurable: true });
  });

  it('normalizes valid and partial media payloads and trims fields', async () => {
    getCurrentMediaStateMock.mockResolvedValueOnce({
      available: true,
      title: '  Rainy Afternoon  ',
      artist: '  Lo-Fi Cat ',
      album: 123,
      playbackStatus: 'playing',
      appName: ' Spotify ',
    });

    const onUpdate = vi.fn();
    const tracker = new MediaTracker(onUpdate);
    tracker.start();
    await Promise.resolve();
    await Promise.resolve();
    tracker.stop();

    expect(tracker.getState()).toEqual({
      available: true,
      title: 'Rainy Afternoon',
      artist: 'Lo-Fi Cat',
      album: '',
      playbackStatus: 'playing',
      appName: 'Spotify',
    });
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('normalizes invalid status values to unknown and unavailable payloads to EMPTY_MEDIA_STATE', async () => {
    getCurrentMediaStateMock.mockResolvedValueOnce({
      available: true,
      title: 'Track',
      playbackStatus: 'buffering',
    });

    const onUpdate = vi.fn();
    const tracker = new MediaTracker(onUpdate);
    tracker.start();
    await vi.runOnlyPendingTimersAsync();
    expect(tracker.getState().playbackStatus).toBe('unknown');

    getCurrentMediaStateMock.mockResolvedValueOnce({ available: false, title: 'Ignored' });
    await vi.advanceTimersByTimeAsync(5000);
    expect(tracker.getState()).toEqual(EMPTY_MEDIA_STATE);

    getCurrentMediaStateMock.mockResolvedValueOnce(null);
    await vi.advanceTimersByTimeAsync(5000);
    expect(tracker.getState()).toEqual(EMPTY_MEDIA_STATE);
    tracker.stop();
  });

  it('recovers cleanly from transient polling errors without crashing', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    getCurrentMediaStateMock.mockRejectedValueOnce(new Error('SMTC unavailable'));
    getCurrentMediaStateMock.mockResolvedValueOnce({
      available: true,
      title: 'Back Online',
      artist: 'DeskSprout',
      album: '',
      playbackStatus: 'paused',
      appName: 'Edge',
    });

    const onUpdate = vi.fn();
    const tracker = new MediaTracker(onUpdate);
    tracker.start();
    await Promise.resolve();
    await Promise.resolve();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(tracker.getState()).toEqual(EMPTY_MEDIA_STATE);

    await vi.advanceTimersByTimeAsync(5000);
    await Promise.resolve();
    tracker.stop();
    expect(tracker.getState()).toMatchObject({
      available: true,
      title: 'Back Online',
      playbackStatus: 'paused',
    });
    warnSpy.mockRestore();
  });

  it('clamps poll intervals, doubles on battery, and clears state when disabled', async () => {
    getCurrentMediaStateMock.mockResolvedValue({
      available: true,
      title: 'Song',
      playbackStatus: 'playing',
    });

    const onUpdate = vi.fn();
    const tracker = new MediaTracker(onUpdate);
    tracker.setPollIntervalMs(1000);
    expect(tracker.getActivePollIntervalMs()).toBe(3000);
    tracker.setPollIntervalMs(99999);
    expect(tracker.getActivePollIntervalMs()).toBe(15000);
    tracker.setOnBatteryPower(true);
    expect(tracker.getActivePollIntervalMs()).toBe(30000);

    tracker.start();
    await vi.runOnlyPendingTimersAsync();
    expect(tracker.getState().available).toBe(true);

    tracker.setEnabled(false);
    expect(tracker.getState()).toEqual(EMPTY_MEDIA_STATE);
    tracker.stop();
  });
});
