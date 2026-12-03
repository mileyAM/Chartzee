const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();

  // Create an HTML page displaying all crops with descriptions
  await page.setContent(`
    <!DOCTYPE html>
    <html>
      <body style="background:#333; color:#fff; font-family:sans-serif; display:flex; gap:20px; flex-wrap:wrap; padding:20px;">
        <div>
          <h3>Cluster 1: Section 01 (Primary)</h3>
          <img src="data:image/png;base64,${fs.readFileSync('public/crop_cluster1_sec01.png').toString('base64')}"/>
        </div>
        <div>
          <h3>Cluster 2: Section 02 Dark</h3>
          <img src="data:image/png;base64,${fs.readFileSync('public/crop_cluster2_dark.png').toString('base64')}"/>
        </div>
        <div>
          <h3>Cluster 3: Section 02 Light</h3>
          <img src="data:image/png;base64,${fs.readFileSync('public/crop_cluster3_light.png').toString('base64')}"/>
        </div>
        <div>
          <h3>Cluster 4: Mid</h3>
          <img src="data:image/png;base64,${fs.readFileSync('public/crop_cluster4_mid.png').toString('base64')}"/>
        </div>
        <div>
          <h3>Cluster 5: Top Right</h3>
          <img src="data:image/png;base64,${fs.readFileSync('public/crop_cluster5_topright.png').toString('base64')}"/>
        </div>
      </body>
    </html>
  `);

  await page.screenshot({ path: 'public/all_crops_view.png', fullPage: true });
  console.log('Saved public/all_crops_view.png');

  await browser.close();
})();
