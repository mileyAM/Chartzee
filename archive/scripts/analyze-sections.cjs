const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  
  for (const name of ['board_sec01_primary', 'board_sec02_icons', 'board_bottom_dark', 'board_top_right']) {
    const b64 = fs.readFileSync(`public/${name}.png`).toString('base64');
    await page.setContent(`<img id="im" src="data:image/png;base64,${b64}"/>`);
    const info = await page.evaluate(() => {
      const im = document.getElementById('im');
      const c = document.createElement('canvas');
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(im, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      
      let lightPixels = 0, coloredPixels = 0;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i+1], b = d[i+2];
        if (r > 150 && g > 150 && b > 150) lightPixels++;
        if (Math.abs(r - g) > 25 || Math.abs(g - b) > 25) coloredPixels++;
      }
      return { w: c.width, h: c.height, lightPixels, coloredPixels };
    });
    console.log(name, info);
  }

  await browser.close();
})();
