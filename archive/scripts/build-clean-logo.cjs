const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  const base64Png = await page.evaluate(() => {
    const img = document.querySelector('img');
    const outSize = 160;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = outSize;
    outCanvas.height = outSize;
    const outCtx = outCanvas.getContext('2d');

    // Exact squircle geometry on the board:
    // Center: (157.25, 126.75)
    // halfW = 75.5, halfH = 73.25, radius = 32.0
    const centerX = 157.25;
    const centerY = 126.75;
    const halfW = 75.5;
    const halfH = 73.25;
    const radius = 32.0;

    const srcX = centerX - 80;
    const srcY = centerY - 80;

    outCtx.drawImage(img, srcX, srcY, outSize, outSize, 0, 0, outSize, outSize);

    const imgData = outCtx.getImageData(0, 0, outSize, outSize);
    const d = imgData.data;

    function sdfRoundedBox(px, py, w, h, r) {
      const qx = Math.abs(px) - (w - r);
      const qy = Math.abs(py) - (h - r);
      const outerX = Math.max(qx, 0);
      const outerY = Math.max(qy, 0);
      const innerX = Math.min(Math.max(qx, qy), 0);
      return Math.hypot(outerX, outerY) + innerX - r;
    }

    const bgR = 253, bgG = 253, bgB = 253;

    for (let y = 0; y < outSize; y++) {
      for (let x = 0; x < outSize; x++) {
        const idx = (y * outSize + x) * 4;
        const px = (x + 0.5) - 80;
        const py = (y + 0.5) - 80;

        const dist = sdfRoundedBox(px, py, halfW, halfH, radius);

        let alpha = 0;
        if (dist <= -0.5) {
          alpha = 1.0;
        } else if (dist >= 0.5) {
          alpha = 0.0;
        } else {
          // Smooth Hermite anti-aliasing
          const t = Math.max(0, Math.min(1, 0.5 - dist));
          alpha = t * t * (3 - 2 * t);
        }

        if (alpha <= 0.001) {
          d[idx] = 0;
          d[idx + 1] = 0;
          d[idx + 2] = 0;
          d[idx + 3] = 0;
        } else if (alpha < 0.999) {
          const r = d[idx];
          const g = d[idx + 1];
          const b = d[idx + 2];

          // Target foreground = (observed - (1-alpha)*bg) / alpha
          const unmixedR = Math.max(0, Math.min(255, Math.round((r - (1 - alpha) * bgR) / alpha)));
          const unmixedG = Math.max(0, Math.min(255, Math.round((g - (1 - alpha) * bgG) / alpha)));
          const unmixedB = Math.max(0, Math.min(255, Math.round((b - (1 - alpha) * bgB) / alpha)));

          d[idx] = unmixedR;
          d[idx + 1] = unmixedG;
          d[idx + 2] = unmixedB;
          d[idx + 3] = Math.round(alpha * 255);
        } else {
          d[idx + 3] = 255;
        }
      }
    }

    outCtx.putImageData(imgData, 0, 0);
    return outCanvas.toDataURL('image/png');
  });

  const b64 = base64Png.replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync('public/logoEnhanced.png', Buffer.from(b64, 'base64'));
  console.log('Saved clean enhanced logo to public/logoEnhanced.png');

  await browser.close();
})();
