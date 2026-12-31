import { ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { createInterface, Interface as ReadLineInterface } from 'node:readline';
import { MediaCommand, MediaState } from '../shared/types';

type WorkerCommand =
  | { kind: 'foreground' }
  | { kind: 'fullscreen' }
  | { kind: 'media' }
  | { kind: 'control'; command: MediaCommand };

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  timeout: NodeJS.Timeout;
}

interface WorkerResponse {
  id: number;
  result?: unknown;
  error?: string;
}

const WORKER_SCRIPT = String.raw`
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class DeskSproutForeground {
  [StructLayout(LayoutKind.Sequential)] public struct RECT {
    public int Left;
    public int Top;
    public int Right;
    public int Bottom;
  }
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] public struct MONITORINFO {
    public int cbSize;
    public RECT rcMonitor;
    public RECT rcWork;
    public uint dwFlags;
  }
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
  [DllImport("user32.dll", SetLastError = true)] public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);
  [DllImport("user32.dll")] public static extern IntPtr MonitorFromWindow(IntPtr hwnd, uint flags);
  [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "GetMonitorInfoW", SetLastError = true)]
  public static extern bool GetMonitorInfo(IntPtr monitor, ref MONITORINFO info);

  public static bool IsForegroundFullscreen() {
    IntPtr window = GetForegroundWindow();
    if (window == IntPtr.Zero) return false;
    RECT windowRect;
    if (!GetWindowRect(window, out windowRect)) return false;
    IntPtr monitor = MonitorFromWindow(window, 2);
    if (monitor == IntPtr.Zero) return false;
    MONITORINFO info = new MONITORINFO();
    info.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
    if (!GetMonitorInfo(monitor, ref info)) return false;
    return Math.Abs(windowRect.Left - info.rcMonitor.Left) <= 2 &&
      Math.Abs(windowRect.Top - info.rcMonitor.Top) <= 2 &&
      Math.Abs(windowRect.Right - info.rcMonitor.Right) <= 2 &&
      Math.Abs(windowRect.Bottom - info.rcMonitor.Bottom) <= 2;
  }
}
"@ | Out-Null

function Initialize-DeskSproutWinRt {
  if ($script:AsTaskGeneric) { return }
  Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null
  $script:AsTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() |
    Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq ('IAsyncOperation' + [char]96 + '1') })[0]
  if (-not $script:AsTaskGeneric) { throw 'Windows media APIs are unavailable' }
}

function Wait-DeskSproutWinRt($operation, $resultType) {
  Initialize-DeskSproutWinRt
  $asTask = $script:AsTaskGeneric.MakeGenericMethod($resultType)
  $task = $asTask.Invoke($null, @($operation))
  if (-not $task.Wait(2000)) { throw 'Windows media operation timed out' }
  return $task.Result
}

function Get-DeskSproutForegroundProcess {
  $window = [DeskSproutForeground]::GetForegroundWindow()
  if ($window -eq [IntPtr]::Zero) { return $null }
  $processId = [uint32]0
  [void][DeskSproutForeground]::GetWindowThreadProcessId($window, [ref]$processId)
  if ($processId -le 0) { return $null }
  $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
  if ($null -eq $process) { return $null }
  return $process.ProcessName
}

function Test-DeskSproutForegroundFullscreen {
  return [DeskSproutForeground]::IsForegroundFullscreen()
}

function Get-DeskSproutMedia {
  try {
    Initialize-DeskSproutWinRt
    [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
    $manager = Wait-DeskSproutWinRt ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
    $session = $manager.GetCurrentSession()
    if (-not $session) { return @{ available = $false } }
    $properties = Wait-DeskSproutWinRt ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    $playbackInfo = $session.GetPlaybackInfo()
    $status = if ($playbackInfo) { $playbackInfo.PlaybackStatus.ToString().ToLowerInvariant() } else { 'unknown' }
    return @{
      available = $true
      title = [string]$properties.Title
      artist = [string]$properties.Artist
      album = [string]$properties.AlbumTitle
      playbackStatus = $status
      appName = [string]$session.SourceAppUserModelId
    }
  } catch {
    return @{ available = $false }
  }
}

function Invoke-DeskSproutMediaControl($command) {
  Initialize-DeskSproutWinRt
  [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
  $manager = Wait-DeskSproutWinRt ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  $session = $manager.GetCurrentSession()
  if (-not $session) { return $false }
  if ($command -eq 'next') {
    $operation = $session.TrySkipNextAsync()
  } elseif ($command -eq 'previous') {
    $operation = $session.TrySkipPreviousAsync()
  } else {
    $operation = $session.TryTogglePlayPauseAsync()
  }
  [void](Wait-DeskSproutWinRt $operation ([bool]))
  return $true
}

while ($true) {
  $line = [Console]::In.ReadLine()
  if ($null -eq $line) { break }
  $requestId = 0
  try {
    $request = ConvertFrom-Json -InputObject $line
    $requestId = [int]$request.id
    if ($request.command -eq 'shutdown') { break }
    switch ($request.command) {
      'foreground' { $result = Get-DeskSproutForegroundProcess }
      'fullscreen' { $result = Test-DeskSproutForegroundFullscreen }
      'media' { $result = Get-DeskSproutMedia }
      'control' { $result = Invoke-DeskSproutMediaControl ([string]$request.mediaCommand) }
      default { throw 'Unsupported PowerShell worker request' }
    }
    $response = @{ id = $requestId; result = $result } | ConvertTo-Json -Compress -Depth 5
    [Console]::Out.WriteLine($response)
  } catch {
    $response = @{ id = $requestId; error = $_.Exception.Message } | ConvertTo-Json -Compress
    [Console]::Out.WriteLine($response)
  }
}
`;

