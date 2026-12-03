// src/components/Modals/ExamplesModal.jsx
import React from 'react';
import { Sparkles, BarChart3, Calendar, Network, LayoutDashboard, ArrowRight } from 'lucide-react';
import ChartzeeLogo from '../ChartzeeLogo';
import { SAMPLES } from '../../constants/sampleData';

const TYPE_ICONS = {
  tabular: BarChart3,
  timeline: Calendar,
  mindmap: Network,
  dashboard: LayoutDashboard
};

export default function ExamplesModal({ isOpen, onClose, onSelectSample }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container modal-examples" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <ChartzeeLogo size={28} showWordmark={true} showTagline={false} />
            <h3 style={{ marginLeft: '6px' }}>Curated Starters</h3>
          </div>
          <button type="button" className="btn-modal-close" onClick={onClose}>✕</button>
        </div>

        <p className="modal-subtitle">
          Explore realistic datasets tailored for interactive charts, timelines, multi-view dashboards, and mind mapping.
        </p>

        <div className="samples-grid">
          {SAMPLES.map(sample => {
            const Icon = TYPE_ICONS[sample.type] || BarChart3;

            return (
              <div
                key={sample.id}
                className="sample-card"
                onClick={() => {
                  onSelectSample(sample);
                  onClose();
                }}
              >
                <div className="sample-card-header">
                  <div className="sample-icon-box">
                    <Icon size={18} />
                  </div>
                  <span className="sample-type-badge">{sample.recommendedView}</span>
                </div>

                <h4 className="sample-name">{sample.name}</h4>
                <p className="sample-desc">{sample.description}</p>

                <div className="sample-card-footer">
                  <span className="sample-action-text">Load &amp; Explore</span>
                  <ArrowRight size={14} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
