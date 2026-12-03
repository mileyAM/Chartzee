// src/utils/dataParser.js

/**
 * Parses raw text input (CSV, TSV, Markdown table, JSON, or outlines)
 * preserving exact supplied values without fabricating missing data.
 */

export function detectInputType(rawText) {
  if (!rawText || !rawText.trim()) return 'empty';
  const trimmed = rawText.trim();

  // JSON detection
  if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
        return 'tabular';
      }
      if (parsed.nodes && parsed.edges) {
        return 'mindmap';
      }
    } catch {
      // not valid JSON, proceed
    }
  }

  // Outline / Mind Map detection: lines starting with #, -, *, or indented hierarchies without commas
  const lines = trimmed.split(/\r?\n/).filter(l => l.trim().length > 0);
  const bulletLines = lines.filter(l => /^\s*[-*#]\s+/.test(l));
  const delimiterLines = lines.filter(l => l.includes(',') || l.includes('\t') || l.includes('|'));

  if (bulletLines.length >= 3 && bulletLines.length / lines.length > 0.6) {
    return 'mindmap';
  }

  // Markdown table detection: contains | and at least one header separator line |---|
  if (lines.some(l => /\|?\s*[-:]+[-| :]*\s*\|?/.test(l))) {
    return 'tabular';
  }

  if (delimiterLines.length >= 2) {
    return 'tabular';
  }

  // If mostly freeform notes with indentation
  if (lines.some(l => /^\s{2,}/.test(l))) {
    return 'mindmap';
  }

  return 'tabular'; // default attempt
}

/**
 * Parse Delimited Text (CSV, TSV, Markdown Table)
 */
export function parseDelimitedText(text) {
  if (!text || !text.trim()) {
    return { columns: [], rows: [], missingValues: [], rawCount: 0 };
  }

  const trimmed = text.trim();

  // Handle JSON
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const data = JSON.parse(trimmed);
      if (Array.isArray(data) && data.length > 0) {
        const columns = Object.keys(data[0]);
        const rows = data.map((item, idx) => {
          const rowObj = { _id: idx + 1 };
          columns.forEach(col => {
            rowObj[col] = item[col] !== undefined ? item[col] : null;
          });
          return rowObj;
        });
        return analyzeDataset(columns, rows);
      }
    } catch {
      // ignore
    }
  }

  const lines = trimmed.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length === 0) return { columns: [], rows: [], missingValues: [], rawCount: 0 };

  // Detect delimiter
  let delimiter = ',';
  const firstLine = lines[0];
  if (firstLine.includes('\t')) delimiter = '\t';
  else if (firstLine.includes('|')) delimiter = '|';
  else if (firstLine.includes(';') && !firstLine.includes(',')) delimiter = ';';

  // Parse lines into raw cell tokens
  const parsedGrid = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // skip Markdown divider like |---|---|
    if (delimiter === '|' && /^\s*\|?\s*[-:]+[-| :]*\s*\|?\s*$/.test(line)) {
      continue;
    }

    let cells = [];
    if (delimiter === '|') {
      cells = line.split('|').map(c => c.trim());
      // remove leading/trailing empty cells from markdown | Col1 | Col2 |
      if (cells.length > 0 && cells[0] === '') cells.shift();
      if (cells.length > 0 && cells[cells.length - 1] === '') cells.pop();
    } else {
      // standard CSV tokenizer handling quotes
      cells = parseCSVLine(line, delimiter);
    }
    if (cells.length > 0) {
      parsedGrid.push(cells);
    }
  }

  if (parsedGrid.length === 0) return { columns: [], rows: [], missingValues: [], rawCount: 0 };

  // First line is headers
  const rawHeaders = parsedGrid[0];
  const columns = rawHeaders.map((h, idx) => {
    const cleaned = (h || `Col_${idx + 1}`).trim();
    return cleaned.length > 0 ? cleaned : `Col_${idx + 1}`;
  });

  const rows = [];
  for (let r = 1; r < parsedGrid.length; r++) {
    const gridRow = parsedGrid[r];
    const rowObj = { _id: r };
    for (let c = 0; c < columns.length; c++) {
      const colName = columns[c];
      const rawVal = gridRow[c] !== undefined ? gridRow[c].trim() : '';
      rowObj[colName] = parseCellValue(rawVal);
    }
    rows.push(rowObj);
  }

  return analyzeDataset(columns, rows);
}

function parseCSVLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function parseCellValue(raw) {
  if (raw === '' || raw === null || raw === undefined) return null;
  // Clean currency, percent, comma thousands separators for numeric check
  const cleanNumStr = raw.replace(/[$,€£%]/g, '').replace(/,/g, '').trim();
  if (cleanNumStr !== '' && !isNaN(Number(cleanNumStr))) {
    return Number(cleanNumStr);
  }
  return raw;
}

/**
 * Analyzes columns, identifies data types, and catalogs missing values without mutating data
 */
