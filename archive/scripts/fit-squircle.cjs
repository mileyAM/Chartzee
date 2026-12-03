const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  const fitAnalysis = await page.evaluate(() => {
    const img = document.querySelector('img');
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 77, 47, 160, 160, 0, 0, 160, 160);
    const d = ctx.getImageData(0, 0, 160, 160).data;

    function get(x, y) {
      if (x < 0 || x >= 160 || y < 0 || y >= 160) return [255, 255, 255];
      const i = (y * 160 + x) * 4;
      return [d[i], d[i+1], d[i+2]];
    }

    // Inside (77, 47), center is (80, 79.5)
    // Let's test rounded rect parameters:
    // cx, cy, width, height, radius
    // Test for cx ~ 80, cy ~ 79.5, halfW ~ 75, halfH ~ 74, r ~ 36
    // Measure edge gradient magnitude
    function edgeScore(cx, cy, halfW, halfH, r) {
      let score = 0;
      let count = 0;
      // sample 360 angles
      for (let angle = 0; angle < 360; angle += 1) {
        const rad = (angle * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        // find intersection with rounded rect
        // using raymarching on signed distance function of rounded box
        let dist = 0;
        for (let step = 0; step < 120; step++) {
          const px = dist * cos;
          const py = dist * sin;
          // sdf of rounded box
          const qx = Math.abs(px) - (halfW - r);
          const qy = Math.abs(py) - (halfH - r);
          const dBox = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
          if (Math.abs(dBox) < 0.2) {
            break;
          }
          dist += dBox;
        }

        const borderX = Math.round(cx + dist * cos);
        const borderY = Math.round(cy + dist * sin);

        // sample gradient along normal
        const pInside = get(Math.round(cx + (dist - 1.5) * cos), Math.round(cy + (dist - 1.5) * sin));
        const pOutside = get(Math.round(cx + (dist + 1.5) * cos), Math.round(cy + (dist + 1.5) * sin));

        const lumIn = (0.299 * pInside[0] + 0.587 * pInside[1] + 0.114 * pInside[2]) / 255;
        const lumOut = (0.299 * pOutside[0] + 0.587 * pOutside[1] + 0.114 * pOutside[2]) / 255;

        // Outside should be background (lum > 0.9), Inside should be darker
        const grad = lumOut - lumIn;
        score += grad;
        count++;
      }
      return score / count;
    }

    let bestScore = -1;
    let bestParams = null;

    for (let halfW = 74; halfW <= 77; halfW += 0.5) {
      for (let halfH = 72; halfH <= 75; halfH += 0.5) {
        for (let r = 32; r <= 38; r += 1) {
          const s = edgeScore(80, 79.5, halfW, halfH, r);
          if (s > bestScore) {
            bestScore = s;
            bestParams = { halfW, halfH, r, score: s };
          }
        }
      }
    }

    return bestParams;
  });

  console.log('Best fitting rounded box parameters:', fitAnalysis);
  await browser.close();
})();
