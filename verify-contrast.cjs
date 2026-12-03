const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:\\Users\\amile\\.gemini\\antigravity-ide\\brain\\55f3a8c3-a1bf-4738-92f5-e53e9621bffb';

// Helper to calculate relative luminance according to WCAG 2.1
function getLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrast(rgb1, rgb2) {
  const l1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
  const l2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function parseRgb(colorStr) {
  const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return { r: 0, g: 0, b: 0 };
  return { r: parseInt(match[1], 10), g: parseInt(match[2], 10), b: parseInt(match[3], 10) };
}

(async () => {
  console.log('--- Starting Chartzee Light Theme Contrast & Verification Suite ---');

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    defaultViewport: { width: 1440, height: 900, deviceScaleFactor: 2 }
  });

  const page = await browser.newPage();
  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  await page.goto('http://localhost:5174/', { waitUntil: 'networkidle0' });
  await page.waitForSelector('.brand-wordmark-chart', { timeout: 10000 });

  // 1. Switch to Light Mode
  await page.click('.theme-toggle-btn');
  await new Promise(r => setTimeout(r, 600));

  const currentTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  console.log(`Current theme: ${currentTheme}`);

  // 2. Measure actual contrast of key Light Theme elements
  const contrastAudit = await page.evaluate(() => {
    function parseRgb(str) {
      const match = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!match) return { r: 0, g: 0, b: 0 };
      return { r: parseInt(match[1], 10), g: parseInt(match[2], 10), b: parseInt(match[3], 10) };
    }

    function getLuminance(r, g, b) {
      const [rs, gs, bs] = [r, g, b].map(c => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }

    function getContrast(rgb1, rgb2) {
      const l1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
      const l2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      return (lighter + 0.05) / (darker + 0.05);
    }

    const results = [];

    // Helper to evaluate an element
    function checkElement(selector, name, minRequired = 4.5, bgOverride = null) {
      const el = document.querySelector(selector);
      if (!el) {
        results.push({ name, selector, found: false });
        return;
      }
      const cs = window.getComputedStyle(el);
      const fgRgb = parseRgb(cs.color);
      let bgRgb = bgOverride ? parseRgb(bgOverride) : parseRgb(cs.backgroundColor);
      // If background is transparent (r=0,g=0,b=0,a=0), climb parents
      if (cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent') {
        let parent = el.parentElement;
        while (parent && (window.getComputedStyle(parent).backgroundColor === 'rgba(0, 0, 0, 0)' || window.getComputedStyle(parent).backgroundColor === 'transparent')) {
          parent = parent.parentElement;
        }
        if (parent) {
          bgRgb = parseRgb(window.getComputedStyle(parent).backgroundColor);
        } else {
          bgRgb = { r: 245, g: 248, b: 252 }; // default light app bg
        }
      }

      const ratio = getContrast(fgRgb, bgRgb);
      results.push({
        name,
        selector,
        found: true,
        fg: cs.color,
        bg: bgOverride || cs.backgroundColor,
        effectiveBg: `rgb(${bgRgb.r}, ${bgRgb.g}, ${bgRgb.b})`,
        ratio: Number(ratio.toFixed(2)),
        passes: ratio >= minRequired,
        minRequired
      });
    }

    // 1. Primary Button (Export button)
    checkElement('.btn-header-export', 'Primary Button (Export button in Header)', 4.5);

    // 2. Selected View Tab (Active tab)
    checkElement('.view-tab.is-active', 'Selected Tab in Canvas Header', 4.5);

    // 3. Brand Wordmark (CHART)
    checkElement('.brand-wordmark-chart', 'Header Wordmark (CHART)', 4.5);

    // 4. Header buttons
    checkElement('.btn-header', 'Standard Header Navigation Button', 4.5);

    // 5. Source tab active
    checkElement('.source-tab-btn.is-active', 'Source Panel Active Tab', 4.5);

    // 6. Source tab inactive
    checkElement('.source-tab-btn:not(.is-active)', 'Source Panel Inactive Tab', 4.5);

    // 7. Legend Pill Active
    checkElement('.legend-pill', 'Chart Legend Pill', 4.5);

    return results;
  });

  console.log('\n--- Initial Contrast Audit (Light Mode) ---');
  for (const item of contrastAudit) {
    if (item.found) {
      console.log(`[${item.passes ? 'PASS' : 'FAIL'}] ${item.name}: ${item.ratio}:1 (Required: ${item.minRequired}:1) - FG: ${item.fg} on ${item.effectiveBg}`);
    } else {
      console.log(`[SKIP] ${item.name} not currently visible`);
    }
  }

  // 3. Click Recommendations/Suggestions Tab in Source Panel to check "High Precision" / "Trend & Continuity" badges
  const tabs = await page.$$('.source-tab-btn');
  if (tabs.length >= 2) {
    await tabs[1].click(); // Suggestions / recommendations tab
    await new Promise(r => setTimeout(r, 400));
  }

  const recBadgeAudit = await page.evaluate(() => {
    function parseRgb(str) {
      const match = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!match) return { r: 0, g: 0, b: 0 };
      return { r: parseInt(match[1], 10), g: parseInt(match[2], 10), b: parseInt(match[3], 10) };
    }
    function getLuminance(r, g, b) {
      const [rs, gs, bs] = [r, g, b].map(c => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }
    function getContrast(rgb1, rgb2) {
      const l1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
      const l2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    const badges = Array.from(document.querySelectorAll('.rec-badge'));
    return badges.map(b => {
      const cs = window.getComputedStyle(b);
      const fg = parseRgb(cs.color);
      const bg = parseRgb(cs.backgroundColor);
      const ratio = getContrast(fg, bg);
      return {
        text: b.textContent.trim(),
        fg: cs.color,
        bg: cs.backgroundColor,
        ratio: Number(ratio.toFixed(2)),
        passes: ratio >= 4.5
      };
    });
  });

  console.log('\n--- Recommendation Badges Audit (Light Mode) ---');
  for (const b of recBadgeAudit) {
    console.log(`[${b.passes ? 'PASS' : 'FAIL'}] Badge "${b.text}": ${b.ratio}:1 (FG: ${b.fg} on BG: ${b.bg})`);
  }

  // Capture screenshot: Source panel recommendations with high contrast badges
  const lightRecsPath = path.join(ARTIFACT_DIR, 'chartzee_light_source_recs_corrected.png');
  await page.screenshot({ path: lightRecsPath, fullPage: false });
  console.log(`Saved screenshot: ${lightRecsPath}`);

  // Switch back to Data tab in Source Panel
  if (tabs.length >= 1) {
    await tabs[0].click();
    await new Promise(r => setTimeout(r, 400));
  }

  // 4. Capture Desktop Light Mode Chart View
  const lightChartPath = path.join(ARTIFACT_DIR, 'chartzee_light_chart_corrected.png');
  await page.screenshot({ path: lightChartPath, fullPage: false });
  console.log(`Saved screenshot: ${lightChartPath}`);

  // 5. Switch to Dashboard View to verify light theme KPI cards & cross-filtering
  await page.click('.view-tab:nth-child(2)'); // Dashboard tab
  await new Promise(r => setTimeout(r, 600));

  const kpiIconAudit = await page.evaluate(() => {
    function parseRgb(str) {
      const match = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!match) return { r: 0, g: 0, b: 0 };
      return { r: parseInt(match[1], 10), g: parseInt(match[2], 10), b: parseInt(match[3], 10) };
    }
    function getLuminance(r, g, b) {
      const [rs, gs, bs] = [r, g, b].map(c => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }
    function getContrast(rgb1, rgb2) {
      const l1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
      const l2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    const cards = Array.from(document.querySelectorAll('.kpi-card'));
    return cards.map(c => {
      const icon = c.querySelector('.kpi-icon-wrapper');
      const title = c.querySelector('.kpi-title');
      const csIcon = window.getComputedStyle(icon);
      const csCard = window.getComputedStyle(c);
      const ratio = getContrast(parseRgb(csIcon.color), parseRgb(csIcon.backgroundColor));
      return {
        title: title ? title.textContent.trim() : 'KPI',
        fg: csIcon.color,
        bg: csIcon.backgroundColor,
        ratio: Number(ratio.toFixed(2)),
        passes: ratio >= 3.0 // Icons need >= 3:1 graphical contrast
      };
    });
  });

  console.log('\n--- KPI Icon Audit (Light Mode) ---');
  for (const k of kpiIconAudit) {
    console.log(`[${k.passes ? 'PASS' : 'FAIL'}] KPI "${k.title}": ${k.ratio}:1 (FG: ${k.fg} on BG: ${k.bg})`);
  }

  // Cross-filter test in Dashboard
  const donutSlice = await page.$('.donut-segment');
  if (donutSlice) {
    await donutSlice.click();
    await new Promise(r => setTimeout(r, 400));
  }

  const lightDashboardPath = path.join(ARTIFACT_DIR, 'chartzee_light_dashboard_corrected.png');
  await page.screenshot({ path: lightDashboardPath, fullPage: false });
  console.log(`Saved screenshot: ${lightDashboardPath}`);

  // 6. Test Export Modal in Light Mode
  await page.click('.btn-header-export');
  await new Promise(r => setTimeout(r, 500));
  await page.waitForSelector('.modal-export');

  const exportBtnAudit = await page.evaluate(() => {
    function parseRgb(str) {
      const match = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!match) return { r: 0, g: 0, b: 0 };
      return { r: parseInt(match[1], 10), g: parseInt(match[2], 10), b: parseInt(match[3], 10) };
    }
    function getLuminance(r, g, b) {
      const [rs, gs, bs] = [r, g, b].map(c => {
        c = c / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    }
    function getContrast(rgb1, rgb2) {
      const l1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
      const l2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    }

    const btn = document.querySelector('.btn-export-action');
    if (!btn) return null;
    const cs = window.getComputedStyle(btn);
    const ratio = getContrast(parseRgb(cs.color), parseRgb(cs.backgroundColor));
    return {
      text: btn.textContent.trim(),
      fg: cs.color,
      bg: cs.backgroundColor,
      ratio: Number(ratio.toFixed(2)),
      passes: ratio >= 4.5
    };
  });

  if (exportBtnAudit) {
    console.log(`\n--- Export Button Audit: [${exportBtnAudit.passes ? 'PASS' : 'FAIL'}] ${exportBtnAudit.text}: ${exportBtnAudit.ratio}:1 (FG: ${exportBtnAudit.fg} on BG: ${exportBtnAudit.bg})`);
  }

  const lightExportPath = path.join(ARTIFACT_DIR, 'chartzee_light_export_corrected.png');
  await page.screenshot({ path: lightExportPath, fullPage: false });
  console.log(`Saved screenshot: ${lightExportPath}`);

  // Close modal
  await page.click('.btn-modal-close');
  await new Promise(r => setTimeout(r, 400));

  // 7. Capture Header Logo Closeup to verify clean icon crop without cut-off lettering
  const headerLogoEl = await page.$('.chartzee-brand-lockup');
  if (headerLogoEl) {
    const logoCloseupPath = path.join(ARTIFACT_DIR, 'chartzee_header_logo_closeup.png');
    await headerLogoEl.screenshot({ path: logoCloseupPath });
    console.log(`Saved screenshot: ${logoCloseupPath}`);
  }

  // 8. Test Dark Mode to ensure preservation of dark theme
  await page.click('.theme-toggle-btn');
  await new Promise(r => setTimeout(r, 500));
  await page.click('.view-tab:nth-child(1)'); // Back to Chart view
  await new Promise(r => setTimeout(r, 500));

  const darkChartPath = path.join(ARTIFACT_DIR, 'chartzee_dark_chart_verified.png');
  await page.screenshot({ path: darkChartPath, fullPage: false });
  console.log(`Saved screenshot: ${darkChartPath}`);

  // 9. Mobile Responsive Viewport (390px, Light Mode)
  await page.click('.theme-toggle-btn'); // Switch to Light Mode for mobile
  await new Promise(r => setTimeout(r, 400));
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await new Promise(r => setTimeout(r, 500));

  const mobileLightPath = path.join(ARTIFACT_DIR, 'chartzee_mobile_light_corrected.png');
  await page.screenshot({ path: mobileLightPath, fullPage: false });
  console.log(`Saved screenshot: ${mobileLightPath}`);

  console.log(`\nTotal uncaught console errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    console.error('Errors:', consoleErrors);
  }

  // Save audit report JSON
  const auditReport = {
    timestamp: new Date().toISOString(),
    lightContrastAudit: contrastAudit,
    recommendationBadges: recBadgeAudit,
    kpiIcons: kpiIconAudit,
    exportButton: exportBtnAudit,
    consoleErrorsCount: consoleErrors.length,
    allPassed: contrastAudit.every(c => !c.found || c.passes) &&
               recBadgeAudit.every(b => b.passes) &&
               kpiIconAudit.every(k => k.passes) &&
               (!exportBtnAudit || exportBtnAudit.passes) &&
               consoleErrors.length === 0
  };

  fs.writeFileSync(path.join(ARTIFACT_DIR, 'contrast_audit_report.json'), JSON.stringify(auditReport, null, 2));
  console.log('Saved contrast_audit_report.json');

  await browser.close();
  console.log('--- Verification Complete! ---');
})();
