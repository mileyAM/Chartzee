// test-chartzee.js
import {
  detectInputType,
  parseDelimitedText,
  parseOutlineToMindMap,
  generateRecommendations,
  remediateMissingValues
} from './src/utils/dataParser.js';
import { SAMPLES } from './src/constants/sampleData.js';
import { exportCSV, exportProjectJSON } from './src/utils/exporter.js';

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✓ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${testName}`);
    failed++;
  }
}

console.log('=== Running Chartzee Verification Suite ===\n');

// 1. Data Ingestion & Input Type Detection
console.log('1. Testing Input Type Detection & Parsing:');
const sampleTabular = SAMPLES[0];
const sampleRoadmap = SAMPLES[1];
const sampleMindMap = SAMPLES[2];

assert(detectInputType(sampleTabular.text) === 'tabular', 'Detects quarterly tech sales as tabular data');
assert(detectInputType(sampleRoadmap.text) === 'tabular', 'Detects roadmap CSV as tabular data');
assert(detectInputType(sampleMindMap.text) === 'mindmap', 'Detects bulleted outline as mindmap');
assert(detectInputType('') === 'empty', 'Detects empty string as empty');

// 2. Tabular Parser & Schema Inference
console.log('\n2. Testing Tabular Parsing & Value Preservation:');
const parsedSales = parseDelimitedText(sampleTabular.text);
assert(parsedSales.columns.length === 6, `Columns identified correctly: ${parsedSales.columns.join(', ')}`);
assert(parsedSales.rows.length === 8, `Parsed 8 rows accurately`);
assert(parsedSales.columnMetadata['Revenue ($M)'].isNumeric === true, 'Revenue recognized as numeric column');
assert(parsedSales.columnMetadata['Region'].type === 'category', 'Region recognized as category column');
assert(parsedSales.rows[0]['Revenue ($M)'] === 124.5, 'Exact numeric float 124.5 preserved without corruption');
assert(parsedSales.rows[0]['Region'] === 'North America', 'Exact string "North America" preserved');

// 3. Missing Value Detection & Remediation
console.log('\n3. Testing Missing Value Detection & Remediation:');
const messyData = `Product,Sales,Profit
Alpha,100,20
Beta,,15
Gamma,140,
Delta,90,10`;

const parsedMessy = parseDelimitedText(messyData);
assert(parsedMessy.missingValues.length === 2, `Detected exactly 2 missing values (found: ${parsedMessy.missingValues.length})`);
assert(parsedMessy.missingValues[0].col === 'Sales' && parsedMessy.missingValues[0].row === 2, 'Located missing Sales on row 2');
assert(parsedMessy.missingValues[1].col === 'Profit' && parsedMessy.missingValues[1].row === 3, 'Located missing Profit on row 3');

// Test fillZero remediation
const filled = remediateMissingValues(parsedMessy, 'fillZero');
assert(filled.rows[1]['Sales'] === 0, 'fillZero replaced missing Sales with 0');
assert(filled.missingValues.length === 0, 'fillZero resolved all missing value alerts');

// Test dropRows remediation
const dropped = remediateMissingValues(parsedMessy, 'dropRows');
assert(dropped.rows.length === 2, 'dropRows cleanly removed the 2 incomplete rows');
assert(dropped.rows[0].Product === 'Alpha' && dropped.rows[1].Product === 'Delta', 'Only complete rows Alpha & Delta remain');

// 4. Mind Map Outline Parser & Hierarchy
console.log('\n4. Testing Mind Map Outline Parser:');
const parsedMap = parseOutlineToMindMap(sampleMindMap.text);
assert(parsedMap.nodes.length > 5, `Created ${parsedMap.nodes.length} nodes from outline`);
assert(parsedMap.edges.length > 4, `Created ${parsedMap.edges.length} connected edges`);
assert(parsedMap.nodes[0].label.includes('Chartzee Product & Growth Strategy'), 'Root node accurately extracted');
assert(parsedMap.nodes[0].x === 450 && parsedMap.nodes[0].y === 300, 'Root node centered at (450, 300)');
assert(parsedMap.nodes.some(n => n.label === 'Core Visual Engine'), 'First-level branch node extracted');

// 5. Plain-English Recommendations
console.log('\n5. Testing Plain-English Recommendations:');
const recsForSales = generateRecommendations(parsedSales, 'tabular');
assert(recsForSales.length >= 3, `Generated ${recsForSales.length} recommendation cards`);
assert(recsForSales.some(r => r.title.includes('Bar Chart')), 'Recommended Bar Chart for categorical/metric comparison');
assert(recsForSales.some(r => r.title.includes('Dashboard')), 'Recommended Unified Exploration Dashboard');
assert(recsForSales[0].reason.length > 20, 'Includes descriptive plain-English reason');

const recsForMindMap = generateRecommendations(null, 'mindmap');
assert(recsForMindMap[0].view === 'mindmap', 'Recommended Mind Map view for outline');

// 6. Verification Summary
console.log(`\n========================================`);
console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log(`========================================\n`);

if (failed > 0) process.exit(1);
