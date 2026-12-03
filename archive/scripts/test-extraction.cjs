const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's analyze Section 01 in detail:
  // We want to extract the squircle cleanly with smooth anti-aliased edges and 0 fringe.
  const result = await page.evaluate(() => {
    const img = document.querySelector('img');
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = 1024;
    fullCanvas.height = 682;
    const fullCtx = fullCanvas.getContext('2d');
    fullCtx.drawImage(img, 0, 0);

    // Section 01 squircle exact coordinates on the board:
    // Left edge of squircle body: 81
    // Right edge of squircle body: 233  (width = 153)
    // Top edge of squircle body: 53
    // Bottom edge of squircle body: 200 (height = 148)
    // Center: X = 157, Y = 126.5
    // Let's create an output canvas of size 160 x 160 with center at (80, 80).
    const outSize = 160;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = outSize;
    outCanvas.height = outSize;
    const outCtx = outCanvas.getContext('2d');
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';

    // Source rect on board:
    const srcX = 157 - 80; // 77
    const srcY = Math.round(126.5 - 80); // 47
    const srcW = 160;
    const srcH = 160;

    // Draw source region to outCanvas
    outCtx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, outSize, outSize);

    // Get pixel data
    const imgData = outCtx.getImageData(0, 0, outSize, outSize);
    const d = imgData.data;

    // Inside outCanvas:
    // The squircle center is at (80, 80).
    // Width is ~153 (from x = 81-77 = 4 to x = 233-77 = 156)
    // Height is ~148 (from y = 53-47 = 6 to y = 200-47 = 153)
    // Half-width ~ 76.5, Half-height ~ 74
    // The squircle has rounded corners. In SVG / CSS, border-radius is ~ 38px (0.25 of size).

    return { srcX, srcY, srcW, srcH, outSize };
  });

  console.log('Test extraction geometry:', result);
  await browser.close();
})();
