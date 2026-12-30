export function createUI({ onView, onToggleTime }) {
  const viewButtons = [...document.querySelectorAll('#views button')];
  const timeToggle = document.getElementById('time-toggle');
  const hint = document.getElementById('hint');
  const loading = document.getElementById('loading');

  for (const btn of viewButtons) {
    btn.addEventListener('click', () => {
      setActiveView(btn.dataset.view);
      onView(btn.dataset.view);
    });
  }

  timeToggle.addEventListener('click', () => {
    const isDay = onToggleTime();
    setNightUI(!isDay);
  });

  function setActiveView(name) {
    for (const btn of viewButtons) {
      btn.classList.toggle('active', btn.dataset.view === name);
    }
  }

  function setNightUI(isNight) {
    timeToggle.classList.toggle('night', isNight);
    timeToggle.setAttribute('aria-pressed', String(isNight));
    timeToggle.setAttribute('aria-label', isNight ? 'Switch to day' : 'Switch to night');
  }

  window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '4') {
      const btn = viewButtons[Number(e.key) - 1];
      if (btn) btn.click();
    } else if (e.key === 'n' || e.key === 'N') {
      timeToggle.click();
    } else if (e.key === 'h' || e.key === 'H') {
      document.body.classList.toggle('ui-hidden');
    }
  });

  setTimeout(() => hint.classList.add('hidden'), 8000);

  return {
    setActiveView,
    setNightUI,
    ready() {
      loading.classList.add('done');
      setTimeout(() => loading.remove(), 1000);
    },
    error(message) {
      loading.classList.add('error');
      loading.querySelector('.spinner')?.remove();
      document.getElementById('loading-text').textContent = message;
    },
  };
}
