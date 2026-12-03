// src/components/Visualizers/TimelineView.jsx
import React, { useState, useMemo } from 'react';
import { Calendar, Tag, User, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { DEFAULT_PALETTE } from '../../constants/palettes';

export default function TimelineView({
  dataset,
  palette = DEFAULT_PALETTE,
  activeFilter,
  onSelectCategory,
  svgRef
}) {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { columns, columnMetadata, rows } = dataset || { columns: [], columnMetadata: {}, rows: [] };

  // Detect Date, Label, Category, Status columns
  const dateCol = useMemo(() => {
    return columns.find(c => columnMetadata[c]?.isDate) ||
      columns.find(c => c.toLowerCase().includes('date') || c.toLowerCase().includes('time')) ||
      columns[0];
  }, [columns, columnMetadata]);

  const milestoneCol = useMemo(() => {
    return columns.find(c => c !== dateCol && (c.toLowerCase().includes('milestone') || c.toLowerCase().includes('event') || c.toLowerCase().includes('task') || c.toLowerCase().includes('name'))) ||
      columns.find(c => c !== dateCol) ||
      columns[1];
  }, [columns, dateCol]);

  const categoryCol = useMemo(() => {
    return columns.find(c => c !== dateCol && c !== milestoneCol && (c.toLowerCase().includes('cat') || c.toLowerCase().includes('type') || c.toLowerCase().includes('track'))) ||
      columns[2];
  }, [columns, dateCol, milestoneCol]);

  const statusCol = useMemo(() => {
    return columns.find(c => c.toLowerCase().includes('status') || c.toLowerCase().includes('state')) || null;
  }, [columns]);

  // Sort rows chronologically
  const sortedEvents = useMemo(() => {
    if (!rows || rows.length === 0) return [];
    const items = [...rows];
    items.sort((a, b) => {
      const dateA = new Date(a[dateCol] || 0).getTime();
      const dateB = new Date(b[dateCol] || 0).getTime();
      return isNaN(dateA) || isNaN(dateB) ? 0 : dateA - dateB;
    });
    return items;
  }, [rows, dateCol]);

  // Unique categories
  const categories = useMemo(() => {
    if (!categoryCol) return [];
    return Array.from(new Set(sortedEvents.map(e => String(e[categoryCol] || 'General'))));
  }, [sortedEvents, categoryCol]);

  // Filtered events
  const displayedEvents = useMemo(() => {
    return sortedEvents.filter(e => {
      if (statusFilter !== 'ALL' && statusCol) {
        if (String(e[statusCol]).toLowerCase() !== statusFilter.toLowerCase()) return false;
      }
      if (activeFilter && activeFilter.column) {
        if (String(e[activeFilter.column]) !== String(activeFilter.value)) return false;
      }
      return true;
    });
  }, [sortedEvents, statusFilter, statusCol, activeFilter]);

  if (!rows || rows.length === 0) {
    return (
      <div className="empty-state-canvas">
        <div className="empty-state-icon">⏱️</div>
        <h3>No Timeline Data Found</h3>
        <p>Ensure your dataset contains a date column and milestone descriptions.</p>
      </div>
    );
  }

  return (
    <div className="timeline-container">
      {/* Top Filter and Category Bar */}
      <div className="timeline-filter-bar">
        <div className="category-pills">
          <span className="filter-label">Categories:</span>
          {categories.map((cat, i) => {
            const isSelected = activeFilter?.value === cat;
            return (
              <button
                key={cat}
                type="button"
                className={`legend-pill ${isSelected ? 'is-active' : ''}`}
                onClick={() => onSelectCategory && onSelectCategory(categoryCol, isSelected ? null : cat)}
              >
                <span className="legend-dot" style={{ backgroundColor: palette.colors[i % palette.colors.length] }} />
                <span>{cat}</span>
              </button>
            );
          })}
        </div>

        {statusCol && (
          <div className="status-toggle-group">
            <span className="filter-label">Status:</span>
            {['ALL', 'Completed', 'In Progress', 'Planned'].map(st => (
              <button
                key={st}
                type="button"
                className={`btn-status-filter ${statusFilter === st ? 'is-active' : ''}`}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Timeline Track */}
      <div className="timeline-track-wrapper">
        <div className="timeline-track-line" />

        <div className="timeline-events-grid">
          {displayedEvents.map((evt, idx) => {
            const dateStr = String(evt[dateCol] || 'TBD');
            const title = String(evt[milestoneCol] || `Milestone ${idx + 1}`);
            const category = categoryCol ? String(evt[categoryCol] || 'General') : 'Milestone';
            const status = statusCol ? String(evt[statusCol] || 'Planned') : null;
            const isSelected = selectedEvent?._id === evt._id;

            const catIndex = categories.indexOf(category);
            const catColor = palette.colors[(catIndex >= 0 ? catIndex : idx) % palette.colors.length];

            const isCompleted = status?.toLowerCase().includes('complete') || status?.toLowerCase().includes('done');
            const isInProgress = status?.toLowerCase().includes('progress');

            return (
              <div
                key={`evt-${evt._id || idx}`}
                className={`timeline-card ${isSelected ? 'is-selected' : ''}`}
                onClick={() => setSelectedEvent(evt)}
                style={{ '--card-accent': catColor }}
              >
                {/* Milestone Node on Track */}
                <div className="timeline-node-marker" style={{ backgroundColor: catColor }}>
                  {isCompleted ? <CheckCircle2 size={14} color="#ffffff" /> : isInProgress ? <Clock size={14} color="#ffffff" /> : <div className="node-inner-dot" />}
                </div>

                <div className="card-top-meta">
                  <span className="event-date">
                    <Calendar size={13} />
                    {dateStr}
                  </span>
                  <span className="event-category-badge" style={{ borderColor: catColor, color: catColor }}>
                    {category}
                  </span>
                </div>

                <h4 className="event-title">{title}</h4>

                {/* Additional event attributes */}
                <div className="event-attributes">
                  {columns
                    .filter(c => c !== dateCol && c !== milestoneCol && c !== categoryCol && c !== statusCol && !c.startsWith('_'))
                    .slice(0, 2)
                    .map(c => (
                      <div key={c} className="event-meta-row">
                        <span className="meta-key">{c}:</span>
                        <span className="meta-val">{String(evt[c] !== null ? evt[c] : '—')}</span>
                      </div>
                    ))}
                </div>

                {status && (
                  <div className="card-status-footer">
                    <span className={`status-pill status-${status.toLowerCase().replace(/\s+/g, '-')}`}>
                      {status}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Event Details Modal / Drawer */}
      {selectedEvent && (
        <div className="timeline-detail-drawer">
          <div className="drawer-header">
            <h3>{selectedEvent[milestoneCol]}</h3>
            <button
              type="button"
              className="btn-close-drawer"
              onClick={() => setSelectedEvent(null)}
            >
              ✕
            </button>
          </div>
          <div className="drawer-body">
            <div className="drawer-date-badge">
              <Calendar size={16} />
              <span>{selectedEvent[dateCol]}</span>
            </div>

            <div className="drawer-fields-list">
              {columns.filter(c => !c.startsWith('_')).map(c => (
                <div key={c} className="drawer-field-item">
                  <span className="field-name">{c}</span>
                  <span className="field-value">{String(selectedEvent[c] !== null ? selectedEvent[c] : '—')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
