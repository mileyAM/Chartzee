const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's inspect Section 01 around x: 50..260, y: 30..250
  const scan = await page.evaluate(() => {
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

    // Let's find background color outside the squircle
    // At (40, 40)
    const bg1 = get(40, 40);
    const bg2 = get(260, 40);
    const bg3 = get(40, 240);
    const bg4 = get(260, 240);

    // Let's find the squircle boundary: where the color departs from the background
    // Scan horizontal center line at y = 132 from x = 60 to 260
    const hLine = [];
    for (let x = 70; x <= 255; x++) {
      const [r, g, b] = get(x, 132);
      hLine.push({ x, r, g, b });
    }

    // Scan vertical center line at x = 161 from y = 40 to 230
    const vLine = [];
    for (let y = 45; y <= 225; y++) {
      const [r, g, b] = get(161, y);
      vLine.push({ y, r, g, b });
    }

    return { bg1, bg2, bg3, bg4, hLine, vLine };
  });

  // Find left, right, top, bottom edges of the squircle on the center lines
  const leftEdge = scan.hLine.find(p => p.r < 230 || p.g < 230 || p.b < 230);
  const rightEdge = [...scan.hLine].reverse().find(p => p.r < 230 || p.g < 230 || p.b < 230);
  const topEdge = scan.vLine.find(p => p.r < 230 || p.g < 230 || p.b < 230);
  const bottomEdge = [...scan.vLine].reverse().find(p => p.r < 230 || p.g < 230 || p.b < 230);

  console.log('Squircle bounds on center axes:', {
    left: leftEdge,
    right: rightEdge,
    top: topEdge,
    bottom: bottomEdge,
    width: rightEdge.x - leftEdge.x + 1,
    height: bottomEdge.y - topEdge.y + 1
  });

  await browser.close();
})();
