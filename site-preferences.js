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

  const defaults = Object.freeze({
    theme: 'system',
    textSize: 'normal',
    contrast: 'normal',
    motion: true
  });
  const valid = {
    theme: value => ['system', 'light', 'dark'].includes(value),
    textSize: value => ['normal', 'large'].includes(value),
    contrast: value => ['normal', 'high'].includes(value)
  };
  let preferences = { ...defaults };

  const systemTheme = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;
  const reducedMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function normalize(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return { ...defaults };
    }
    return {
      theme: valid.theme(value.theme) ? value.theme : defaults.theme,
      textSize: valid.textSize(value.textSize) ? value.textSize : defaults.textSize,
      contrast: valid.contrast(value.contrast) ? value.contrast : defaults.contrast,
      motion: typeof value.motion === 'boolean' ? value.motion : defaults.motion
    };
  }

  function readSaved() {
    try {
      return normalize(JSON.parse(window.localStorage.getItem(KEY) || 'null'));
    } catch (_) {
      return { ...defaults };
    }
  }

  function setStatus(message) {
    if (controls.status) controls.status.textContent = message;
  }

  function apply() {
    const theme = preferences.theme === 'system'
      ? (systemTheme && systemTheme.matches ? 'dark' : 'light')
      : preferences.theme;
    const motionAllowed = preferences.motion && !(reducedMotion && reducedMotion.matches);

    root.dataset.mozTheme = theme;
    root.dataset.mozTextSize = preferences.textSize;
    root.dataset.mozContrast = preferences.contrast;
    root.dataset.mozMotion = motionAllowed ? 'on' : 'off';
    root.style.colorScheme = theme;

    controls.theme.value = preferences.theme;
    controls.textSize.value = preferences.textSize;
    if (controls.contrast) controls.contrast.value = preferences.contrast;
    controls.motion.checked = preferences.motion;
  }

  function save(message = 'Preferências actualizadas e guardadas neste dispositivo.') {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(preferences));
      setStatus(message);
    } catch (_) {
      setStatus('Preferências aplicadas nesta sessão; o armazenamento local não está disponível.');
    }
    apply();
  }

  function reset() {
    preferences = { ...defaults };
    save('Definições repostas. O tema e o movimento seguem novamente o dispositivo.');
  }

  // O botão de reposição fica junto das opções, sem duplicar menus ou ocupar o cabeçalho.
  if (controls.status && !document.getElementById('mozResetPreferences')) {
    const resetButton = document.createElement('button');
    resetButton.type = 'button';
    resetButton.id = 'mozResetPreferences';
    resetButton.className = 'moz-site-preference-reset';
    resetButton.textContent = 'Repor definições';
    resetButton.addEventListener('click', reset);
    controls.status.insertAdjacentElement('beforebegin', resetButton);
  }

  controls.theme.addEventListener('change', () => {
    preferences.theme = valid.theme(controls.theme.value) ? controls.theme.value : defaults.theme;
    save();
  });
  controls.textSize.addEventListener('change', () => {
    preferences.textSize = valid.textSize(controls.textSize.value) ? controls.textSize.value : defaults.textSize;
    save();
  });
  if (controls.contrast) {
    controls.contrast.addEventListener('change', () => {
      preferences.contrast = valid.contrast(controls.contrast.value) ? controls.contrast.value : defaults.contrast;
      save();
    });
  }
  controls.motion.addEventListener('change', () => {
    preferences.motion = controls.motion.checked;
    save();
  });

  function watch(query, callback) {
    if (!query) return;
    if (typeof query.addEventListener === 'function') query.addEventListener('change', callback);
    else if (typeof query.addListener === 'function') query.addListener(callback);
  }

  watch(systemTheme, () => {
    if (preferences.theme === 'system') apply();
  });
  watch(reducedMotion, apply);

  // Mantém separadores do mesmo site sincronizados sem recarregar a página.
  window.addEventListener('storage', event => {
    if (event.key !== KEY) return;
    if (event.newValue === null) preferences = { ...defaults };
    else {
      try {
        preferences = normalize(JSON.parse(event.newValue));
      } catch (_) {
        preferences = { ...defaults };
      }
    }
    apply();
    setStatus('Definições actualizadas noutro separador.');
  });

  preferences = readSaved();
  apply();
  setStatus('As definições ficam guardadas neste dispositivo.');
})();