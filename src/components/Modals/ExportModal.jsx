// src/components/Modals/ExportModal.jsx
import React, { useState } from 'react';
import { Download, Image, Code, FileSpreadsheet, FileJson, Check } from 'lucide-react';
import ChartzeeLogo from '../ChartzeeLogo';
import { exportSVG, exportPNG, exportCSV, exportProjectJSON } from '../../utils/exporter';

export default function ExportModal({
  isOpen,
  onClose,
  projectName,
  svgRef,
  dataset,
  currentProjectState
}) {
  const [copiedNotification, setCopiedNotification] = useState('');
  const [pngScale, setPngScale] = useState(2); // 2x Retina
  const [pngBg, setPngBg] = useState('#071426'); // Midnight brand canvas

  if (!isOpen) return null;

  const sanitizedFilename = (projectName || 'chartzee-export')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-');

  const handleExportPNG = () => {
    if (!svgRef?.current) return;
    exportPNG(svgRef.current, `${sanitizedFilename}.png`, {
      scale: pngScale,
      background: pngBg
    });
    showSuccess('PNG downloaded');
  };

  const handleExportSVG = () => {
    if (!svgRef?.current) return;
    exportSVG(svgRef.current, `${sanitizedFilename}.svg`);
    showSuccess('SVG downloaded');
  };

  const handleExportCSV = () => {
    if (!dataset?.columns || !dataset?.rows) return;
    exportCSV(dataset.columns, dataset.rows, `${sanitizedFilename}.csv`);
    showSuccess('CSV downloaded');
  };

  const handleExportJSON = () => {
    exportProjectJSON(currentProjectState, `${sanitizedFilename}.chartzee.json`);
    showSuccess('Project JSON downloaded');
  };

  const showSuccess = (msg) => {
    setCopiedNotification(msg);
    setTimeout(() => setCopiedNotification(''), 2500);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container modal-export" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <Download size={20} color="#1260FF" />
            <h3>Export Graphics &amp; Data</h3>
          </div>
          <button type="button" className="btn-modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Brand identity banner */}
        <div className="export-brand-banner">
          <ChartzeeLogo size={28} showWordmark={true} showTagline={true} />
          <span className="export-brand-slogan">Charts. Maps. Ideas. Connected.</span>
        </div>

        {copiedNotification && (
          <div className="export-toast-banner">
            <Check size={16} />
            <span>{copiedNotification}</span>
          </div>
        )}

        <div className="export-options-grid">
          {/* Option 1: High-Res PNG */}
          <div className="export-option-card">
            <div className="option-top">
              <div className="option-icon-box option-icon-cyan">
                <Image size={22} />
              </div>
              <div>
                <h4>High-Resolution PNG</h4>
                <p>Rasterized 2x retina image suitable for presentations, documents, and sharing.</p>
              </div>
            </div>

            <div className="option-settings-row">
              <label>Resolution:</label>
              <select value={pngScale} onChange={(e) => setPngScale(Number(e.target.value))}>
                <option value={1}>1x Standard (DPI 96)</option>
                <option value={2}>2x Retina (DPI 192, crisp)</option>
                <option value={3}>3x Ultra (DPI 288)</option>
              </select>

              <label>Background:</label>
              <select value={pngBg} onChange={(e) => setPngBg(e.target.value)}>
                <option value="#071426">Midnight Dark (#071426)</option>
                <option value="#ffffff">White (#ffffff)</option>
                <option value="transparent">Transparent</option>
              </select>
            </div>

            <button type="button" className="btn-export-action" onClick={handleExportPNG}>
              <Download size={14} />
              <span>Download PNG</span>
            </button>
          </div>

          {/* Option 2: Scalable Vector SVG */}
          <div className="export-option-card">
            <div className="option-top">
              <div className="option-icon-box option-icon-purple">
                <Code size={22} />
              </div>
              <div>
                <h4>Pure Vector SVG</h4>
                <p>Infinitely scalable vector format with embedded typography and paths. Ideal for Figma and Illustrator.</p>
              </div>
            </div>

            <button type="button" className="btn-export-action" onClick={handleExportSVG}>
              <Download size={14} />
              <span>Download Vector SVG</span>
            </button>
          </div>

          {/* Option 3: Source CSV */}
          <div className="export-option-card">
            <div className="option-top">
              <div className="option-icon-box option-icon-green">
                <FileSpreadsheet size={22} />
              </div>
              <div>
                <h4>Clean CSV Dataset</h4>
                <p>Export the current sanitized table data, including any edits you made directly in the app.</p>
              </div>
            </div>

            <button type="button" className="btn-export-action" onClick={handleExportCSV}>
              <Download size={14} />
              <span>Download CSV</span>
            </button>
          </div>

          {/* Option 4: Full Project JSON */}
          <div className="export-option-card">
            <div className="option-top">
              <div className="option-icon-box option-icon-amber">
                <FileJson size={22} />
              </div>
              <div>
                <h4>Complete Project JSON</h4>
                <p>Preserves raw text, parsed nodes, custom coordinates, active filters, and chart configuration.</p>
              </div>
            </div>

            <button type="button" className="btn-export-action" onClick={handleExportJSON}>
              <Download size={14} />
              <span>Download .chartzee.json</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