class PersistentPowerShellWorker {
  private child: ChildProcessWithoutNullStreams | null = null;
  private output: ReadLineInterface | null = null;
  private readonly pending = new Map<number, PendingRequest>();
  private nextId = 1;

  public request<T>(command: WorkerCommand): Promise<T> {
    const child = this.ensureStarted();
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.failProcess(child, new Error('PowerShell worker request timed out'));
      }, 10000);
      timeout.unref();
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        timeout,
      });
      const payload =
        command.kind === 'control'
          ? { id, command: command.kind, mediaCommand: command.command }
          : { id, command: command.kind };
      child.stdin.write(`${JSON.stringify(payload)}\n`, (error) => {
        if (error) {
          this.failProcess(child, error);
        }
      });
    });
  }

  public stop(): void {
    const child = this.child;
    if (!child) return;
    this.child = null;
    this.output?.close();
    this.output = null;
    this.rejectPending(new Error('PowerShell worker stopped'));
    try {
      child.stdin.write('{"command":"shutdown"}\n');
      child.stdin.end();
    } catch {
      child.kill();
      return;
    }
    const fallbackTimer = setTimeout(() => {
      if (child.exitCode === null && !child.killed) child.kill();
    }, 1500);
    fallbackTimer.unref();
  }

  private ensureStarted(): ChildProcessWithoutNullStreams {
    if (this.child) return this.child;
    const child = spawn(
      'powershell.exe',
      ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', WORKER_SCRIPT],
      { windowsHide: true, stdio: 'pipe' }
    );
    this.child = child;
    this.output = createInterface({ input: child.stdout });
    this.output.on('line', (line) => this.handleLine(child, line));
    child.stdin.on('error', (error) => this.failProcess(child, error));
    child.stderr.on('data', (chunk: Buffer) => {
      const message = chunk.toString().trim();
      if (message) console.warn('[DeskSprout] PowerShell worker:', message);
    });
    child.on('error', (error) => this.failProcess(child, error));
    child.on('close', (code, signal) => {
      this.failProcess(child, new Error(`PowerShell worker exited (${code ?? signal ?? 'unknown'})`));
    });
    return child;
  }

  private handleLine(child: ChildProcessWithoutNullStreams, line: string): void {
    if (child !== this.child) return;
    let response: WorkerResponse;
    try {
      response = JSON.parse(line) as WorkerResponse;
    } catch {
      this.failProcess(child, new Error('PowerShell worker returned invalid JSON'));
      return;
    }
    const pending = this.pending.get(response.id);
    if (!pending) return;
    clearTimeout(pending.timeout);
    this.pending.delete(response.id);
    if (typeof response.error === 'string') {
      pending.reject(new Error(response.error));
    } else {
      pending.resolve(response.result);
    }
  }

  private failProcess(child: ChildProcessWithoutNullStreams, error: Error): void {
    if (child !== this.child) return;
    this.child = null;
    this.output?.close();
    this.output = null;
    this.rejectPending(error);
    if (child.exitCode === null && !child.killed) child.kill();
  }

  private rejectPending(error: Error): void {
    for (const request of this.pending.values()) {
      clearTimeout(request.timeout);
      request.reject(error);
    }
    this.pending.clear();
  }
}

let worker: PersistentPowerShellWorker | null = null;

function getWorker(): PersistentPowerShellWorker {
  if (!worker) worker = new PersistentPowerShellWorker();
  return worker;
}

export function getForegroundProcessName(): Promise<string | null> {
  if (process.platform !== 'win32') return Promise.resolve(null);
  return getWorker().request<string | null>({ kind: 'foreground' });
}

export function getForegroundWindowFullscreen(): Promise<boolean> {
  if (process.platform !== 'win32') return Promise.resolve(false);
  return getWorker().request<boolean>({ kind: 'fullscreen' });
}

export function getCurrentMediaState(): Promise<unknown> {
  if (process.platform !== 'win32') return Promise.resolve({ available: false });
  return getWorker().request<unknown>({ kind: 'media' });
}

export async function sendMediaCommand(command: MediaCommand): Promise<void> {
  if (process.platform !== 'win32') return;
  await getWorker().request<boolean>({ kind: 'control', command });
}

export function stopPowerShellWorker(): void {
  worker?.stop();
  worker = null;
}
