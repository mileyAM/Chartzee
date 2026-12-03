// src/components/Modals/ExamplesModal.jsx
import React, { useEffect } from 'react';
import { BarChart3, Calendar, Network, LayoutDashboard, ArrowRight } from 'lucide-react';
import ChartzeeLogo from '../ChartzeeLogo';
import { SAMPLES } from '../../constants/sampleData';

const TYPE_ICONS = {
  tabular: BarChart3,
  timeline: Calendar,
  mindmap: Network,
  dashboard: LayoutDashboard
};

/**
 * Modal dialog displaying curated starter datasets for charts, timelines, dashboards, and mind maps.
 */
export default function ExamplesModal({ isOpen, onClose, onSelectSample }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-container modal-examples"
        role="dialog"
        aria-modal="true"
        aria-labelledby="examples-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-wrap">
            <ChartzeeLogo size={28} showWordmark={true} showTagline={false} />
            <h3 id="examples-modal-title" style={{ marginLeft: '6px' }}>
              Curated Starters
            </h3>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            onClick={onClose}
            aria-label="Close curated starters modal"
          >
            ✕
          </button>
        </div>

        <p className="modal-subtitle">
          Explore realistic datasets tailored for interactive charts, timelines, multi-view
          dashboards, and mind mapping.
        </p>

        <div className="samples-grid">
          {SAMPLES.map((sample) => {
            const Icon = TYPE_ICONS[sample.type] || BarChart3;

            return (
              <button
                key={sample.id}
                type="button"
                className="sample-card"
                style={{
                  alignItems: 'stretch',
                  justifyContent: 'flex-start',
                  textAlign: 'left',
                  color: 'inherit',
                  width: '100%'
                }}
                onClick={() => {
                  onSelectSample(sample);
                  onClose();
                }}
                aria-label={`Load ${sample.name} (${sample.recommendedView} view)`}
              >
                <div className="sample-card-header">
                  <div className="sample-icon-box">
                    <Icon size={18} aria-hidden="true" />
                  </div>
                  <span className="sample-type-badge">{sample.recommendedView}</span>
                </div>

                <h4 className="sample-name">{sample.name}</h4>
                <p className="sample-desc">{sample.description}</p>

                <div className="sample-card-footer">
                  <span className="sample-action-text">Load &amp; Explore</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
