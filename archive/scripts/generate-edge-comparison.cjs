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
  await page.setViewport({ width: 1200, height: 900, deviceScaleFactor: 2 });

  const oldB64 = fs.readFileSync('public/logoGlyph.png').toString('base64');
  const newB64 = fs.readFileSync('public/logoEnhanced.png').toString('base64');

  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body {
            margin: 0;
            padding: 30px;
            background: #0f172a;
            color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }
          h1 { margin-top: 0; font-size: 24px; color: #fff; }
          .subtitle { color: #94a3b8; font-size: 14px; margin-bottom: 25px; }
          .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
          }
          .card {
            background: #1e293b;
            border-radius: 12px;
            padding: 20px;
            border: 1px solid #334155;
          }
          .card-title {
            font-size: 16px;
            font-weight: 600;
            margin-bottom: 12px;
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .tag-bad {
            background: rgba(239, 68, 68, 0.2);
            color: #f87171;
            padding: 3px 8px;
            border-radius: 4px;
            font-size: 12px;
          }
          .tag-good {
            background: rgba(34, 197, 94, 0.2);
            color: #4ade80;
            padding: 3px 8px;
            border-radius: 4px;
            font-size: 12px;
          }
          .preview-row {
            display: flex;
            gap: 20px;
            align-items: center;
            margin-bottom: 16px;
          }
          .preview-box {
            padding: 16px;
            border-radius: 8px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
          }
          .preview-box.dark {
            background: #071426;
            border: 1px solid #1e3a5f;
          }
          .preview-box.light {
            background: #ffffff;
            border: 1px solid #cbd5e1;
            color: #0f172a;
          }
          .caption { font-size: 11px; opacity: 0.8; }
          .zoom-section {
            margin-top: 15px;
            border-top: 1px solid #334155;
            padding-top: 15px;
          }
          .zoom-title { font-size: 13px; font-weight: 600; margin-bottom: 8px; color: #cbd5e1; }
          .zoom-view {
            width: 240px;
            height: 240px;
            overflow: hidden;
            border-radius: 8px;
            position: relative;
            background: #071426;
            border: 1px solid #38bdf8;
          }
          .zoom-view img {
            width: 960px; /* 6x zoom */
            height: 960px;
            position: absolute;
            image-rendering: pixelated;
          }
          .zoom-view.bottom-right img {
            right: -60px;
            bottom: -60px;
          }
          .notes {
            font-size: 12px;
            color: #94a3b8;
            margin-top: 10px;
            line-height: 1.4;
          }
        </style>
      </head>
      <body>
        <h1>Chartzee Logo Edge & Asset Inspection (Before vs. After)</h1>
        <div class="subtitle">Detailed inspection of squircle perimeter, transparency, and background de-fringing across themes and high magnification.</div>

        <div class="grid">
          <!-- BEFORE -->
          <div class="card">
            <div class="card-title">
              <span>Original Cropped Asset (logoGlyph.png)</span>
              <span class="tag-bad">Jagged Fringe & White Bands</span>
            </div>
            <div class="preview-row">
              <div class="preview-box dark">
                <span class="caption">On Dark Theme (#071426) - 1x</span>
                <img src="data:image/png;base64,${oldB64}" width="50" height="50"/>
              </div>
              <div class="preview-box light">
                <span class="caption" style="color:#0f172a;">On Light Theme (#FFFFFF) - 1x</span>
                <img src="data:image/png;base64,${oldB64}" width="50" height="50"/>
              </div>
            </div>
            <div class="zoom-section">
              <div class="zoom-title">High Zoom (6x) - Bottom & Right Edge on Dark Header:</div>
              <div class="zoom-view bottom-right">
                <img src="data:image/png;base64,${oldB64}" />
              </div>
              <div class="notes">
                <strong>Issues Visible:</strong> 9px wide solid light-colored band on the right and bottom edges from the un-cleared board background and shadow. Hard rectangular corners and cut-off letter fragments.
              </div>
            </div>
          </div>

          <!-- AFTER -->
          <div class="card">
            <div class="card-title">
              <span>Enhanced Clean Asset (logoEnhanced.png)</span>
              <span class="tag-good">De-fringed & Alpha-Matted</span>
            </div>
            <div class="preview-row">
              <div class="preview-box dark">
                <span class="caption">On Dark Theme (#071426) - 1x</span>
                <img src="data:image/png;base64,${newB64}" width="50" height="50"/>
              </div>
              <div class="preview-box light">
                <span class="caption" style="color:#0f172a;">On Light Theme (#FFFFFF) - 1x</span>
                <img src="data:image/png;base64,${newB64}" width="50" height="50"/>
              </div>
            </div>
            <div class="zoom-section">
              <div class="zoom-title">High Zoom (6x) - Bottom & Right Edge on Dark Header:</div>
              <div class="zoom-view bottom-right">
                <img src="data:image/png;base64,${newB64}" />
              </div>
              <div class="notes">
                <strong>Improvements:</strong> True squircle contour with smooth mathematical Hermite anti-aliasing. 100% transparent exterior with zero light fringe. Pure original internal highlights, Z-ribbon, chart bars, and lime dot preserved.
              </div>
            </div>
          </div>
        </div>
      </body>
    </html>
  `);

  const outPath = path.join(ARTIFACT_DIR, 'chartzee_logo_edge_comparison.png');
  await page.screenshot({ path: outPath, fullPage: true });
  console.log(`Saved comparison screenshot: ${outPath}`);

  await browser.close();
})();
