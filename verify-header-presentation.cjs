const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\amile\\.gemini\\antigravity-ide\\brain\\55f3a8c3-a1bf-4738-92f5-e53e9621bffb';
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });

  await page.goto('http://localhost:5174/', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));

  // Check initial theme (default is dark or light depending on localStorage)
  let currentTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'dark');
  console.log('Initial theme:', currentTheme);

  // If currently light, switch to dark first
  if (currentTheme === 'light') {
    const tBtn = await page.$('.theme-toggle-btn');
    if (tBtn) await tBtn.click();
    await new Promise(r => setTimeout(r, 400));
  }

  currentTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'dark');
  console.log('Active theme for dark capture:', currentTheme);

  // 1. Capture Dark Theme Actual-Size Header Close-Up
  const headerElem = await page.$('.chartzee-header');
  const darkHeaderPath = path.join(ARTIFACT_DIR, 'chartzee_header_dark_actual.png');
  await headerElem.screenshot({ path: darkHeaderPath });
  console.log(`Saved: ${darkHeaderPath}`);

  // 2. Capture Dark Theme High-Zoom Logo Close-Up (crop brand lockup with generous padding)
  const brandLockup = await page.$('.chartzee-brand-lockup');
  const darkLogoZoomPath = path.join(ARTIFACT_DIR, 'chartzee_header_logo_dark_zoom.png');
  await brandLockup.screenshot({ path: darkLogoZoomPath });
  console.log(`Saved: ${darkLogoZoomPath}`);

  // 3. Full App Screenshot (Dark Theme)
  const darkAppPath = path.join(ARTIFACT_DIR, 'chartzee_app_dark_verified.png');
  await page.screenshot({ path: darkAppPath, fullPage: false });
  console.log(`Saved: ${darkAppPath}`);

  // 4. Toggle to Light Theme
  const tBtn = await page.$('.theme-toggle-btn');
  if (tBtn) await tBtn.click();
  await new Promise(r => setTimeout(r, 500));

  const lightThemeActive = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  console.log('Active theme for light capture:', lightThemeActive);

  // 5. Capture Light Theme Actual-Size Header Close-Up
  const lightHeaderPath = path.join(ARTIFACT_DIR, 'chartzee_header_light_actual.png');
  await headerElem.screenshot({ path: lightHeaderPath });
  console.log(`Saved: ${lightHeaderPath}`);

  // 6. Capture Light Theme High-Zoom Logo Close-Up
  const lightLogoZoomPath = path.join(ARTIFACT_DIR, 'chartzee_header_logo_light_zoom.png');
  await brandLockup.screenshot({ path: lightLogoZoomPath });
  console.log(`Saved: ${lightLogoZoomPath}`);

  // 7. Full App Screenshot (Light Theme)
  const lightAppPath = path.join(ARTIFACT_DIR, 'chartzee_app_light_verified.png');
  await page.screenshot({ path: lightAppPath, fullPage: false });
  console.log(`Saved: ${lightAppPath}`);

  // 8. Hover state check
  const glyph = await page.$('.brand-glyph-container');
  await glyph.hover();
  await new Promise(r => setTimeout(r, 300));
  const hoverLogoPath = path.join(ARTIFACT_DIR, 'chartzee_logo_hover_light.png');
  await brandLockup.screenshot({ path: hoverLogoPath });
  console.log(`Saved: ${hoverLogoPath}`);

  // 9. Inspect styles and contrast metrics
  const metrics = await page.evaluate(() => {
    const glyphBox = document.querySelector('.brand-glyph-container').getBoundingClientRect();
    const chartBox = document.querySelector('.brand-wordmark-chart').getBoundingClientRect();
    const zeeBox = document.querySelector('.brand-wordmark-zee').getBoundingClientRect();
    const glyphStyle = window.getComputedStyle(document.querySelector('.brand-glyph-container'));
    const chartStyle = window.getComputedStyle(document.querySelector('.brand-wordmark-chart'));
    const zeeStyle = window.getComputedStyle(document.querySelector('.brand-wordmark-zee'));

    return {
      glyph: { width: glyphBox.width, height: glyphBox.height, boxShadow: glyphStyle.boxShadow, border: glyphStyle.border },
      wordmark: {
        chartColor: chartStyle.color,
        chartFontSize: chartStyle.fontSize,
        zeeFontSize: zeeStyle.fontSize,
        zeeBackground: zeeStyle.backgroundImage || zeeStyle.background,
        gapBetweenGlyphAndWordmark: chartBox.left - glyphBox.right
      }
    };
  });

  console.log('\n--- Logo & Header Presentation Metrics ---');
  console.dir(metrics, { depth: null });

  await browser.close();
  console.log('--- Verification Complete! ---');
})();
