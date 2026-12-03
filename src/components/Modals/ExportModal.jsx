// src/components/Modals/ExportModal.jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Download,
  Image,
  Code,
  FileSpreadsheet,
  FileJson,
  Check,
  Copy,
  AlertCircle,
  Info
} from 'lucide-react';
import ChartzeeLogo from '../ChartzeeLogo';
import {
  exportSVG,
  exportPNG,
  copySVGToClipboard,
  copyPNGToClipboard,
  exportCSV,
  exportProjectJSON
} from '../../utils/exporter';

/**
 * Modal dialog for exporting Chartzee graphics (PNG, SVG) and data (CSV, Project JSON),
 * with theme-aware backgrounds, clipboard copy support, and view-mode availability guards.
 */
export default function ExportModal({
  isOpen,
  onClose,
  projectName,
  svgRef,
  dataset,
  currentProjectState,
  viewMode,
  theme
}) {
  const [toast, setToast] = useState(null); // { type: 'success' | 'error', message: string }
  const [pngScale, setPngScale] = useState(2); // 2x Retina
  const [pngBgOverride, setPngBgOverride] = useState(null);
  const [hasSvg, setHasSvg] = useState(true);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isCopyingPng, setIsCopyingPng] = useState(false);
  const toastTimerRef = useRef(null);

  const defaultPngBg = theme === 'light' ? '#ffffff' : '#071426';
  const pngBg = pngBgOverride ?? defaultPngBg;

  const handleClose = () => {
    setPngBgOverride(null);
    setToast(null);
    onClose();
  };

  // Detect mounted SVG outside render to keep ref access React-Compiler safe
  useEffect(() => {
    if (!isOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      setHasSvg(Boolean(svgRef?.current));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, viewMode, svgRef]);

  // Close on Escape key for WCAG 2.1 keyboard accessibility
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPngBgOverride(null);
        setToast(null);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const hasDataset = Boolean(dataset?.columns && dataset.columns.length > 0);

  const sanitizedFilename = (projectName || 'chartzee-export')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-');

  const showToast = (message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ type, message });
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  };

  const handleExportPNG = async () => {
    if (!hasSvg) {
      showToast('PNG export requires a graphic view (Chart, Dashboard, or Mind Map).', 'error');
      return;
    }
    setIsExportingPng(true);
    const ok = await exportPNG(svgRef.current, `${sanitizedFilename}.png`, {
      scale: pngScale,
      background: pngBg
    });
    setIsExportingPng(false);
    if (ok) {
      showToast('PNG downloaded', 'success');
    } else {
      showToast('Failed to render PNG image. Try exporting as SVG instead.', 'error');
    }
  };

  const handleCopyPNG = async () => {
    if (!hasSvg) {
      showToast('PNG copy requires a graphic view (Chart, Dashboard, or Mind Map).', 'error');
      return;
    }
    setIsCopyingPng(true);
    const ok = await copyPNGToClipboard(svgRef.current, {
      scale: pngScale,
      background: pngBg
    });
    setIsCopyingPng(false);
    if (ok) {
      showToast('PNG copied to clipboard', 'success');
    } else {
      showToast('Could not copy PNG to clipboard (browser permission or API unsupported).', 'error');
    }
  };

  const handleExportSVG = () => {
    if (!hasSvg) {
      showToast('SVG export requires a graphic view (Chart, Dashboard, or Mind Map).', 'error');
      return;
    }
    const ok = exportSVG(svgRef.current, `${sanitizedFilename}.svg`);
    if (ok) {
      showToast('SVG downloaded', 'success');
    } else {
      showToast('Failed to export SVG vector file.', 'error');
    }
  };

  const handleCopySVG = async () => {
    if (!hasSvg) {
      showToast('SVG copy requires a graphic view (Chart, Dashboard, or Mind Map).', 'error');
      return;
    }
    const ok = await copySVGToClipboard(svgRef.current);
    if (ok) {
      showToast('SVG markup copied to clipboard', 'success');
    } else {
      showToast('Could not copy SVG to clipboard.', 'error');
    }
  };

  const handleExportCSV = () => {
    if (!hasDataset) {
      showToast('No tabular dataset available to export as CSV.', 'error');
      return;
    }
    const ok = exportCSV(dataset.columns, dataset.rows, `${sanitizedFilename}.csv`);
    if (ok) {
      showToast('CSV downloaded', 'success');
    } else {
      showToast('Failed to export CSV dataset.', 'error');
    }
  };

  const handleExportJSON = () => {
    const ok = exportProjectJSON(currentProjectState, `${sanitizedFilename}.chartzee.json`);
    if (ok) {
      showToast('Project JSON downloaded', 'success');
    } else {
      showToast('Failed to export project JSON.', 'error');
    }
  };

  const secondaryBtnStyle = {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-medium)',
    color: 'var(--text-primary)',
    fontSize: '12px',
    fontWeight: 600,
    padding: '6px 14px',
    borderRadius: 'var(--radius-sm)'
  };

  const actionRowStyle = {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '8px'
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal-container modal-export"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-wrap">
            <Download size={20} color="#1260FF" aria-hidden="true" />
            <h3 id="export-modal-title">Export Graphics &amp; Data</h3>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            onClick={handleClose}
            aria-label="Close export modal"
          >
            ✕
          </button>
        </div>

        {/* Brand identity banner */}
        <div className="export-brand-banner">
          <ChartzeeLogo size={28} showWordmark={true} showTagline={true} />
          <span className="export-brand-slogan">Charts. Maps. Ideas. Connected.</span>
        </div>

        {toast && (
          <div
            className="export-toast-banner"
            role={toast.type === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            style={
              toast.type === 'error'
                ? {
                    background: 'rgba(244, 63, 94, 0.14)',
                    color: '#f43f5e',
                    borderColor: 'rgba(244, 63, 94, 0.4)'
                  }
                : undefined
            }
          >
            {toast.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            <span>{toast.message}</span>
          </div>
        )}

        {!hasSvg && (
          <div
            role="note"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              padding: '10px 14px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--accent-surface)',
              border: '1px solid var(--accent-border)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              lineHeight: 1.45
            }}
          >
            <Info
              size={16}
              style={{ flexShrink: 0, marginTop: '1px', color: 'var(--accent-icon)' }}
              aria-hidden="true"
            />
            <span>
              PNG and SVG graphic export is available in <strong>Chart</strong>,{' '}
              <strong>Dashboard</strong>, and <strong>Mind Map</strong> views
              {viewMode ? ` (current view: ${viewMode})` : ''}. CSV and Project JSON exports
              remain active below.
            </span>
          </div>
        )}

        <div className="export-options-grid">
          {/* Option 1: High-Res PNG */}
          <div className="export-option-card" style={!hasSvg ? { opacity: 0.72 } : undefined}>
            <div className="option-top">
              <div className="option-icon-box option-icon-cyan">
                <Image size={22} aria-hidden="true" />
              </div>
              <div>
                <h4>High-Resolution PNG</h4>
                <p>
                  Rasterized 2x retina image suitable for presentations, documents, and sharing.
                </p>
              </div>
            </div>

            <div className="option-settings-row">
              <label htmlFor="export-png-scale">Resolution:</label>
              <select
                id="export-png-scale"
                value={pngScale}
                onChange={(e) => setPngScale(Number(e.target.value))}
                disabled={!hasSvg}
              >
                <option value={1}>1x Standard (DPI 96)</option>
                <option value={2}>2x Retina (DPI 192, crisp)</option>
                <option value={3}>3x Ultra (DPI 288)</option>
              </select>

              <label htmlFor="export-png-bg">Background:</label>
              <select
                id="export-png-bg"
                value={pngBg}
                onChange={(e) => setPngBgOverride(e.target.value)}
                disabled={!hasSvg}
              >
                <option value="#071426">Midnight Dark (#071426)</option>
                <option value="#ffffff">White (#ffffff)</option>
                <option value="transparent">Transparent</option>
              </select>
            </div>

            <div style={actionRowStyle}>
              <button
                type="button"
                className="btn-export-action"
                onClick={handleExportPNG}
                disabled={!hasSvg || isExportingPng}
              >
                <Download size={14} aria-hidden="true" />
                <span>{isExportingPng ? 'Rendering…' : 'Download PNG'}</span>
              </button>
              <button
                type="button"
                style={secondaryBtnStyle}
                onClick={handleCopyPNG}
                disabled={!hasSvg || isCopyingPng}
                aria-label="Copy PNG image to clipboard"
              >
                <Copy size={14} aria-hidden="true" />
                <span>{isCopyingPng ? 'Copying…' : 'Copy PNG'}</span>
              </button>
            </div>
          </div>

          {/* Option 2: Scalable Vector SVG */}
          <div className="export-option-card" style={!hasSvg ? { opacity: 0.72 } : undefined}>
            <div className="option-top">
              <div className="option-icon-box option-icon-purple">
                <Code size={22} aria-hidden="true" />
              </div>
              <div>
                <h4>Pure Vector SVG</h4>
                <p>
                  Infinitely scalable vector format with embedded typography and resolved theme
                  colors. Ideal for Figma and Illustrator.
                </p>
              </div>
            </div>

            <div style={actionRowStyle}>
              <button
                type="button"
                className="btn-export-action"
                onClick={handleExportSVG}
                disabled={!hasSvg}
              >
                <Download size={14} aria-hidden="true" />
                <span>Download Vector SVG</span>
              </button>
              <button
                type="button"
                style={secondaryBtnStyle}
                onClick={handleCopySVG}
                disabled={!hasSvg}
                aria-label="Copy SVG markup to clipboard"
              >
                <Copy size={14} aria-hidden="true" />
                <span>Copy SVG</span>
              </button>
            </div>
          </div>

          {/* Option 3: Source CSV */}
          <div className="export-option-card">
            <div className="option-top">
              <div className="option-icon-box option-icon-green">
                <FileSpreadsheet size={22} aria-hidden="true" />
              </div>
              <div>
                <h4>Clean CSV Dataset</h4>
                <p>
                  Export the current sanitized table data, including any edits you made directly in
                  the app.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="btn-export-action"
              onClick={handleExportCSV}
              disabled={!hasDataset}
            >
              <Download size={14} aria-hidden="true" />
              <span>Download CSV</span>
            </button>
          </div>

          {/* Option 4: Full Project JSON */}
          <div className="export-option-card">
            <div className="option-top">
              <div className="option-icon-box option-icon-amber">
                <FileJson size={22} aria-hidden="true" />
              </div>
              <div>
                <h4>Complete Project JSON</h4>
                <p>
                  Preserves raw text, parsed nodes, custom coordinates, active filters, and chart
                  configuration.
                </p>
              </div>
            </div>

            <button type="button" className="btn-export-action" onClick={handleExportJSON}>
              <Download size={14} aria-hidden="true" />
              <span>Download .chartzee.json</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