export function analyzeDataset(columns, rows) {
  const missingValues = [];
  const columnMetadata = {};

  columns.forEach(col => {
    let numericCount = 0;
    let dateCount = 0;
    let stringCount = 0;
    let nullCount = 0;

    rows.forEach((row, rowIdx) => {
      const val = row[col];
      if (val === null || val === undefined || val === '') {
        nullCount++;
        missingValues.push({ row: rowIdx + 1, col, value: val, rowId: row._id });
      } else if (typeof val === 'number') {
        numericCount++;
      } else if (typeof val === 'string') {
        // Test date
        if (/^\d{4}-\d{2}(-\d{2})?/.test(val) || !isNaN(Date.parse(val)) && val.length > 4 && /\d/.test(val)) {
          dateCount++;
        } else {
          stringCount++;
        }
      }
    });

    const totalValid = rows.length - nullCount;
    let inferredType = 'category';
    if (totalValid > 0) {
      if (numericCount / totalValid >= 0.7) inferredType = 'number';
      else if (dateCount / totalValid >= 0.7) inferredType = 'date';
      else inferredType = 'category';
    }

    columnMetadata[col] = {
      name: col,
      type: inferredType,
      nullCount,
      totalCount: rows.length,
      isNumeric: inferredType === 'number',
      isDate: inferredType === 'date'
    };
  });

  return {
    columns,
    columnMetadata,
    rows,
    missingValues,
    rawCount: rows.length
  };
}

/**
 * Parse Markdown outline / notes into Mind Map nodes and edges
 */
export function parseOutlineToMindMap(text) {
  if (!text || !text.trim()) {
    return { nodes: [], edges: [], rootId: null };
  }

  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  const nodes = [];
  const edges = [];
  const stack = []; // { id, level }

  let idCounter = 1;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    
    // Determine depth level
    let level = 0;
    const indentMatch = rawLine.match(/^(\s+)/);
    if (indentMatch) {
      level = Math.floor(indentMatch[1].length / 2);
    }

    // Markdown header check (# = level 0, ## = level 1, etc.)
    const headerMatch = rawLine.match(/^(#{1,6})\s+(.*)$/);
    let label = rawLine.trim();

    if (headerMatch) {
      level = headerMatch[1].length - 1;
      label = headerMatch[2].trim();
    } else {
      // Strip bullet symbols
      label = label.replace(/^[-*•]\s+/, '').trim();
    }

    if (!label) continue;

    const nodeId = `node_${idCounter++}`;
    
    // Find parent in stack
    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop();
    }

    const parentId = stack.length > 0 ? stack[stack.length - 1].id : null;

    nodes.push({
      id: nodeId,
      label,
      parentId,
      level,
      x: 0, // will layout
      y: 0,
      color: getNodeColorByLevel(level),
      notes: ''
    });

    if (parentId) {
      edges.push({
        id: `edge_${parentId}_${nodeId}`,
        source: parentId,
        target: nodeId
      });
    }

    stack.push({ id: nodeId, level });
  }

  // Apply automatic radial or hierarchical coordinates
  layoutMindMap(nodes);

  return {
    nodes,
    edges,
    rootId: nodes.length > 0 ? nodes[0].id : null
  };
}

function getNodeColorByLevel(level) {
  const levelColors = ['#863bff', '#00d2ff', '#10b981', '#f59e0b', '#ec4899', '#3b82f6'];
  return levelColors[level % levelColors.length];
}

/**
 * Computes positions for mind map nodes (Root at center, branches radiating outwards)
 */
export function layoutMindMap(nodes) {
  if (!nodes || nodes.length === 0) return;

  const root = nodes[0];
  root.x = 450;
  root.y = 300;

  // Build tree hierarchy
  const childrenMap = {};
  nodes.forEach(n => {
    if (n.parentId) {
      if (!childrenMap[n.parentId]) childrenMap[n.parentId] = [];
      childrenMap[n.parentId].push(n);
    }
  });

  // Level 1 nodes radiating in a circle or horizontal branches
  const level1 = childrenMap[root.id] || [];
  const angleStep = level1.length > 0 ? (2 * Math.PI) / level1.length : 0;
  const radius1 = 200;

  level1.forEach((child, idx) => {
    const angle = idx * angleStep - Math.PI / 2;
    child.x = root.x + Math.cos(angle) * radius1;
    child.y = root.y + Math.sin(angle) * radius1;

    // Subchildren
    const subchildren = childrenMap[child.id] || [];
    const subRadius = 130;
    const subSpread = 0.5; // arc spread
    const startSubAngle = angle - (subchildren.length - 1) * 0.25;

    subchildren.forEach((sub, sIdx) => {
      const subAngle = startSubAngle + sIdx * 0.5;
      sub.x = child.x + Math.cos(subAngle) * subRadius;
      sub.y = child.y + Math.sin(subAngle) * subRadius;

      // Leaf nodes
      const leaves = childrenMap[sub.id] || [];
      leaves.forEach((leaf, lIdx) => {
        leaf.x = sub.x + Math.cos(subAngle) * 90 + (lIdx - 0.5) * 40;
        leaf.y = sub.y + Math.sin(subAngle) * 90 + (lIdx - 0.5) * 40;
      });
    });
  });
}

/**
 * Generates plain-English recommendations based on data structure
 */
