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
  ArrowRight,
  PanelLeftClose,
  PanelLeftOpen,
  X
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

const ALLOWED_EXTENSIONS = ['.csv', '.tsv', '.txt', '.md', '.json'];

/**
 * Checks whether a filename has one of the supported plain-text data extensions.
 * @param {string} fileName - Uploaded or dropped file name.
 * @returns {boolean} True when extension is allowed.
 */
function isSupportedFile(fileName) {
  const lower = (fileName || '').toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Left studio sidebar providing raw data ingestion, drag-and-drop file upload,
 * plain-English visualization recommendations, and data health remediation.
 */
export default function SourcePanel({
  rawText,
  onRawTextChange,
  detectedType,
  dataset,
  recommendations = [],
  currentView,
  currentChartType,
  onApplyRecommendation,
  onRemediate,
  onFileUpload,
  isCollapsed = false,
  onToggleCollapse
}) {
  const [activeTab, setActiveTab] = useState('input'); // 'input', 'health', 'recommendations'
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);
  const dragDepthRef = useRef(0);

  const missingValues = dataset?.missingValues || [];
  const columnMetadata = dataset?.columnMetadata || {};
  const columns = dataset?.columns || [];

  const processFile = (file) => {
    if (!file) return;
    if (!isSupportedFile(file.name)) {
      setUploadError(
        `Unsupported file "${file.name}". Please upload a ${ALLOWED_EXTENSIONS.join(', ')} file.`
      );
      return;
    }

    if (file.size === 0) {
      setUploadError(`File "${file.name}" is empty. Please choose a file with data.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content !== 'string' || content.trim().length === 0) {
        setUploadError(`File "${file.name}" contains no readable text content.`);
        return;
      }
      setUploadError('');
      setActiveTab('input');
      onFileUpload(content, file.name);
    };
    reader.onerror = () => {
      setUploadError(`Unable to read "${file.name}". Please try again.`);
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    // Reset input value so re-uploading the same file after external edits triggers onChange
    e.target.value = '';
  };

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current += 1;
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer) {
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragOver(false);

    const file = e.dataTransfer?.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  if (isCollapsed) {
    return (
      <aside
        className={`chartzee-source-panel is-collapsed ${isDragOver ? 'is-drag-over' : ''}`}
        aria-label="Source Data Panel (Collapsed)"
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div className="panel-collapsed-rail">
          {onToggleCollapse && (
            <button
              type="button"
              className="btn-panel-toggle"
              onClick={onToggleCollapse}
              aria-label="Expand source panel"
              title="Expand Source Panel"
            >
              <PanelLeftOpen size={16} />
            </button>
          )}
          <button
            type="button"
            className={`rail-icon-btn ${activeTab === 'input' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('input');
              if (onToggleCollapse) onToggleCollapse();
            }}
            aria-label="Open Source Input"
            title="Source Input"
          >
            <FileText size={16} />
          </button>
          <button
            type="button"
            className={`rail-icon-btn ${activeTab === 'recommendations' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('recommendations');
              if (onToggleCollapse) onToggleCollapse();
            }}
            aria-label="Open Suggestions"
            title="Suggestions"
          >
            <Sparkles size={16} />
          </button>
          <button
            type="button"
            className={`rail-icon-btn ${activeTab === 'health' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('health');
              if (onToggleCollapse) onToggleCollapse();
            }}
            aria-label="Open Data Health"
            title="Data Health"
          >
            {missingValues.length > 0 ? <AlertTriangle size={16} /> : <CheckCircle size={16} />}
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`chartzee-source-panel ${isDragOver ? 'is-drag-over' : ''}`}
      aria-label="Source Data Panel"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {isDragOver && (
        <div className="dropzone-overlay" aria-live="polite">
          <Upload size={28} />
          <strong>Drop data file to import</strong>
          <span>Supports .csv, .tsv, .txt, .md, and .json</span>
        </div>
      )}

      {/* Top Sidebar Tabs */}
      <div className="source-panel-tabs" role="tablist" aria-label="Source panel sections">
        <button
          type="button"
          role="tab"
          id="source-tab-input"
          aria-selected={activeTab === 'input'}
          aria-controls="source-tabpanel-input"
          aria-label="Source Input"
          className={`source-tab-btn ${activeTab === 'input' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('input')}
        >
          <FileText size={14} />
          <span>Source Input</span>
        </button>

        <button
          type="button"
          role="tab"
          id="source-tab-recommendations"
          aria-selected={activeTab === 'recommendations'}
          aria-controls="source-tabpanel-recommendations"
          aria-label="Visualization Suggestions"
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
          role="tab"
          id="source-tab-health"
          aria-selected={activeTab === 'health'}
          aria-controls="source-tabpanel-health"
          aria-label="Data Health"
          className={`source-tab-btn ${activeTab === 'health' ? 'is-active' : ''} ${missingValues.length > 0 ? 'has-issues' : ''}`}
          onClick={() => setActiveTab('health')}
        >
          {missingValues.length > 0 ? <AlertTriangle size={14} /> : <CheckCircle size={14} />}
          <span>Data Health</span>
          {missingValues.length > 0 && (
            <span className="tab-pill-badge badge-warning">{missingValues.length}</span>
          )}
        </button>

        {onToggleCollapse && (
          <button
            type="button"
            className="btn-panel-toggle btn-panel-toggle-inline"
            onClick={onToggleCollapse}
            aria-label="Collapse source panel"
            title="Collapse Source Panel"
          >
            <PanelLeftClose size={15} />
          </button>
        )}
      </div>

      {uploadError && (
        <div className="inline-error-banner" role="alert">
          <AlertTriangle size={14} />
          <span>{uploadError}</span>
          <button
            type="button"
            className="btn-dismiss-inline-error"
            onClick={() => setUploadError('')}
            aria-label="Dismiss upload error"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Tab 1: Source Input (Notes, Tables, CSV Upload) */}
      {activeTab === 'input' && (
        <div
          id="source-tabpanel-input"
          role="tabpanel"
          aria-labelledby="source-tab-input"
          className="source-tab-content input-tab-pane"
        >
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
                accept=".csv,.tsv,.txt,.md,.json"
                style={{ display: 'none' }}
                onChange={handleFileChange}
                aria-label="Upload data file"
              />
              <button
                type="button"
                className="btn-upload-file"
                onClick={() => fileInputRef.current?.click()}
                title="Upload CSV, TSV, Markdown, Text, or JSON File"
                aria-label="Upload data file"
              >
                <Upload size={14} />
                <span>Upload File</span>
              </button>
            </div>
          </div>

          <div className="source-textarea-wrapper">
            <textarea
              className="source-raw-textarea"
              aria-label="Raw source data input"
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
              onChange={(e) => {
                if (uploadError) setUploadError('');
                onRawTextChange(e.target.value);
              }}
              spellCheck="false"
            />
          </div>

          <div className="input-footer-hint">
            <HelpCircle size={13} />
            <span>
              Drag &amp; drop a file (.csv, .tsv, .txt, .md, .json) or paste directly. Values are strictly preserved without fabrication.
            </span>
          </div>
        </div>
      )}

      {/* Tab 2: Smart Recommendations with Plain English Explanations */}
      {activeTab === 'recommendations' && (
        <div
          id="source-tabpanel-recommendations"
          role="tabpanel"
          aria-labelledby="source-tab-recommendations"
          className="source-tab-content recommendations-tab-pane"
        >
          <div className="recommendations-header">
            <h4>Recommended Visualizations</h4>
            <p>Based on your data&apos;s dimensions and column types, here are the most effective visual ways to explore it:</p>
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
                    aria-label={isCurrent ? `${rec.title} is current view` : `Switch to ${rec.title}`}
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
        <div
          id="source-tabpanel-health"
          role="tabpanel"
          aria-labelledby="source-tab-health"
          className="source-tab-content health-tab-pane"
        >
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
              {columns.map((col) => {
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
