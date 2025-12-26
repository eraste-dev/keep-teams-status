/* eslint-disable @typescript-eslint/no-explicit-any */
(async function () {
  const api = (window as any).electronAPI;

  const statusDot = document.getElementById('statusDot')!;
  const statusText = document.getElementById('statusText')!;
  const toggleBtn = document.getElementById('toggleBtn')!;
  const intervalInput = document.getElementById('interval') as HTMLInputElement;
  const minimizeBtn = document.getElementById('minimizeBtn')!;
  const closeBtn = document.getElementById('closeBtn')!;
  const warning = document.getElementById('warning')!;
  const warningText = document.getElementById('warningText')!;

  let isActive = false;

  function updateUI(active: boolean): void {
    isActive = active;
    if (active) {
      statusDot.classList.remove('bg-neutral-600');
      statusDot.classList.add('bg-green-500');
      statusText.textContent = 'Actif';
      statusText.classList.remove('text-neutral-500');
      statusText.classList.add('text-green-500');
    } else {
      statusDot.classList.remove('bg-green-500');
      statusDot.classList.add('bg-neutral-600');
      statusText.textContent = 'Inactif';
      statusText.classList.remove('text-green-500');
      statusText.classList.add('text-neutral-500');
    }
  }

  function showWarning(message: string): void {
    warningText.textContent = message;
    warning.classList.remove('hidden');
  }

  async function toggle(): Promise<void> {
    if (isActive) {
      await api.stopKeepAlive();
      updateUI(false);
    } else {
      const interval = parseInt(intervalInput.value, 10);
      if (interval >= 10 && interval <= 300) {
        await api.setInterval(interval);
      }
      await api.startKeepAlive();
      updateUI(true);
    }
  }

  // Check Linux + xdotool
  const platform = await api.getPlatform();
  if (platform === 'linux') {
    const hasXdotool = await api.checkXdotool();
    if (!hasXdotool) {
      showWarning('sudo apt install xdotool');
    }
  }

  // Init
  const status = await api.getStatus();
  const interval = await api.getInterval();
  intervalInput.value = interval.toString();
  updateUI(status);

  api.onStatusChanged((status: boolean) => {
    updateUI(status);
  });

  api.onShowWarning((message: string) => {
    showWarning(message);
  });

  // Events
  toggleBtn.addEventListener('click', toggle);

  intervalInput.addEventListener('change', async () => {
    const val = parseInt(intervalInput.value, 10);
    if (val >= 10 && val <= 300) {
      await api.setInterval(val);
    }
  });

  minimizeBtn.addEventListener('click', () => {
    api.minimizeWindow();
  });

  closeBtn.addEventListener('click', () => {
    api.closeWindow();
  });
})();
