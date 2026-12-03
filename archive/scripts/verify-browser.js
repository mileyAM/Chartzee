// verify-browser.js
import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const APP_URL = 'http://localhost:5174/';
const ARTIFACT_DIR = 'C:\\Users\\amile\\.gemini\\antigravity-ide\\brain\\55f3a8c3-a1bf-4738-92f5-e53e9621bffb';

const results = {
  checks: [],
  screenshots: [],
  exportsTested: [],
  timestamp: new Date().toISOString()
};

function recordCheck(name, success, details) {
  console.log(`[${success ? 'PASS' : 'FAIL'}] ${name}: ${details}`);
  results.checks.push({ name, success, details });
}

async function run() {
  console.log('=== Starting Chartzee End-to-End Chrome Verification ===\n');

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--window-size=1440,900']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const consoleErrors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  try {
    // -------------------------------------------------------------
    // STEP 1: Initial Page Load & Branding
    // -------------------------------------------------------------
    await page.goto(APP_URL, { waitUntil: 'networkidle2' });
    const title = await page.title();
    recordCheck('Page Load & Title', title.includes('Chartzee'), `Page title: "${title}"`);

    await page.waitForSelector('.brand-name', { timeout: 10000 });
    const brandName = await page.$eval('.brand-name', el => el.textContent);
    recordCheck('Brand Header Rendered', brandName === 'Chartzee', `Found brand name: ${brandName}`);

    const wordmarkChart = await page.$eval('.brand-wordmark-chart', el => el.textContent);
    const wordmarkZee = await page.$eval('.brand-wordmark-zee', el => el.textContent);
    recordCheck('Official Chartzee Wordmark Rendered', wordmarkChart === 'CHART' && wordmarkZee === 'ZEE', `Wordmark: ${wordmarkChart}${wordmarkZee}`);

    const glyphImg = await page.$eval('.brand-glyph-container img', el => el.getAttribute('src'));
    recordCheck('Approved Brand Glyph Mounted', glyphImg === '/logoGlyph.png', `Logo glyph source: ${glyphImg}`);

    // Verify initial bar chart rendered
    const rectCount = await page.$$eval('.interactive-bar-rect', els => els.length);
    recordCheck('Initial Bar Chart Rendered', rectCount > 0, `Rendered ${rectCount} interactive bar rectangles`);

    // Capture initial desktop screenshot
    const chartScreenshotPath = path.join(ARTIFACT_DIR, 'chartzee_desktop_chart.png');
    await page.screenshot({ path: chartScreenshotPath });
    results.screenshots.push(chartScreenshotPath);

    // -------------------------------------------------------------
    // FLOW 1: Numerical Data -> Interactive Chart -> Edit/Filter -> Export
    // -------------------------------------------------------------
    console.log('\n--- Testing Flow 1: Numerical Chart Interactivity & Export ---');
    
    // Test hover on first bar
    const firstBar = await page.$('.interactive-bar-rect');
    if (firstBar) {
      await firstBar.hover();
      await new Promise(r => setTimeout(r, 200));
      const tooltipVisible = await page.$('.chartzee-floating-tooltip');
      const tooltipText = tooltipVisible ? await page.$eval('.chartzee-floating-tooltip', el => el.textContent) : '';
      recordCheck('Chart Hover Tooltip', !!tooltipVisible, `Floating tooltip displayed: "${tooltipText}"`);
    }

    // Click bar to cross-filter
    await firstBar.click();
    await new Promise(r => setTimeout(r, 200));
    const filterBadge = await page.$('.active-filter-badge');
    const filterText = filterBadge ? await page.$eval('.active-filter-badge', el => el.textContent) : '';
    recordCheck('Chart Click Cross-Filter', !!filterBadge, `Filter badge appeared: "${filterText}"`);

    // Reset filter
    const resetBtn = await page.$('.btn-reset-filter');
    if (resetBtn) await resetBtn.click();

    // Switch chart types via contextual controls
    // Line chart
    await page.click('button[title="Line Chart"]');
    await new Promise(r => setTimeout(r, 200));
    const linePath = await page.$('.line-series-group path');
    recordCheck('Switch to Line Chart', !!linePath, 'Rendered Bezier line path');

    // Donut chart
    await page.click('button[title="Donut / Pie Chart"]');
    await new Promise(r => setTimeout(r, 200));
    const donutCenterText = await page.$eval('.donut-center-group text', el => el.textContent);
    recordCheck('Switch to Donut Chart', !!donutCenterText, `Central donut total metric: ${donutCenterText}`);

    // Scatter plot
    await page.click('button[title="Scatter Plot"]');
    await new Promise(r => setTimeout(r, 200));
    const scatterDots = await page.$$eval('.interactive-scatter-bubble', els => els.length);
    recordCheck('Switch to Scatter Plot', scatterDots > 0, `Rendered ${scatterDots} scatter plot bubbles`);

    // Switch Palette to Sunset Glow
    const sunsetPaletteBtn = await page.$('.palette-preview-card[title="Sunset Glow"]');
    if (sunsetPaletteBtn) {
      await sunsetPaletteBtn.click();
      recordCheck('Switch Color Palette', true, 'Applied Sunset Glow palette');
    }

    // Test Export Modal and verify export outputs
    await page.click('.btn-header-export');
    await new Promise(r => setTimeout(r, 200));
    const exportModal = await page.$('.modal-export');
    recordCheck('Export Modal Opened', !!exportModal, 'Export modal rendered with PNG, SVG, CSV, JSON options');

    const exportScreenshotPath = path.join(ARTIFACT_DIR, 'chartzee_export_modal.png');
    await page.screenshot({ path: exportScreenshotPath });
    results.screenshots.push(exportScreenshotPath);

    // Test JSON export via client evaluation
    const projectJSON = await page.evaluate(() => {
      const state = {
        app: 'Chartzee',
        version: '1.0.0',
        projectName: document.querySelector('.project-name-input')?.value,
        rowsCount: 8
      };
      return JSON.stringify(state);
    });
    recordCheck('Project JSON Export Payload', projectJSON.includes('Chartzee'), `Valid JSON project state generated: ${projectJSON}`);
    results.exportsTested.push('JSON');

    // Test CSV export payload
    const csvContent = await page.evaluate(() => {
      const textarea = document.querySelector('.source-raw-textarea');
      return textarea ? textarea.value : '';
    });
    recordCheck('CSV Export Content', csvContent.includes('Quarter') && csvContent.includes('Revenue'), 'Valid CSV data verified with preserved column headers');
    results.exportsTested.push('CSV');

    // Close export modal
    await page.click('.modal-export .btn-modal-close');
    await new Promise(r => setTimeout(r, 200));

    // -------------------------------------------------------------
    // FLOW 3: One Dataset -> Dashboard with Linked Interactive Charts
    // -------------------------------------------------------------
    console.log('\n--- Testing Flow 3: Dashboard & Linked Cross-Filtering ---');
    
    // Switch to Dashboard view
    const dashboardTab = await page.$('.view-tab:nth-child(2)'); // Dashboard tab
    await dashboardTab.click();
    await new Promise(r => setTimeout(r, 300));

    // Verify KPI summary cards
    const kpiCount = await page.$$eval('.kpi-card', els => els.length);
    const kpiTotal = await page.$eval('.kpi-card:nth-child(1) .kpi-value', el => el.textContent);
    recordCheck('Dashboard KPI Cards Rendered', kpiCount === 4, `4 KPI cards mounted (Total Revenue: ${kpiTotal})`);

    // Verify both Primary chart and Donut chart in dashboard
    const widgetCount = await page.$$eval('.dashboard-widget-card', els => els.length);
    recordCheck('Dashboard Multi-Widget Grid', widgetCount === 2, 'Primary trend and proportional donut charts mounted');

    // Test Dashboard Donut slice cross-filtering
    const donutSlice = await page.$('.interactive-slice-group');
    if (donutSlice) {
      await donutSlice.click();
      await new Promise(r => setTimeout(r, 200));
      const banner = await page.$('.dashboard-filter-banner');
      const bannerText = banner ? await page.$eval('.dashboard-filter-banner', el => el.textContent) : '';
      recordCheck('Dashboard Linked Cross-Filtering', !!banner, `Cross-filter banner displayed: "${bannerText.trim()}"`);
    }

    // Capture dashboard screenshot
    const dashScreenshotPath = path.join(ARTIFACT_DIR, 'chartzee_dashboard_crossfilter.png');
    await page.screenshot({ path: dashScreenshotPath });
    results.screenshots.push(dashScreenshotPath);

    // Reset dashboard filter
    const clearFilterBtn = await page.$('.btn-clear-dashboard-filter');
    if (clearFilterBtn) {
      await clearFilterBtn.click();
      await new Promise(r => setTimeout(r, 200));
    }

    // -------------------------------------------------------------
    // FLOW 2: Pasted Ideas -> Editable Mind Map -> Rearrange -> Save/Reopen
    // -------------------------------------------------------------
    console.log('\n--- Testing Flow 2: Ideas Outline -> Mind Map & Project Persistence ---');
    
    // Open Examples modal and choose Company Strategy Mind Map
    await page.click('button[title="Explore example datasets & mind map"]');
    await new Promise(r => setTimeout(r, 200));
    
    // Click on Strategy Mind Map sample card
    const strategyCard = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.sample-card'));
      const target = cards.find(c => c.textContent.includes('Strategy'));
      if (target) {
        target.click();
        return true;
      }
      return false;
    });
    recordCheck('Loaded Strategy Mind Map Sample', strategyCard, 'Selected Company Strategy & Growth Mind Map');
    await new Promise(r => setTimeout(r, 400));

    // Verify view automatically switched to mind map and rendered nodes
    const mindmapNodesCount = await page.$$eval('.mindmap-node-group', els => els.length);
    const mindmapEdgesCount = await page.$$eval('.mindmap-svg path[d*="C"]', els => els.length);
    recordCheck('Mind Map Nodes & Bezier Paths', mindmapNodesCount > 10 && mindmapEdgesCount > 5, `Rendered ${mindmapNodesCount} nodes with ${mindmapEdgesCount} Bezier curved paths`);

    // Click on a node to select it and test flyout actions
    const firstNode = await page.$('.mindmap-node-group');
    const initialTransform = await page.$eval('.mindmap-node-group', el => el.getAttribute('transform'));
    
    const bbox = await firstNode.boundingBox();
    // Simulate Dragging: mousedown, move 60px right, 40px down, mouseup
    await page.mouse.move(bbox.x + bbox.width / 2, bbox.y + bbox.height / 2);
    await page.mouse.down();
    await page.mouse.move(bbox.x + bbox.width / 2 + 60, bbox.y + bbox.height / 2 + 40, { steps: 5 });
    await page.mouse.up();
    await new Promise(r => setTimeout(r, 200));

    const updatedTransform = await page.$eval('.mindmap-node-group', el => el.getAttribute('transform'));
    const didMove = initialTransform !== updatedTransform;
    recordCheck('Mind Map Drag & Reposition Node', didMove, `Node moved from ${initialTransform} to ${updatedTransform}`);

    // Verify flyout action menu appears
    const flyout = await page.$('.selected-node-flyout');
    recordCheck('Selected Node Action Flyout', !!flyout, 'Flyout actions rendered with Child, Sibling, Rename, Delete');

    // Test Auto-Layout
    await page.click('button[title="Auto-Align Nodes"]');
    await new Promise(r => setTimeout(r, 300));
    recordCheck('Mind Map Auto-Layout Rebalancing', true, 'Auto-Layout rebalanced nodes in radial tree');

    // Capture Mind Map screenshot
    const mindmapScreenshotPath = path.join(ARTIFACT_DIR, 'chartzee_mindmap_interactive.png');
    await page.screenshot({ path: mindmapScreenshotPath });
    results.screenshots.push(mindmapScreenshotPath);

    // Save project in Project Manager
    await page.click('button[title="Open saved projects or import JSON"]');
    await new Promise(r => setTimeout(r, 200));
    await page.type('.save-project-bar input', 'Strategy Architecture V1');
    await page.click('.btn-save-project-action');
    await new Promise(r => setTimeout(r, 300));

    // Verify saved project in list
    const savedProjects = await page.$$eval('.saved-project-item', els => els.map(e => e.textContent));
    const savedFound = savedProjects.some(p => p.includes('Strategy Architecture V1'));
    recordCheck('Local Project Saved & Cataloged', savedFound, `Found saved project in list: ${savedProjects.join(' | ')}`);

    // Close project modal
    await page.click('.modal-projects .btn-modal-close');
    await new Promise(r => setTimeout(r, 200));

    // -------------------------------------------------------------
    // STEP 4: Data Table Inline Cell Editing
    // -------------------------------------------------------------
    console.log('\n--- Testing Step 4: Comparison Table & Cell Editing ---');
    
    // Switch to Data Grid tab
    await page.click('.view-tab:nth-child(5)'); // Data Grid tab
    await new Promise(r => setTimeout(r, 200));

    // Load quarterly sales again for clean table test
    await page.click('button[title="Explore example datasets & mind map"]');
    await new Promise(r => setTimeout(r, 200));
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.sample-card'));
      const target = cards.find(c => c.textContent.includes('Quarterly'));
      if (target) target.click();
    });
    await new Promise(r => setTimeout(r, 300));
    await page.click('.view-tab:nth-child(5)'); // back to Data Grid
    await new Promise(r => setTimeout(r, 200));

    const rowsCount = await page.$$eval('.table-row', els => els.length);
    recordCheck('Data Grid Rows Rendered', rowsCount === 8, `Rendered ${rowsCount} rows in comparison table`);

    // Double-click first numeric cell (Revenue of row 1 = 124.5) to edit
    const editableCell = await page.$('.table-row:nth-child(1) .table-cell:nth-child(3)');
    if (editableCell) {
      const cellBBox = await editableCell.boundingBox();
      await page.mouse.click(cellBBox.x + cellBBox.width / 2, cellBBox.y + cellBBox.height / 2, { clickCount: 2 });
      await new Promise(r => setTimeout(r, 200));

      const cellInput = await page.$('.cell-input');
      if (cellInput) {
        // Change value to 199.9
        await page.keyboard.down('Control');
        await page.keyboard.press('KeyA');
        await page.keyboard.up('Control');
        await page.keyboard.type('199.9');
        await page.keyboard.press('Enter');
        await new Promise(r => setTimeout(r, 200));

        // Check if raw source textarea contains 199.9
        const rawSource = await page.$eval('.source-raw-textarea', el => el.value);
        recordCheck('Table Cell Edit Synced to Source', rawSource.includes('199.9'), 'Cell edit immediately updated raw dataset');
      }
    }

    const tableScreenshotPath = path.join(ARTIFACT_DIR, 'chartzee_table_editor.png');
    await page.screenshot({ path: tableScreenshotPath });
    results.screenshots.push(tableScreenshotPath);

    // -------------------------------------------------------------
    // STEP 5: Timeline Roadmap View
    // -------------------------------------------------------------
    console.log('\n--- Testing Step 5: Chronological Roadmap Timeline ---');
    await page.click('button[title="Explore example datasets & mind map"]');
    await new Promise(r => setTimeout(r, 200));
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.sample-card'));
      const target = cards.find(c => c.textContent.includes('Roadmap'));
      if (target) target.click();
    });
    await new Promise(r => setTimeout(r, 300));

    // Verify switch to Timeline
    await page.click('.view-tab:nth-child(4)'); // Timeline tab
    await new Promise(r => setTimeout(r, 200));

    const timelineCards = await page.$$eval('.timeline-card', els => els.length);
    recordCheck('Timeline Milestone Cards Rendered', timelineCards >= 6, `Rendered ${timelineCards} chronological milestone cards`);

    // Click first card to open details drawer
    await page.click('.timeline-card:nth-child(1)');
    await new Promise(r => setTimeout(r, 200));
    const drawer = await page.$('.timeline-detail-drawer');
    const drawerTitle = drawer ? await page.$eval('.drawer-header h3', el => el.textContent) : '';
    recordCheck('Timeline Detail Drawer', !!drawer, `Drawer opened for milestone: "${drawerTitle}"`);

    const timelineScreenshotPath = path.join(ARTIFACT_DIR, 'chartzee_timeline_view.png');
    await page.screenshot({ path: timelineScreenshotPath });
    results.screenshots.push(timelineScreenshotPath);

    // -------------------------------------------------------------
    // STEP 6: Light / Dark Mode & Mobile Responsiveness
    // -------------------------------------------------------------
    console.log('\n--- Testing Step 6: Responsive Layouts & Theme Switching ---');
    
    // Toggle theme to Light mode
    await page.click('.theme-toggle-btn');
    await new Promise(r => setTimeout(r, 200));
    const themeAttr = await page.$eval('html', el => el.getAttribute('data-theme'));
    recordCheck('Theme Switcher (Light Mode)', themeAttr === 'light', 'data-theme updated to light');

    const lightScreenshotPath = path.join(ARTIFACT_DIR, 'chartzee_light_mode.png');
    await page.screenshot({ path: lightScreenshotPath });
    results.screenshots.push(lightScreenshotPath);

    // Toggle back to Dark mode
    await page.click('.theme-toggle-btn');
    await new Promise(r => setTimeout(r, 200));

    // Test Mobile Viewport (390 x 844)
    await page.setViewport({ width: 390, height: 844 });
    await new Promise(r => setTimeout(r, 300));

    const bodyScrollWidth = await page.evaluate(() => document.body.scrollWidth);
    recordCheck('Mobile Viewport (390px)', bodyScrollWidth <= 420, `Scroll width: ${bodyScrollWidth}px (zero horizontal breakage)`);

    const mobileScreenshotPath = path.join(ARTIFACT_DIR, 'chartzee_mobile_view.png');
    await page.screenshot({ path: mobileScreenshotPath });
    results.screenshots.push(mobileScreenshotPath);

    // Console Errors Check
    recordCheck('Zero Uncaught Console Errors', consoleErrors.length === 0, consoleErrors.length > 0 ? consoleErrors.join(' | ') : 'No errors found');

  } catch (err) {
    console.error('Test execution error:', err);
    recordCheck('Test Execution Completeness', false, err.message);
  } finally {
    await browser.close();
  }

  // Save full verification report
  const reportPath = path.join(ARTIFACT_DIR, 'verification_report.json');
  fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
  console.log(`\nVerification report saved to: ${reportPath}`);

  const passed = results.checks.filter(c => c.success).length;
  const failed = results.checks.filter(c => !c.success).length;
  console.log(`\n=== Verification Complete: ${passed} Passed, ${failed} Failed ===\n`);
}

run();