export function generateRecommendations(dataset, detectedType) {
  const recommendations = [];

  if (detectedType === 'mindmap' || (!dataset && detectedType === 'empty')) {
    recommendations.push({
      view: 'mindmap',
      title: 'Interactive Mind Map',
      badge: 'Best Match for Ideas',
      reason: 'Your text contains nested notes and concepts. A mind map lets you organize, drag, rename, and branch out connected thoughts intuitively.',
      icon: 'Network'
    });
    return recommendations;
  }

  if (!dataset || !dataset.columns || dataset.columns.length === 0) {
    return [{
      view: 'chart',
      title: 'Blank Canvas',
      badge: 'Ready',
      reason: 'Paste data or choose a sample to see instant recommendations.',
      icon: 'Sparkles'
    }];
  }

  const { columns, columnMetadata, rows } = dataset;
  const numericCols = columns.filter(c => columnMetadata[c]?.isNumeric);
  const categoryCols = columns.filter(c => columnMetadata[c]?.type === 'category');
  const dateCols = columns.filter(c => columnMetadata[c]?.isDate);

  // 1. Timeline recommendation
  if (dateCols.length >= 1 && (categoryCols.length >= 1 || columns.length >= 2)) {
    recommendations.push({
      view: 'timeline',
      title: 'Chronological Roadmap / Timeline',
      badge: 'Chronological Data',
      reason: `Found date column "${dateCols[0]}". A timeline arranges events in sequence with milestone markers, categories, and zoomable periods.`,
      icon: 'Calendar'
    });
  }

  // 2. Bar Chart recommendation
  if (categoryCols.length >= 1 && numericCols.length >= 1) {
    recommendations.push({
      view: 'chart',
      chartType: 'bar',
      title: 'Interactive Bar Chart (Grouped / Stacked)',
      badge: 'High Precision',
      reason: `Comparing "${categoryCols[0]}" across ${numericCols.length} metric(s) (${numericCols.slice(0, 2).join(', ')}). Bar charts offer clear discrete comparisons and hover inspection.`,
      icon: 'BarChart3'
    });
  }

  // 3. Line / Area Chart recommendation
  if ((dateCols.length >= 1 || categoryCols.length >= 1) && numericCols.length >= 1) {
    recommendations.push({
      view: 'chart',
      chartType: 'line',
      title: 'Interactive Line & Area Chart',
      badge: 'Trend & Continuity',
      reason: `Ideal for observing velocity and change over time across "${numericCols[0]}". Supports smooth interpolation, area fill, and togglable series.`,
      icon: 'LineChart'
    });
  }

  // 4. Donut / Pie recommendation
  if (categoryCols.length >= 1 && numericCols.length >= 1 && rows.length <= 15) {
    recommendations.push({
      view: 'chart',
      chartType: 'donut',
      title: 'Donut & Pie Share Breakdown',
      badge: 'Part-to-Whole',
      reason: `With ${rows.length} categories, a donut chart displays proportional contributions and percentage shares with interactive hover pop-outs.`,
      icon: 'PieChart'
    });
  }

  // 5. Scatter Plot recommendation
  if (numericCols.length >= 2) {
    recommendations.push({
      view: 'chart',
      chartType: 'scatter',
      title: 'Correlation Scatter Plot',
      badge: 'Correlation Explorer',
      reason: `Found 2+ numeric dimensions: "${numericCols[0]}" vs "${numericCols[1]}". A scatter plot reveals clusters, outliers, and linear trends.`,
      icon: 'ScatterChart'
    });
  }

  // 6. Multi-Widget Dashboard recommendation
  if (numericCols.length >= 1 && categoryCols.length >= 1) {
    recommendations.push({
      view: 'dashboard',
      title: 'Unified Exploration Dashboard',
      badge: 'Recommended',
      reason: 'Combines KPI summary cards, multi-series trend charts, distribution donuts, and cross-filtered tables from your same dataset.',
      icon: 'LayoutDashboard'
    });
  }

  // 7. Comparison Table recommendation
  recommendations.push({
    view: 'table',
    title: 'Editable Comparison Grid',
    badge: 'Inspect & Edit',
    reason: `Directly review, sort, search, and edit all ${rows.length} rows and ${columns.length} columns. Any edit updates your charts immediately.`,
    icon: 'Table'
  });

  return recommendations;
}

/**
 * Remediation actions for missing / invalid values
 */
export function remediateMissingValues(dataset, strategy, targetCol = null) {
  const { columns, rows, columnMetadata } = dataset;
  const newRows = [];

  rows.forEach(r => {
    const clone = { ...r };
    let shouldDrop = false;

    columns.forEach(col => {
      if (targetCol && col !== targetCol) return;
      const val = clone[col];
      const isNull = val === null || val === undefined || val === '';

      if (isNull) {
        if (strategy === 'fillZero') {
          clone[col] = columnMetadata[col]?.isNumeric ? 0 : 'N/A';
        } else if (strategy === 'dropRows') {
          shouldDrop = true;
        }
      }
    });

    if (!shouldDrop) {
      newRows.push(clone);
    }
  });

  return analyzeDataset(columns, newRows);
}
