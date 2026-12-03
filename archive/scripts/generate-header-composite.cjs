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
  await page.setViewport({ width: 1200, height: 700, deviceScaleFactor: 2 });

  const darkHeaderB64 = fs.readFileSync(path.join(ARTIFACT_DIR, 'chartzee_header_dark_actual.png')).toString('base64');
  const lightHeaderB64 = fs.readFileSync(path.join(ARTIFACT_DIR, 'chartzee_header_light_actual.png')).toString('base64');

  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            margin: 0;
            padding: 30px;
            background: #0b1329;
            color: #f1f5f9;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }
          h2 { font-size: 20px; margin-top: 0; margin-bottom: 6px; color: #fff; }
          .sub { color: #94a3b8; font-size: 13px; margin-bottom: 24px; }
          .section {
            margin-bottom: 30px;
          }
          .label {
            font-size: 13px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            margin-bottom: 10px;
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .badge {
            font-size: 11px;
            padding: 2px 8px;
            border-radius: 4px;
            text-transform: none;
            letter-spacing: 0;
          }
          .badge-dark { background: rgba(0, 217, 238, 0.15); color: #00d9ee; border: 1px solid rgba(0, 217, 238, 0.3); }
          .badge-light { background: #e0f2fe; color: #0284c7; border: 1px solid #7dd3fc; }
          .header-frame {
            border-radius: 10px;
            overflow: hidden;
            border: 1px solid #334155;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35);
          }
          .header-frame img {
            width: 100%;
            display: block;
          }
        </style>
      </head>
      <body>
        <h2>Chartzee Refined Header Presentation (Actual Size)</h2>
        <div class="sub">Enhanced squircle icon (38px, de-fringed, transparent alpha), balanced 12px wordmark gap, radiant dark-mode ZEE gradient, and clear light-mode presentation.</div>

        <div class="section">
          <div class="label">
            <span>Dark Theme Header</span>
            <span class="badge badge-dark">Brightened Cyan-Blue-Violet "ZEE" Gradient + Subtle Restrained Glow</span>
          </div>
          <div class="header-frame">
            <img src="data:image/png;base64,${darkHeaderB64}" />
          </div>
        </div>

        <div class="section">
          <div class="label" style="color: #cbd5e1;">
            <span>Light Theme Header</span>
            <span class="badge badge-light">Crisp Contrast + Balanced Spacing + Restrained Soft Shadow</span>
          </div>
          <div class="header-frame">
            <img src="data:image/png;base64,${lightHeaderB64}" />
          </div>
        </div>
      </body>
    </html>
  `);

  const outPath = path.join(ARTIFACT_DIR, 'chartzee_header_actual_both_themes.png');
  await page.screenshot({ path: outPath, fullPage: true });
  console.log(`Saved: ${outPath}`);

  await browser.close();
})();
