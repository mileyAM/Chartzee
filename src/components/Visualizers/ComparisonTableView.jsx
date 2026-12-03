// src/components/Visualizers/ComparisonTableView.jsx
import React, { useState, useMemo } from 'react';
import { ArrowUpDown, Search, AlertCircle, Plus, Trash2, Edit2, Check } from 'lucide-react';

export default function ComparisonTableView({
  dataset,
  onCellEdit,
  activeFilter,
  onSelectCategory,
  isCompact = false
}) {
  const { columns, columnMetadata, rows, missingValues } = dataset || { columns: [], columnMetadata: {}, rows: [], missingValues: [] };

  const [sortCol, setSortCol] = useState(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCell, setEditingCell] = useState(null); // { rowId, col }
  const [editValue, setEditValue] = useState('');

  // Handle Sort
  const handleSort = (col) => {
    if (sortCol === col) {
      setSortAsc(!sortAsc);
    } else {
      setSortCol(col);
      setSortAsc(true);
    }
  };

  // Filter & Sort Rows
  const processedRows = useMemo(() => {
    if (!rows || rows.length === 0) return [];
    let result = [...rows];

    // Search filter
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(r => {
        return columns.some(c => String(r[c] || '').toLowerCase().includes(q));
      });
    }

    // Sort
    if (sortCol) {
      result.sort((a, b) => {
        const valA = a[sortCol];
        const valB = b[sortCol];
        if (valA === null || valA === undefined) return 1;
        if (valB === null || valB === undefined) return -1;
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortAsc ? valA - valB : valB - valA;
        }
        return sortAsc
          ? String(valA).localeCompare(String(valB))
          : String(valB).localeCompare(String(valA));
      });
    }

    return result;
  }, [rows, columns, searchTerm, sortCol, sortAsc]);

  const handleStartEdit = (rowId, col, currentVal) => {
    setEditingCell({ rowId, col });
    setEditValue(currentVal !== null && currentVal !== undefined ? String(currentVal) : '');
  };

  const handleCommitEdit = (rowId, col) => {
    if (!editingCell) return;
    if (onCellEdit) {
      onCellEdit(rowId, col, editValue);
    }
    setEditingCell(null);
  };

  if (!rows || rows.length === 0) {
    return (
      <div className="empty-state-canvas">
        <div className="empty-state-icon">📋</div>
        <h3>No Data to Display in Table</h3>
        <p>Supply tabular data on the left to inspect records.</p>
      </div>
    );
  }

  return (
    <div className={`comparison-table-container ${isCompact ? 'is-compact' : ''}`}>
      {/* Top Search & Filter Bar */}
      <div className="table-controls-bar">
        <div className="table-search-input">
          <Search size={15} />
          <input
            type="text"
            placeholder="Search records across all columns…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              type="button"
              className="btn-clear-search"
              onClick={() => setSearchTerm('')}
            >
              ✕
            </button>
          )}
        </div>

        <div className="table-stats">
          <span>Showing <strong>{processedRows.length}</strong> of {rows.length} rows</span>
          {missingValues && missingValues.length > 0 && (
            <span className="table-missing-badge">
              <AlertCircle size={13} />
              {missingValues.length} missing values
            </span>
          )}
        </div>
      </div>

      {/* Main Data Grid */}
      <div className="table-scroll-wrapper">
        <table className="comparison-table">
          <thead>
            <tr>
              <th className="th-row-num">#</th>
              {columns.map(col => {
                const meta = columnMetadata[col] || {};
                const isSorted = sortCol === col;
                return (
                  <th
                    key={col}
                    onClick={() => handleSort(col)}
                    className={`th-column ${isSorted ? 'is-sorted' : ''}`}
                    title="Click to sort column"
                  >
                    <div className="th-content">
                      <span className="col-name">{col}</span>
                      <span className="col-type-tag">{meta.type || 'text'}</span>
                      <ArrowUpDown size={12} className={`sort-icon ${isSorted ? 'active' : ''}`} />
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {processedRows.map((row, rIdx) => {
              const isFiltered = activeFilter && String(row[activeFilter.column]) !== String(activeFilter.value);

              return (
                <tr
                  key={`row-${row._id || rIdx}`}
                  className={`table-row ${isFiltered ? 'is-dimmed' : ''}`}
                >
                  <td className="td-row-num">{rIdx + 1}</td>
                  {columns.map(col => {
                    const rawVal = row[col];
                    const isMissing = rawVal === null || rawVal === undefined || rawVal === '';
                    const isEditing = editingCell?.rowId === row._id && editingCell?.col === col;

                    return (
                      <td
                        key={`cell-${col}-${row._id || rIdx}`}
                        className={`table-cell ${isMissing ? 'is-missing' : ''}`}
                        onDoubleClick={() => handleStartEdit(row._id, col, rawVal)}
                        title="Double-click to edit cell"
                      >
                        {isEditing ? (
                          <div className="cell-edit-box">
                            <input
                              type="text"
                              value={editValue}
                              autoFocus
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={() => handleCommitEdit(row._id, col)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleCommitEdit(row._id, col);
                                if (e.key === 'Escape') setEditingCell(null);
                              }}
                              className="cell-input"
                            />
                            <button
                              type="button"
                              className="btn-cell-confirm"
                              onClick={() => handleCommitEdit(row._id, col)}
                            >
                              <Check size={12} />
                            </button>
                          </div>
                        ) : (
                          <div className="cell-view-box">
                            {isMissing ? (
                              <span className="missing-val-pill">null / empty</span>
                            ) : typeof rawVal === 'number' ? (
                              <span className="numeric-cell">{rawVal.toLocaleString()}</span>
                            ) : (
                              <span>{String(rawVal)}</span>
                            )}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
