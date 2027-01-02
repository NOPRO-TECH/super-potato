export function createUI({ onView, onToggleTime, onToggleFP }) {
  const viewButtons = [...document.querySelectorAll('#views button')];
  const timeToggle = document.getElementById('time-toggle');
  const fpToggle = document.getElementById('fp-toggle');
  const hint = document.getElementById('hint');
  const loading = document.getElementById('loading');
  const prompt = document.getElementById('interact-prompt');
  const toastEl = document.getElementById('toast');
  const joystick = document.getElementById('joystick');
  const knob = document.getElementById('joystick-knob');
  let toastTimer = null;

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

  fpToggle.addEventListener('click', () => onToggleFP());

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

  function setFP(on) {
    document.body.classList.toggle('fp', on);
    fpToggle.classList.toggle('active', on);
    fpToggle.setAttribute('aria-pressed', String(on));
    if (on) setPrompt(null);
  }

  function setPrompt(label) {
    if (label) {
      prompt.textContent = label + ' — click or E';
      prompt.classList.add('show');
    } else {
      prompt.classList.remove('show');
    }
  }

  function setHover(label) {
    document.getElementById('scene').style.cursor = label ? 'pointer' : '';
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  let joyPointer = null;
  const JoyRadius = 42;
  function joyUpdate(e) {
    const rect = joystick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > JoyRadius) {
      dx = (dx / len) * JoyRadius;
      dy = (dy / len) * JoyRadius;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    onJoystick(dx / JoyRadius, -dy / JoyRadius);
  }
  let onJoystick = () => {};
  joystick.addEventListener('pointerdown', (e) => {
    joyPointer = e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    joyUpdate(e);
  });
  joystick.addEventListener('pointermove', (e) => {
    if (e.pointerId === joyPointer) joyUpdate(e);
  });
  const joyEnd = (e) => {
    if (e.pointerId !== joyPointer) return;
    joyPointer = null;
    knob.style.transform = 'translate(0px, 0px)';
    onJoystick(0, 0);
  };
  joystick.addEventListener('pointerup', joyEnd);
  joystick.addEventListener('pointercancel', joyEnd);

  window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '4') {
      const btn = viewButtons[Number(e.key) - 1];
      if (btn) btn.click();
    } else if (e.key === 'n' || e.key === 'N') {
      timeToggle.click();
    } else if (e.key === 'f' || e.key === 'F') {
      fpToggle.click();
    } else if (e.key === 'h' || e.key === 'H') {
      document.body.classList.toggle('ui-hidden');
    }
  });

  setTimeout(() => hint.classList.add('hidden'), 8000);

  return {
    setActiveView,
    setNightUI,
    setFP,
    setPrompt,
    setHover,
    toast,
    setJoystickHandler(fn) { onJoystick = fn; },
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
