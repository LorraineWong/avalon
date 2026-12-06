// Readable homepages and their guide links, without any production requests.
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.AVALON_PREVIEW_URL || 'http://localhost:4173';
const root = path.resolve(__dirname, '../..');
const locales = [['en','en'],['zh','zh-cn'],['zh-TW','zh-tw'],['ru','ru'],['es','es'],['pt','pt'],['vi','vi'],['ja','ja'],['ko','ko']];
(async () => {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  let checks = 0;
  try {
    const context = await browser.newContext({javaScriptEnabled: false, serviceWorkers: 'block'});
    await context.route('https://**', route => route.abort());
    const page = await context.newPage();
    let activeTheme = 'light';
    // A plain static local server has no Worker; emulate its homepage selection.
    // With JS disabled, set the theme in the fixture HTML before first paint.
    await context.route(base + '/?*', async route => {
      const url = new URL(route.request().url());
      if (url.pathname !== '/') return route.continue();
      const locale = locales.find(([id]) => id === url.searchParams.get('lang')) || locales[0];
      const file = locale[0] === 'en' ? 'index.html' : '_home/' + locale[1] + '/index.html';
      const html = fs.readFileSync(path.join(root, 'dist', file), 'utf8').replace('data-theme="light"', 'data-theme="' + activeTheme + '"');
      await route.fulfill({contentType: 'text/html', body: html});
    });
    fs.mkdirSync(path.join(root, '.local/home-review'), {recursive: true});
    for (const [id, route] of locales) for (const theme of ['light','dark']) for (const width of [320,1440]) {
      const label = `${id} ${theme} ${width}`;
      activeTheme = theme;
      await page.setViewportSize({width, height: 900});
      await page.goto(base + '/?lang=' + id);
      assert.ok(await page.locator('.static-home').isVisible(), label + ' readable without JS');
      assert.equal(await page.locator('h1').count(), 1, label + ' one H1');
      assert.equal(await page.locator('.static-steps li').count(), 3);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + ' no horizontal overflow');
      const styles = await page.locator('.static-main').evaluate(el => {
        const css = getComputedStyle(el), title = getComputedStyle(el.querySelector('h1'));
        return {size: parseFloat(css.fontSize), title: parseFloat(title.fontSize), family: title.fontFamily, color: css.color, token: css.getPropertyValue('--content-body').trim()};
      });
      assert.equal(styles.size, 15, label + ' public reading scale');
      assert.equal(styles.token, '15px');
      assert.ok(styles.title >= 28 && styles.title <= 38, label + ' shared title scale');
      if (['ru','vi','ja','ko'].includes(id)) assert.ok(styles.family.includes('Inter'), label + ' UI title family');
      const summary = page.locator('[data-home-copy="appQ"]');
      await summary.focus();
      await page.keyboard.press('Enter');
      assert.ok(await page.locator('[data-home-copy="appA"]').isVisible(), label + ' keyboard opens FAQ');
      await page.keyboard.press('Enter');
      assert.equal(await page.locator('details[open]').count(), 0, label + ' keyboard closes FAQ');
      if (['en','zh-TW','ru'].includes(id)) await page.screenshot({path: path.join(root, `.local/home-review/${id}-${theme}-${width}.png`), fullPage: true});
      const players = page.locator('[data-home-copy="playersText"] a').first();
      assert.equal(await players.getAttribute('href'), 'how-to-play/' + route + '/#players', label + ' language preserved');
      await players.click();
      assert.ok(page.url().endsWith('/how-to-play/' + route + '/#players'), label + ' guide navigation');
      assert.ok(await page.locator('#players').isVisible(), label + ' player section exists');
      checks++;
    }
    await context.close();
    const runtime = await browser.newContext({serviceWorkers: 'block'});
    await runtime.route('https://**', route => route.abort());
    const game = await runtime.newPage(), errors = [];
    game.on('pageerror', error => errors.push(error.message));
    for (const [id] of locales) for (const theme of ['light','dark']) for (const width of [320,1440]) {
      await game.setViewportSize({width, height: 900});
      await game.goto(base + '/dev/ui-preview.html?state=home&homeGate=fresh&lang=' + id);
      await game.locator('.home-gate [data-account-home="guest"]').waitFor();
      assert.ok(await game.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), id + ' sign-in choice no overflow');
      await game.locator('.home-gate [data-account-home="guest"]').click();
      await game.locator('#homeTab-join').waitFor();
      await game.evaluate(theme => document.documentElement.dataset.theme = theme, theme);
      assert.ok(await game.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), id + ' runtime no overflow');
      await game.locator('#homeTab-join').click();
      assert.equal(await game.locator('#joinCode').count(), 1, id + ' join control works');
      await game.locator('#homeTab-create').click();
      assert.equal(await game.locator('#joinCode').count(), 0, id + ' create control works');
      checks++;
    }
    assert.deepEqual(errors, [], 'no runtime page errors');
    await runtime.close();
    console.log(`Home: ${checks} language/theme/viewport cases passed; no-JS FAQ keyboard, localized guide links, public typography and fake-backend home controls.`);
  } finally {await browser.close();}
})().catch(error => {console.error(error);process.exitCode = 1;});
