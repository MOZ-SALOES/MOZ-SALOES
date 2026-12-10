(() => {
  'use strict';
  const KEY = 'moz-saloes-site-preferences-v1';
  const root = document.documentElement;
  const controls = {
    theme: document.getElementById('mozThemeSelect'),
    textSize: document.getElementById('mozTextSizeSelect'),
    contrast: document.getElementById('mozContrastSelect'),
    motion: document.getElementById('mozMotionToggle'),
    status: document.getElementById('mozPreferencesStatus')
  };
  if (!controls.theme || !controls.textSize || !controls.motion) return;

  const defaults = { theme: 'system', textSize: 'normal', contrast: 'normal', motion: true };
  const validTheme = value => ['system', 'light', 'dark'].includes(value);
  const validTextSize = value => ['normal', 'large'].includes(value);
  const validContrast = value => ['normal', 'high'].includes(value);
  let preferences = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
      preferences = {
        theme: validTheme(saved.theme) ? saved.theme : defaults.theme,
        textSize: validTextSize(saved.textSize) ? saved.textSize : defaults.textSize,
        contrast: validContrast(saved.contrast) ? saved.contrast : defaults.contrast,
        motion: typeof saved.motion === 'boolean' ? saved.motion : defaults.motion
      };
    }
  } catch (_) {
    // Storage may be unavailable; controls still work for this page view.
  }

  const systemTheme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function apply() {
    const theme = preferences.theme === 'system'
      ? (systemTheme && systemTheme.matches ? 'dark' : 'light')
      : preferences.theme;
    root.dataset.mozTheme = theme;
    root.dataset.mozTextSize = preferences.textSize;
    root.dataset.mozContrast = preferences.contrast;
    root.dataset.mozMotion = preferences.motion && !(reducedMotion && reducedMotion.matches) ? 'on' : 'off';
    root.style.colorScheme = theme;
    controls.theme.value = preferences.theme;
    controls.textSize.value = preferences.textSize;
    if (controls.contrast) controls.contrast.value = preferences.contrast;
    controls.motion.checked = preferences.motion;
    if (controls.status) {
      controls.status.textContent = 'Definições guardadas neste dispositivo.';
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(preferences));
      if (controls.status) controls.status.textContent = 'Preferências actualizadas e guardadas neste dispositivo.';
    } catch (_) {
      if (controls.status) controls.status.textContent = 'Preferências aplicadas nesta sessão; o armazenamento local não está disponível.';
    }
    apply();
  }

  controls.theme.addEventListener('change', () => {
    preferences.theme = validTheme(controls.theme.value) ? controls.theme.value : defaults.theme;
    save();
  });
  controls.textSize.addEventListener('change', () => {
    preferences.textSize = validTextSize(controls.textSize.value) ? controls.textSize.value : defaults.textSize;
    save();
  });
  if (controls.contrast) controls.contrast.addEventListener('change', () => {
    preferences.contrast = validContrast(controls.contrast.value) ? controls.contrast.value : defaults.contrast;
    save();
  });
  controls.motion.addEventListener('change', () => {
    preferences.motion = controls.motion.checked;
    save();
  });

  const watch = (query, callback) => {
    if (!query) return;
    if (typeof query.addEventListener === 'function') query.addEventListener('change', callback);
    else if (typeof query.addListener === 'function') query.addListener(callback);
  };
  watch(systemTheme, () => {
    if (preferences.theme === 'system') apply();
  });
  watch(reducedMotion, apply);
  apply();
})();
