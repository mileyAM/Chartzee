export const SAMPLES = [
  {
    id: 'quarterly_sales',
    name: 'Quarterly Revenue & Margin (Tech Hardware)',
    type: 'tabular',
    recommendedView: 'chart',
    description: 'Multi-series numerical dataset showing quarterly revenue, profit, units, and margin across regions.',
    text: `Quarter,Revenue ($M),Net Profit ($M),Units Sold (k),Gross Margin (%),Region
2025-Q1,124.5,28.2,340,42.5,North America
2025-Q2,142.0,34.8,390,44.1,North America
2025-Q3,138.2,31.5,375,41.8,Europe
2025-Q4,185.0,46.2,510,45.2,North America
2026-Q1,152.4,36.9,420,43.0,Asia-Pacific
2026-Q2,168.8,42.1,465,44.8,Europe
2026-Q3,174.2,45.5,480,45.5,Asia-Pacific
2026-Q4,210.0,58.4,590,47.2,North America`
  },
  {
    id: 'product_roadmap',
    name: 'Product Launch 2026 (Milestones & Roadmap)',
    type: 'timeline',
    recommendedView: 'timeline',
    description: 'Chronological timeline of product releases, compliance audits, and marketing campaigns.',
    text: `Date,Milestone,Category,Status,Owner,Impact
2026-01-15,Architecture Finalized,Engineering,Completed,Elena Rostova,Core Foundation
2026-02-28,Security & SOC2 Audit,Compliance,Completed,Marcus Chen,Zero Trust Cert
2026-04-10,Closed Beta Launch,Product,In Progress,Sarah Jenkins,500 Invited Teams
2026-06-01,Public API & SDKs Release,Developer Platform,Planned,David Kim,Ecosystem Expansion
2026-08-15,Enterprise Multi-Tenant Rollout,Enterprise,Planned,Elena Rostova,Fortune 500 Readiness
2026-10-30,Global Keynote & v2.0 GA,Marketing,Planned,Maya Lin,Worldwide Availability
2026-12-15,Annual Retrospective & 2027 Strategy,Executive,Planned,Board & Execs,Strategic Horizon`
  },
  {
    id: 'strategy_mindmap',
    name: 'Company Strategy & Growth Mind Map',
    type: 'mindmap',
    recommendedView: 'mindmap',
    description: 'Connected diagram of business growth pillars, tech engine, customer delight, and expansion.',
    text: `# Chartzee Product & Growth Strategy
- Core Visual Engine
  - Native SVG Canvas (High DPI & Retina)
  - Pure Vector Exporter (SVG + PNG 2x)
  - Kinetic Bezier Connectors
- Intelligent Data Ingestion
  - Smart CSV & Markdown Table Parser
  - Missing Value Detection & Remediation
  - Automatic Schema Inference
  - Plain-English Visual Recommender
- Interactive Exploration
  - Cross-Filtering Dashboard
  - Live Mind Map Node Physics & Dragging
  - Timeline Milestone Navigator
  - Real-Time Table Cell Editor
- Enterprise & Open Formats
  - Local Project JSON Archiving
  - Zero-Credential Client Mode
  - Optional Server-Side Gemini Intelligence`
  },
  {
    id: 'saas_unit_economics',
    name: 'SaaS Accounts: CAC vs LTV & Churn Risk',
    type: 'tabular',
    recommendedView: 'dashboard',
    description: 'Customer cohorts analyzing customer acquisition cost against lifetime value and churn risk.',
    text: `Account Tier,Avg CAC ($),Avg LTV ($),Monthly Spend ($),NPS Score,Churn Risk (%)
Starter,450,2100,120,48,14.5
Growth,1250,7800,450,62,8.2
Scale,3200,24500,1400,75,4.1
Enterprise,8500,89000,5200,88,1.8
Strategic Custom,15000,195000,11800,94,0.9`
  },
  {
    id: 'energy_transition',
    name: 'Global Energy Mix by Source (TWh)',
    type: 'tabular',
    recommendedView: 'chart',
    description: 'Breakdown of clean power sources and conventional generation.',
    text: `Source,2022 (TWh),2023 (TWh),2024 (TWh),2025 (TWh),2026 Projected (TWh)
Solar Photovoltaic,1310,1640,2100,2750,3500
Wind Energy,2100,2300,2650,3050,3550
Hydroelectric,4300,4250,4400,4450,4500
Nuclear Power,2650,2680,2710,2740,2780
Geothermal & Biomass,720,760,810,870,930`
  }
];
