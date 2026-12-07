const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createServiceWorkerHarness({ failEssential = false, failOptional = false } = {}) {
  const handlers = {};
  const optionalAttempts = [];
  let essentialFiles = [];
  let skipWaitingCalled = false;

  const cache = {
    addAll: async (files) => {
      essentialFiles = Array.from(files);
      if (failEssential) throw new Error('essential shell unavailable');
    },
    add: async (file) => {
      optionalAttempts.push(file);
      if (failOptional && file === './campanhas.html') {
        throw new Error('optional page unavailable');
      }
    },
  };

  const sandbox = {
    self: {
      addEventListener: (name, handler) => { handlers[name] = handler; },
      skipWaiting: async () => { skipWaitingCalled = true; },
    },
    caches: { open: async () => cache },
  };

  const source = fs.readFileSync(path.join(__dirname, '../../sw.js'), 'utf8');
  vm.runInNewContext(source, sandbox);

  return {
    handlers,
    optionalAttempts,
    get essentialFiles() { return essentialFiles; },
    get skipWaitingCalled() { return skipWaitingCalled; },
  };
}

test('service worker installs even when a secondary cached page fails', async () => {
  const harness = createServiceWorkerHarness({ failOptional: true });
  let installPromise;
  harness.handlers.install({ waitUntil: (promise) => { installPromise = promise; } });

  await installPromise;

  expect(harness.essentialFiles).toContain('./index.html');
  expect(harness.essentialFiles).toContain('./offline.html');
  expect(harness.optionalAttempts).toContain('./campanhas.html');
  expect(harness.skipWaitingCalled).toBe(true);
});

test('service worker does not activate a new cache when essential shell files fail', async () => {
  const harness = createServiceWorkerHarness({ failEssential: true });
  let installPromise;
  harness.handlers.install({ waitUntil: (promise) => { installPromise = promise; } });

  await expect(installPromise).rejects.toThrow('essential shell unavailable');
  expect(harness.skipWaitingCalled).toBe(false);
});
