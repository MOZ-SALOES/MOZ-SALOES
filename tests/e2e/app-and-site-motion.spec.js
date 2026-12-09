const { test, expect } = require('@playwright/test');

test('app panels animate smoothly and disable motion when requested', async ({ page }) => {
  await page.goto('/app.html');
  const motion = await page.evaluate(() => {
    const screen = document.querySelector('#screen-home');
    const css = getComputedStyle(screen);
    return { animationName: css.animationName, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches };
  });
  expect(motion.animationName).toContain('mozAppScreenEnter');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await page.locator('#screen-home').evaluate(node => getComputedStyle(node).animationName);
  expect(reduced).toBe('none');
});

test('public website has restrained entrance motion and reduced-motion fallback', async ({ page }) => {
  await page.goto('/');
  const initial = await page.locator('.hero').evaluate(node => getComputedStyle(node).animationName);
  expect(initial).toContain('mozSiteIntro');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await page.locator('.hero').evaluate(node => getComputedStyle(node).animationName);
  expect(reduced).toBe('none');
  await expect(page.locator('#moz-motion-polish')).toBeAttached();
});
