import { exec } from 'child_process';
import { promisify } from 'util';
import { BrowserWindow } from 'electron';

const execAsync = promisify(exec);

let hasXdotool: boolean | null = null;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function checkXdotool(): Promise<boolean> {
  if (hasXdotool !== null) return hasXdotool;

  try {
    await execAsync('which xdotool');
    hasXdotool = true;
  } catch {
    hasXdotool = false;
  }
  return hasXdotool;
}

export async function simulateActivityLinux(mainWindow: BrowserWindow | null): Promise<boolean> {
  const xdotoolAvailable = await checkXdotool();

  if (!xdotoolAvailable) {
    mainWindow?.webContents.send('show-warning', 'sudo apt install xdotool');
    return false;
  }

  try {
    const { stdout } = await execAsync('xdotool getmouselocation --shell');
    const xMatch = stdout.match(/X=(\d+)/);
    const yMatch = stdout.match(/Y=(\d+)/);

    if (xMatch && yMatch) {
      const x = parseInt(xMatch[1], 10);
      const y = parseInt(yMatch[1], 10);

      await execAsync(`xdotool mousemove ${x + 5} ${y}`);
      await sleep(100);
      await execAsync(`xdotool mousemove ${x} ${y}`);
    }

    console.log(`[${new Date().toLocaleTimeString()}] Activité simulée (Linux)`);
    return true;
  } catch (error) {
    console.error('Erreur xdotool:', error);
    return false;
  }
}

export async function simulateActivityWindows(): Promise<boolean> {
  try {
    const psScript = `
      Add-Type -AssemblyName System.Windows.Forms
      $pos = [System.Windows.Forms.Cursor]::Position
      [System.Windows.Forms.Cursor]::Position = New-Object System.Drawing.Point(($pos.X + 5), $pos.Y)
      Start-Sleep -Milliseconds 100
      [System.Windows.Forms.Cursor]::Position = $pos
    `;

    await execAsync(`powershell -Command "${psScript.replace(/\n/g, ' ')}"`);

    console.log(`[${new Date().toLocaleTimeString()}] Activité simulée (Windows)`);
    return true;
  } catch (error) {
    console.error('Erreur PowerShell:', error);
    return false;
  }
}

export async function simulateActivityMac(): Promise<boolean> {
  try {
    await execAsync(`osascript -e 'tell application "System Events" to key code 63'`);
    console.log(`[${new Date().toLocaleTimeString()}] Activité simulée (macOS)`);
    return true;
  } catch (error) {
    console.error('Erreur macOS:', error);
    return false;
  }
}

export async function simulateActivity(mainWindow: BrowserWindow | null): Promise<boolean> {
  if (process.platform === 'linux') {
    return await simulateActivityLinux(mainWindow);
  } else if (process.platform === 'win32') {
    return await simulateActivityWindows();
  } else if (process.platform === 'darwin') {
    return await simulateActivityMac();
  }
  return false;
}

export { checkXdotool };
