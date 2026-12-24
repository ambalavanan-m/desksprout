import { execFile } from 'node:child_process';
import { MediaCommand, MediaState } from '../shared/types';

export const EMPTY_MEDIA_STATE: MediaState = {
  available: false,
  title: '',
  artist: '',
  album: '',
  playbackStatus: 'unknown',
  appName: '',
};

const POLL_INTERVAL_MS = 4000;

const GET_MEDIA_SCRIPT = `
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null
  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
  function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(2000) | Out-Null
    return $netTask.Result
  }
  [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
  $mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  $session = $mgr.GetCurrentSession()
  if (-not $session) { Write-Output '{}'; exit 0 }
  $props = Await ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  $info = $session.GetPlaybackInfo()
  $status = if ($info) { $info.PlaybackStatus.ToString().ToLowerInvariant() } else { 'unknown' }
  $obj = @{
    available = $true
    title = [string]$props.Title
    artist = [string]$props.Artist
    album = [string]$props.AlbumTitle
    playbackStatus = $status
    appName = [string]$session.SourceAppUserModelId
  }
  $obj | ConvertTo-Json -Compress
} catch {
  Write-Output '{}'
}
`;

function buildControlScript(command: MediaCommand): string {
  const method =
    command === 'next'
      ? 'TrySkipNextAsync'
      : command === 'previous'
        ? 'TrySkipPreviousAsync'
        : 'TryTogglePlayPauseAsync';
  return `
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null
  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
  function Await($WinRtTask, $ResultType) {
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $netTask.Wait(2000) | Out-Null
    return $netTask.Result
  }
  [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
  $mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  $session = $mgr.GetCurrentSession()
  if ($session) {
    Await ($session.${method}()) ([bool]) | Out-Null
  }
} catch {}
`;
}

function normalizeStatus(raw: unknown): MediaState['playbackStatus'] {
  if (raw === 'playing' || raw === 'paused' || raw === 'stopped') return raw;
  return 'unknown';
}

export class MediaTracker {
  private timer: NodeJS.Timeout | null = null;
  private state: MediaState = { ...EMPTY_MEDIA_STATE };
  private polling = false;
  private readonly onUpdate: (state: MediaState) => void;

  constructor(onUpdate: (state: MediaState) => void) {
    this.onUpdate = onUpdate;
  }

  public getState(): MediaState {
    return this.state;
  }

  public start(): void {
    if (process.platform !== 'win32' || this.timer) return;
    void this.poll();
    this.timer = setInterval(() => {
      void this.poll();
    }, POLL_INTERVAL_MS);
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public control(command: MediaCommand): Promise<void> {
    if (process.platform !== 'win32') return Promise.resolve();
    const script = buildControlScript(command);
    return new Promise((resolve) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
        { windowsHide: true, timeout: 5000 },
        () => {
          setTimeout(() => void this.poll(), 350);
          resolve();
        }
      );
    });
  }

  private poll(): Promise<void> {
    if (this.polling || process.platform !== 'win32') return Promise.resolve();
    this.polling = true;
    return new Promise((resolve) => {
      execFile(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', GET_MEDIA_SCRIPT],
        { windowsHide: true, timeout: 5000, maxBuffer: 64 * 1024 },
        (err, stdout) => {
          this.polling = false;
          if (err) {
            resolve();
            return;
          }
          try {
            const parsed = JSON.parse(stdout.trim() || '{}') as Record<string, unknown>;
            const next: MediaState = parsed.available
              ? {
                  available: true,
                  title: typeof parsed.title === 'string' ? parsed.title.trim() : '',
                  artist: typeof parsed.artist === 'string' ? parsed.artist.trim() : '',
                  album: typeof parsed.album === 'string' ? parsed.album.trim() : '',
                  playbackStatus: normalizeStatus(parsed.playbackStatus),
                  appName: typeof parsed.appName === 'string' ? parsed.appName.trim() : '',
                }
              : { ...EMPTY_MEDIA_STATE };
            const changed = JSON.stringify(next) !== JSON.stringify(this.state);
            this.state = next;
            if (changed) {
              this.onUpdate(next);
            }
          } catch {
            // Ignore transient PowerShell parse issues.
          }
          resolve();
        }
      );
    });
  }
}
