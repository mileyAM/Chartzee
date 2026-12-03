// src/components/Sidebar/SourcePanel.jsx
import React, { useState, useRef } from 'react';
import {
  FileText,
  Upload,
  AlertTriangle,
  Sparkles,
  BarChart3,
  LineChart,
  PieChart,
  ScatterChart,
  Calendar,
  Network,
  LayoutDashboard,
  Table,
  CheckCircle,
  HelpCircle,
  ArrowRight
} from 'lucide-react';

const ICON_MAP = {
  BarChart3,
  LineChart,
  PieChart,
  ScatterChart,
  Calendar,
  Network,
  LayoutDashboard,
  Table,
  Sparkles
};

export default function SourcePanel({
  rawText,
  onRawTextChange,
  detectedType,
  dataset,
  recommendations,
  currentView,
  currentChartType,
  onApplyRecommendation,
  onRemediate,
  onFileUpload
}) {
  const [activeTab, setActiveTab] = useState('input'); // 'input', 'health', 'recommendations'
  const fileInputRef = useRef(null);

  const missingValues = dataset?.missingValues || [];
  const columnMetadata = dataset?.columnMetadata || {};
  const columns = dataset?.columns || [];

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result;
        if (typeof content === 'string') {
          onFileUpload(content, file.name);
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <aside className="chartzee-source-panel">
      {/* Top Sidebar Tabs */}
      <div className="source-panel-tabs">
        <button
          type="button"
          className={`source-tab-btn ${activeTab === 'input' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('input')}
        >
          <FileText size={14} />
          <span>Source Input</span>
        </button>

        <button
          type="button"
          className={`source-tab-btn ${activeTab === 'recommendations' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('recommendations')}
        >
          <Sparkles size={14} />
          <span>Suggestions</span>
          {recommendations.length > 0 && (
            <span className="tab-pill-badge">{recommendations.length}</span>
          )}
        </button>

        <button
          type="button"
          className={`source-tab-btn ${activeTab === 'health' ? 'is-active' : ''} ${missingValues.length > 0 ? 'has-issues' : ''}`}
          onClick={() => setActiveTab('health')}
        >
          {missingValues.length > 0 ? <AlertTriangle size={14} /> : <CheckCircle size={14} />}
          <span>Data Health</span>
          {missingValues.length > 0 && (
            <span className="tab-pill-badge badge-warning">{missingValues.length}</span>
          )}
        </button>
      </div>

      {/* Tab 1: Source Input (Notes, Tables, CSV Upload) */}
      {activeTab === 'input' && (
        <div className="source-tab-content input-tab-pane">
          <div className="input-toolbar">
            <div className="format-indicator">
              <span className="indicator-label">Detected Format:</span>
              <span className={`format-tag format-${detectedType}`}>
                {detectedType === 'tabular' && '📊 Tabular / CSV'}
                {detectedType === 'mindmap' && '🧠 Ideas Outline'}
                {detectedType === 'timeline' && '⏱️ Roadmap Timeline'}
                {detectedType === 'empty' && '⚪ Empty Input'}
              </span>
            </div>

            <div className="file-upload-actions">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.tsv,.txt,.json"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="btn-upload-file"
                onClick={() => fileInputRef.current?.click()}
                title="Upload CSV or Text File"
              >
                <Upload size={14} />
                <span>Upload CSV</span>
              </button>
            </div>
          </div>

          <div className="source-textarea-wrapper">
            <textarea
              className="source-raw-textarea"
              placeholder="Paste notes, ideas outline, CSV tables, or numbers here...
Example:
Quarter, Revenue ($M), Profit ($M)
2025-Q1, 120.5, 32.0
2025-Q2, 145.2, 41.5
2025-Q3, 168.0, 48.2

Or paste a bullet-point outline for a Mind Map:
# Project Strategy
- Core Technology
  - High DPI Canvas
  - Vector Export"
              value={rawText}
              onChange={(e) => onRawTextChange(e.target.value)}
              spellCheck="false"
            />
          </div>

          <div className="input-footer-hint">
            <HelpCircle size={13} />
            <span>Values are strictly preserved. Numbers, categories, and hierarchical lists are automatically distinguished.</span>
          </div>
        </div>
      )}

      {/* Tab 2: Smart Recommendations with Plain English Explanations */}
      {activeTab === 'recommendations' && (
        <div className="source-tab-content recommendations-tab-pane">
          <div className="recommendations-header">
            <h4>Recommended Visualizations</h4>
            <p>Based on your data's dimensions and column types, here are the most effective visual ways to explore it:</p>
          </div>

          <div className="recommendations-list">
            {recommendations.map((rec, i) => {
              const IconComponent = ICON_MAP[rec.icon] || BarChart3;
              const isCurrent =
                rec.view === currentView &&
                (!rec.chartType || rec.chartType === currentChartType);

              return (
                <div
                  key={`rec-${i}`}
                  className={`recommendation-card ${isCurrent ? 'is-currently-active' : ''}`}
                >
                  <div className="rec-card-top">
                    <div className="rec-icon-title">
                      <div className="rec-icon-box">
                        <IconComponent size={18} />
                      </div>
                      <div>
                        <h5 className="rec-title">{rec.title}</h5>
                        <span className="rec-badge">{rec.badge}</span>
                      </div>
                    </div>
                  </div>

                  <p className="rec-explanation">{rec.reason}</p>

                  <button
                    type="button"
                    className={`btn-apply-rec ${isCurrent ? 'btn-active-view' : ''}`}
                    onClick={() => onApplyRecommendation(rec.view, rec.chartType)}
                  >
                    <span>{isCurrent ? 'Current View' : 'Switch to this View'}</span>
                    {!isCurrent && <ArrowRight size={14} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Data Health & Missing Value Handling */}
      {activeTab === 'health' && (
        <div className="source-tab-content health-tab-pane">
          {missingValues.length === 0 ? (
            <div className="health-card health-card-clean">
              <CheckCircle size={24} color="#10b981" />
              <div>
                <h5>Data Integrity Verified</h5>
                <p>All supplied cells contain valid values. No missing rows or unparseable fields detected.</p>
              </div>
            </div>
          ) : (
            <div className="health-card health-card-warning">
              <div className="warning-top">
                <AlertTriangle size={20} color="#f59e0b" />
                <div>
                  <h5>{missingValues.length} Missing / Incomplete Value(s) Detected</h5>
                  <p>Chartzee never invents missing data. Choose how you would like to handle these cells:</p>
                </div>
              </div>

              {/* Remediation Strategies */}
              <div className="remediation-actions">
                <button
                  type="button"
                  className="btn-remediate"
                  onClick={() => onRemediate('fillZero')}
                >
                  <span>Fill Empty with 0 / N/A</span>
                  <small>Fills numeric gaps with 0 to maintain bar/line positions</small>
                </button>

                <button
                  type="button"
                  className="btn-remediate"
                  onClick={() => onRemediate('dropRows')}
                >
                  <span>Drop Incomplete Rows</span>
                  <small>Removes rows that have missing values</small>
                </button>

                <button
                  type="button"
                  className="btn-remediate btn-remediate-neutral"
                  onClick={() => onRemediate('keepNull')}
                >
                  <span>Keep as Null / Gaps</span>
                  <small>Preserves empty gaps explicitly</small>
                </button>
              </div>
            </div>
          )}

          {/* Column Structure Breakdown */}
          <div className="columns-health-section">
            <h5>Column Schema &amp; Types</h5>
            <div className="columns-list">
              {columns.map(col => {
                const meta = columnMetadata[col] || {};
                return (
                  <div key={col} className="column-stat-row">
                    <div className="col-info">
                      <span className="col-name">{col}</span>
                      <span className={`type-badge type-${meta.type}`}>{meta.type}</span>
                    </div>
                    <div className="col-missing-count">
                      {meta.nullCount > 0 ? (
                        <span className="text-warning">{meta.nullCount} missing</span>
                      ) : (
                        <span className="text-success">100% valid</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
