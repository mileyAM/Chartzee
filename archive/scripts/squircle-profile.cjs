const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  const profile = await page.evaluate(() => {
    const img = document.querySelector('img');
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 682;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, 1024, 682).data;

    function get(x, y) {
      const idx = (y * 1024 + x) * 4;
      return [d[idx], d[idx+1], d[idx+2]];
    }

    const vSamples = [];
    for (let y = 190; y <= 225; y++) {
      vSamples.push({ y, p: get(161, y) });
    }

    // Also let's check what the squircle corners and radius are
    // Center of squircle is around x = 161
    // Top is y = 51. Where does the bottom of the squircle end?
    // Let's check y = 200..215 across x = 120..200
    const rowCheck = [];
    for (let y = 200; y <= 218; y++) {
      let nonWhite = 0;
      let darkText = 0;
      for (let x = 80; x <= 240; x++) {
        const [r, g, b] = get(x, y);
        if (r < 235 || g < 235 || b < 235) nonWhite++;
        if (r < 100 && g < 100 && b < 100) darkText++;
      }
      rowCheck.push({ y, nonWhite, darkText });
    }

    return { vSamples, rowCheck };
  });

  console.log('Vertical profile y=190..225:');
  console.dir(profile.vSamples);
  console.log('Row scan y=200..218:');
  console.dir(profile.rowCheck);

  await browser.close();
})();
