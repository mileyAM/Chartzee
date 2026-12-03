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

  // Ensure dark theme first
  let theme = await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'dark');
  if (theme === 'light') {
    const tBtn = await page.$('.theme-toggle-btn');
    if (tBtn) await tBtn.click();
    await new Promise(r => setTimeout(r, 400));
  }

  // 1. Click "New" button in header to clear data and trigger the Welcome screen
  const newBtn = await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.btn-header'));
    const b = btns.find(btn => btn.textContent.includes('New'));
    if (b) {
      b.click();
      return true;
    }
    return false;
  });
  console.log('Clicked "New" button:', newBtn);
  await new Promise(r => setTimeout(r, 500));

  // Check if .empty-state-canvas is visible
  const emptyCard = await page.$('.empty-state-canvas');
  if (emptyCard) {
    // 2. Capture dark theme welcome screen close-up
    const darkEmptyPath = path.join(ARTIFACT_DIR, 'chartzee_welcome_empty_dark_fixed.png');
    await emptyCard.screenshot({ path: darkEmptyPath });
    console.log(`Saved: ${darkEmptyPath}`);

    // High zoom on the icon itself
    const iconElem = await page.$('.empty-state-brand-icon');
    if (iconElem) {
      const darkIconZoomPath = path.join(ARTIFACT_DIR, 'chartzee_welcome_icon_dark_zoom.png');
      await iconElem.screenshot({ path: darkIconZoomPath });
      console.log(`Saved: ${darkIconZoomPath}`);
    }

    // 3. Toggle to Light Theme
    const tBtn = await page.$('.theme-toggle-btn');
    if (tBtn) await tBtn.click();
    await new Promise(r => setTimeout(r, 500));

    // 4. Capture light theme welcome screen close-up
    const lightEmptyPath = path.join(ARTIFACT_DIR, 'chartzee_welcome_empty_light_fixed.png');
    await emptyCard.screenshot({ path: lightEmptyPath });
    console.log(`Saved: ${lightEmptyPath}`);

    // Toggle back to dark
    if (tBtn) await tBtn.click();
    await new Promise(r => setTimeout(r, 500));
  } else {
    console.log('Empty card not found after New button, clearing textarea directly');
    const textarea = await page.$('.source-textarea');
    if (textarea) {
      await textarea.click({ clickCount: 3 });
      await page.keyboard.press('Backspace');
      await new Promise(r => setTimeout(r, 500));
      const card2 = await page.$('.empty-state-canvas');
      if (card2) {
        const darkEmptyPath = path.join(ARTIFACT_DIR, 'chartzee_welcome_empty_dark_fixed.png');
        await card2.screenshot({ path: darkEmptyPath });
        console.log(`Saved: ${darkEmptyPath}`);
      }
    }
  }

  // 5. Open and inspect Export Modal logo
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.btn-header'));
    const exp = btns.find(b => b.textContent.includes('Export'));
    if (exp) exp.click();
  });
  await new Promise(r => setTimeout(r, 500));

  const exportModal = await page.$('.modal-export');
  if (exportModal) {
    const expPath = path.join(ARTIFACT_DIR, 'chartzee_export_modal_logo_verified.png');
    await exportModal.screenshot({ path: expPath });
    console.log(`Saved: ${expPath}`);

    // Close modal
    const closeBtn = await page.$('.btn-modal-close');
    if (closeBtn) await closeBtn.click();
    await new Promise(r => setTimeout(r, 300));
  }

  // 6. Open Examples Modal
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.btn-header'));
    const ex = btns.find(b => b.textContent.includes('Examples'));
    if (ex) ex.click();
  });
  await new Promise(r => setTimeout(r, 500));

  const examplesModal = await page.$('.modal-examples');
  if (examplesModal) {
    const exPath = path.join(ARTIFACT_DIR, 'chartzee_examples_modal_logo_verified.png');
    await examplesModal.screenshot({ path: exPath });
    console.log(`Saved: ${exPath}`);

    // Click the first sample to load data back into the app
    const firstSample = await page.$('.sample-card');
    if (firstSample) await firstSample.click();
    await new Promise(r => setTimeout(r, 500));
  }

  // 7. Full app screenshot with data loaded in Dark Mode
  const appFullDark = path.join(ARTIFACT_DIR, 'chartzee_full_app_dark_final.png');
  await page.screenshot({ path: appFullDark, fullPage: false });
  console.log(`Saved: ${appFullDark}`);

  await browser.close();
  console.log('--- Verification of All Logo Spots Complete! ---');
})();
