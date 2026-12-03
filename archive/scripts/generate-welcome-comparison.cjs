const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\amile\\.gemini\\antigravity-ide\\brain\\55f3a8c3-a1bf-4738-92f5-e53e9621bffb';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1000, height: 600, deviceScaleFactor: 2 });

  const darkFixedB64 = fs.readFileSync(path.join(ARTIFACT_DIR, 'chartzee_welcome_empty_dark_fixed.png')).toString('base64');
  const lightFixedB64 = fs.readFileSync(path.join(ARTIFACT_DIR, 'chartzee_welcome_empty_light_fixed.png')).toString('base64');

  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            margin: 0;
            padding: 30px;
            background: #071426;
            color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }
          h2 { font-size: 20px; margin-top: 0; color: #fff; }
          .sub { color: #94a3b8; font-size: 13px; margin-bottom: 25px; }
          .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
          }
          .card {
            background: #0d223f;
            border-radius: 12px;
            padding: 20px;
            border: 1px solid rgba(0, 217, 238, 0.2);
            display: flex;
            flex-direction: column;
            align-items: center;
          }
          .card.light-card {
            background: #e2e8f0;
            border: 1px solid #cbd5e1;
          }
          .title {
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 14px;
            color: #38bdf8;
            align-self: flex-start;
          }
          .title.light-title { color: #0369a1; }
          .card img {
            max-width: 100%;
            border-radius: 16px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
          }
        </style>
      </head>
      <body>
        <h2>Welcome Screen ("See What Matters") - All Spots Fixed</h2>
        <div class="sub">Verification that the welcome empty state card now renders the clean, de-fringed enhanced mark in both dark and light modes.</div>
        <div class="grid">
          <div class="card">
            <span class="title">Dark Theme Welcome Screen</span>
            <img src="data:image/png;base64,${darkFixedB64}" />
          </div>
          <div class="card light-card">
            <span class="title light-title">Light Theme Welcome Screen</span>
            <img src="data:image/png;base64,${lightFixedB64}" />
          </div>
        </div>
      </body>
    </html>
  `);

  const outPath = path.join(ARTIFACT_DIR, 'chartzee_welcome_screens_fixed_comparison.png');
  await page.screenshot({ path: outPath, fullPage: true });
  console.log(`Saved: ${outPath}`);

  await browser.close();
})();
