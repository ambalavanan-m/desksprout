import { execFile } from 'node:child_process';
import { BrowserWindow } from 'electron';

/**
 * On Windows, Electron transparent+frameless BrowserWindows can still get
 * Win32 WS_CAPTION / WS_BORDER / WS_THICKFRAME / WS_EX_WINDOWEDGE painted by
 * DefWindowProc (showing a white bar behind the pet or floating island).
 * This strips those non-client frame bits directly from the native HWND.
 */
export function stripWin32TitleBar(win: BrowserWindow): void {
  if (process.platform !== 'win32' || win.isDestroyed()) return;

  try {
    const handleBuf = win.getNativeWindowHandle();
    const hwnd =
      handleBuf.length >= 8
        ? handleBuf.readBigUInt64LE(0).toString()
        : String(handleBuf.readUInt32LE(0));

    const script = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class Win32Frame {
  [DllImport("user32.dll", SetLastError = true)]
  public static extern int GetWindowLong(IntPtr hWnd, int nIndex);
  [DllImport("user32.dll", SetLastError = true)]
  public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
  [DllImport("user32.dll", SetLastError = true)]
  public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
}
"@
$hwnd = [IntPtr][Int64]${hwnd}
$GWL_STYLE = -16
$GWL_EXSTYLE = -20
$styleMask = -bnot (0x00C00000 -bor 0x00040000 -bor 0x00800000 -bor 0x00400000)
$exMask = -bnot (0x00000001 -bor 0x00000100 -bor 0x00000200)
$style = [Win32Frame]::GetWindowLong($hwnd, $GWL_STYLE)
[Win32Frame]::SetWindowLong($hwnd, $GWL_STYLE, ($style -band $styleMask)) | Out-Null
$exStyle = [Win32Frame]::GetWindowLong($hwnd, $GWL_EXSTYLE)
[Win32Frame]::SetWindowLong($hwnd, $GWL_EXSTYLE, ($exStyle -band $exMask)) | Out-Null
$flags = 0x0001 -bor 0x0002 -bor 0x0004 -bor 0x0010 -bor 0x0020
[Win32Frame]::SetWindowPos($hwnd, [IntPtr]::Zero, 0, 0, 0, 0, $flags) | Out-Null
`;

    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { windowsHide: true, timeout: 4000 },
      () => {
        // Best-effort native frame cleanup.
      }
    );
  } catch {
    // Ignore handle read errors on non-Windows or destroyed windows.
  }
}
