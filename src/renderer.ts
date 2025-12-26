/* eslint-disable @typescript-eslint/no-explicit-any */
(async function () {
  const api = (window as any).electronAPI;

  // DOM Elements
  const statusDot = document.getElementById('statusDot')!;
  const statusText = document.getElementById('statusText')!;
  const toggleBtn = document.getElementById('toggleBtn')!;
  const intervalInput = document.getElementById('interval') as HTMLInputElement;
  const minimizeBtn = document.getElementById('minimizeBtn')!;
  const closeBtn = document.getElementById('closeBtn')!;
  const warning = document.getElementById('warning')!;
  const warningText = document.getElementById('warningText')!;
  const editorContainer = document.getElementById('editorContainer')!;
  const editor = document.getElementById('editor')!;

  let isActive = false;

  // Textes aléatoires pour simuler de la frappe
  const randomTexts = [
    'Reviewing the latest project updates...',
    'Checking email notifications...',
    'Preparing meeting notes...',
    'Analyzing data reports...',
    'Working on documentation...',
    'Testing new features...',
    'Code review in progress...',
    'Updating task status...',
    'Reading team messages...',
    'Planning next sprint...',
  ];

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

  function showEditor(): void {
    editorContainer.classList.remove('hidden');
    editor.textContent = '';
  }

  function hideEditor(): void {
    editorContainer.classList.add('hidden');
    editor.textContent = '';
  }

  async function typeText(): Promise<void> {
    const text = randomTexts[Math.floor(Math.random() * randomTexts.length)];

    // Effacer le texte précédent avec animation
    editor.textContent = '';

    // Taper lettre par lettre
    for (let i = 0; i < text.length; i++) {
      if (!isActive) break;
      editor.textContent += text[i];
      await new Promise((resolve) => setTimeout(resolve, 50 + Math.random() * 50));
    }
  }

  async function toggle(): Promise<void> {
    if (isActive) {
      await api.stopKeepAlive();
      updateUI(false);
      hideEditor();
    } else {
      const interval = parseInt(intervalInput.value, 10);
      if (interval >= 10 && interval <= 300) {
        await api.setInterval(interval);
      }
      await api.startKeepAlive();
      updateUI(true);
      showEditor();
      typeText();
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
  if (status) {
    showEditor();
  }

  // Events from main process
  api.onStatusChanged((status: boolean) => {
    updateUI(status);
    if (status) {
      showEditor();
    } else {
      hideEditor();
    }
  });

  api.onShowWarning((message: string) => {
    showWarning(message);
  });

  api.onKeepAliveStarted(() => {
    showEditor();
    typeText();
  });

  api.onKeepAliveStopped(() => {
    hideEditor();
  });

  api.onTypeText(() => {
    typeText();
  });

  // UI Events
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
