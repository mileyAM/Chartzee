// src/components/Visualizers/InteractiveChart.jsx
import React, { useState, useRef, useMemo } from 'react';
import { DEFAULT_PALETTE } from '../../constants/palettes';

export default function InteractiveChart({
  dataset,
  config,
  onConfigChange,
  palette = DEFAULT_PALETTE,
  activeFilter,
  onSelectCategory,
  svgRef,
  customWidth = 840,
  customHeight = 500,
  isDashboard = false
}) {
  const [hoveredItem, setHoveredItem] = useState(null);
  const [hiddenSeries, setHiddenSeries] = useState(new Set());
  const containerRef = useRef(null);

  const { columns, columnMetadata, rows } = dataset || { columns: [], columnMetadata: {}, rows: [] };

  const chartType = config.chartType || 'bar';
  const xCol = config.xCol || (columns.find(c => columnMetadata[c]?.type === 'category' || columnMetadata[c]?.type === 'date') || columns[0]);
  
  // Available numeric columns
  const numericCols = useMemo(() => {
    return columns.filter(c => columnMetadata[c]?.isNumeric && c !== xCol);
  }, [columns, columnMetadata, xCol]);

  // Selected Y columns
  const selectedYCols = useMemo(() => {
    if (config.yCols && config.yCols.length > 0) {
      return config.yCols.filter(col => columns.includes(col));
    }
    return numericCols.slice(0, 2);
  }, [config.yCols, numericCols, columns]);

  // Active series (filtered by user clicking legend)
  const activeYCols = useMemo(() => {
    return selectedYCols.filter(y => !hiddenSeries.has(y));
  }, [selectedYCols, hiddenSeries]);

  const toggleSeries = (yCol) => {
    setHiddenSeries(prev => {
      const next = new Set(prev);
      if (next.has(yCol)) next.delete(yCol);
      else {
        // don't hide all series
        if (next.size < selectedYCols.length - 1) {
          next.add(yCol);
        }
      }
      return next;
    });
  };

  // Dimensions & Margins
  const width = customWidth;
  const height = customHeight;
  const margin = {
    top: 40,
    right: 40,
    bottom: chartType === 'pie' || chartType === 'donut' ? 30 : 60,
    left: chartType === 'pie' || chartType === 'donut' ? 30 : 70
  };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;

  // Filtered rows if activeFilter
  const displayRows = useMemo(() => {
    if (!rows || rows.length === 0) return [];
    if (!activeFilter || !activeFilter.column) return rows;
    return rows.filter(r => String(r[activeFilter.column]) === String(activeFilter.value));
  }, [rows, activeFilter]);

  // Scales & Bounds Calculation
  const { xCategories, yMin, yMax, yTicks, xNumericMin, xNumericMax } = useMemo(() => {
    if (displayRows.length === 0 || activeYCols.length === 0) {
      return { xCategories: [], yMin: 0, yMax: 100, yTicks: [0, 25, 50, 75, 100] };
    }

    const categories = displayRows.map(r => String(r[xCol] !== null && r[xCol] !== undefined ? r[xCol] : 'N/A'));

    let min = 0;
    let max = -Infinity;

    if (config.isStacked && (chartType === 'bar' || chartType === 'area')) {
      displayRows.forEach(r => {
        let sum = 0;
        activeYCols.forEach(y => {
          const val = Number(r[y]);
          if (!isNaN(val) && val > 0) sum += val;
        });
        if (sum > max) max = sum;
      });
    } else {
      activeYCols.forEach(y => {
        displayRows.forEach(r => {
          const val = Number(r[y]);
          if (!isNaN(val)) {
            if (val > max) max = val;
            if (val < min) min = val;
          }
        });
      });
    }

    if (max <= min) max = min + 10;
    // Add 10% breathing room to max
    const paddedMax = max > 0 ? max * 1.15 : 0;
    const paddedMin = min < 0 ? min * 1.15 : 0;

    // Generate 5 nice ticks
    const step = (paddedMax - paddedMin) / 4;
    const ticks = [];
    for (let i = 0; i <= 4; i++) {
      ticks.push(Number((paddedMin + i * step).toFixed(1)));
    }

    // For scatter plot X numeric check
    let xNumMin = 0;
    let xNumMax = 100;
    if (columnMetadata[xCol]?.isNumeric) {
      const xVals = displayRows.map(r => Number(r[xCol])).filter(v => !isNaN(v));
      xNumMin = Math.min(...xVals);
      xNumMax = Math.max(...xVals);
      if (xNumMax <= xNumMin) xNumMax = xNumMin + 10;
    }

    return {
      xCategories: categories,
      yMin: paddedMin,
      yMax: paddedMax,
      yTicks: ticks,
      xNumericMin: xNumMin,
      xNumericMax: xNumMax
    };
  }, [displayRows, activeYCols, xCol, config.isStacked, chartType, columnMetadata]);

  // Coordinate mappers
  const getY = (val) => {
    if (yMax === yMin) return innerHeight;
    const normalized = (val - yMin) / (yMax - yMin);
    return innerHeight - normalized * innerHeight;
  };

  const getX = (index) => {
    if (xCategories.length === 0) return 0;
    const step = innerWidth / xCategories.length;
    return index * step + step / 2;
  };

  const getNumericX = (val) => {
    if (xNumericMax === xNumericMin) return innerWidth / 2;
    return ((val - xNumericMin) / (xNumericMax - xNumericMin)) * innerWidth;
  };

  // Pie & Donut Math
  const pieData = useMemo(() => {
    if (chartType !== 'pie' && chartType !== 'donut') return [];
    const metric = activeYCols[0] || selectedYCols[0];
    if (!metric) return [];

    let total = 0;
    const items = displayRows.map((r, i) => {
      const val = Math.max(0, Number(r[metric]) || 0);
      total += val;
      return {
        label: String(r[xCol] || `Item ${i + 1}`),
        value: val,
        rawRow: r,
        index: i
      };
    });

    if (total === 0) return [];

    let currentAngle = -Math.PI / 2;
    return items.map(item => {
      const sliceAngle = (item.value / total) * 2 * Math.PI;
      const startAngle = currentAngle;
      const endAngle = currentAngle + sliceAngle;
      currentAngle += sliceAngle;
      return {
        ...item,
        total,
        percentage: ((item.value / total) * 100).toFixed(1),
        startAngle,
        endAngle,
        midAngle: startAngle + sliceAngle / 2
      };
    });
  }, [chartType, activeYCols, selectedYCols, displayRows, xCol]);

  // Total metric for central donut display
  const totalDonutValue = useMemo(() => {
    if (pieData.length === 0) return 0;
    return pieData[0].total.toLocaleString();
  }, [pieData]);

  if (!rows || rows.length === 0) {
    return (
      <div className="empty-state-canvas">
        <div className="empty-state-brand-icon">
          <img src="/logoEnhanced.png" alt="Chartzee" />
        </div>
        <h3>See What Matters</h3>
        <p>Turn data into clarity. Paste notes, tables, or choose an example on the left to begin exploring.</p>
      </div>
    );
  }

  return (
    <div className="interactive-chart-container" ref={containerRef}>
      {/* Legend & Series Toggle Bar */}
      <div className="chart-legend-bar">
        <div className="legend-items">
          {chartType === 'pie' || chartType === 'donut' ? (
            pieData.slice(0, 8).map((slice, i) => (
              <button
                key={slice.label}
                type="button"
                className={`legend-pill ${activeFilter?.value === slice.label ? 'is-active' : ''}`}
                onClick={() => onSelectCategory && onSelectCategory(xCol, slice.label)}
              >
                <span className="legend-dot" style={{ backgroundColor: palette.colors[i % palette.colors.length] }} />
                <span className="legend-name">{slice.label}</span>
                <span className="legend-val">{slice.percentage}%</span>
              </button>
            ))
          ) : (
            selectedYCols.map((yCol, i) => {
              const isHidden = hiddenSeries.has(yCol);
              return (
                <button
                  key={yCol}
                  type="button"
                  className={`legend-pill ${isHidden ? 'is-hidden' : ''}`}
                  onClick={() => toggleSeries(yCol)}
                  title="Click to toggle series visibility"
                >
                  <span
                    className="legend-dot"
                    style={{ backgroundColor: isHidden ? '#64748b' : palette.colors[i % palette.colors.length] }}
                  />
                  <span className="legend-name">{yCol}</span>
                  {isHidden && <span className="legend-strike">(hidden)</span>}
                </button>
              );
            })
          )}
        </div>

        {activeFilter && (
          <div className="active-filter-badge">
            <span>Filtered: <strong>{activeFilter.value}</strong></span>
            <button
              type="button"
              className="btn-reset-filter"
              onClick={() => onSelectCategory && onSelectCategory(null, null)}
              title="Reset Cross-Filter"
            >
              ✕ Reset
            </button>
          </div>
        )}
      </div>

      {/* Main SVG Graphics Canvas */}
      <div className="svg-wrapper">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="chartzee-svg"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            {/* Gradients for each active palette color */}
            {palette.colors.map((color, i) => (
              <linearGradient key={`grad-${i}`} id={`chartzee-grad-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={color} stopOpacity="0.85" />
                <stop offset="100%" stopColor={color} stopOpacity="0.15" />
              </linearGradient>
            ))}
            <filter id="glow-effect" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background Grid & Axes for Cartesian Charts */}
          {chartType !== 'pie' && chartType !== 'donut' && (
            <g transform={`translate(${margin.left}, ${margin.top})`}>
              {/* Horizontal Gridlines & Y-Axis Labels */}
              {yTicks.map((tickVal, i) => {
                const yPos = getY(tickVal);
                return (
                  <g key={`ytick-${i}`} className="grid-row">
                    <line
                      x1={0}
                      y1={yPos}
                      x2={innerWidth}
                      y2={yPos}
                      stroke="var(--border-subtle, rgba(255,255,255,0.08))"
                      strokeDasharray={i === 0 ? 'none' : '4 4'}
                    />
                    <text
                      x={-12}
                      y={yPos + 4}
                      textAnchor="end"
                      fill="var(--text-muted, #94a3b8)"
                      fontSize="11"
                      fontFamily="Inter, sans-serif"
                    >
                      {tickVal >= 1000 ? `${(tickVal / 1000).toFixed(1)}k` : tickVal}
                    </text>
                  </g>
                );
              })}

              {/* Y Axis Title */}
              <text
                x={-innerHeight / 2}
                y={-48}
                transform="rotate(-90)"
                textAnchor="middle"
                fill="var(--text-secondary, #cbd5e1)"
                fontSize="12"
                fontWeight="500"
              >
                {activeYCols.join(' & ')}
              </text>

              {/* X Axis Baseline */}
              <line
                x1={0}
                y1={innerHeight}
                x2={innerWidth}
                y2={innerHeight}
                stroke="var(--border-strong, rgba(255,255,255,0.2))"
                strokeWidth="1.5"
              />

              {/* X Axis Labels */}
              {xCategories.map((cat, i) => {
                const xPos = getX(i);
                const isSelected = activeFilter?.value === cat;
                return (
                  <g
                    key={`xcat-${i}`}
                    transform={`translate(${xPos}, ${innerHeight + 16})`}
                    className="x-axis-label-group"
                    onClick={() => onSelectCategory && onSelectCategory(xCol, cat)}
                    style={{ cursor: 'pointer' }}
                  >
                    <text
                      textAnchor="middle"
                      fill={isSelected ? '#00d2ff' : 'var(--text-muted, #94a3b8)'}
                      fontSize={xCategories.length > 10 ? '10' : '11'}
                      fontWeight={isSelected ? '600' : '400'}
                      transform={xCategories.length > 8 ? 'rotate(-25)' : undefined}
                    >
                      {cat.length > 14 ? `${cat.substring(0, 12)}…` : cat}
                    </text>
                  </g>
                );
              })}

              {/* X Axis Title */}
              <text
                x={innerWidth / 2}
                y={innerHeight + 48}
                textAnchor="middle"
                fill="var(--text-secondary, #cbd5e1)"
                fontSize="12"
                fontWeight="500"
              >
                {xCol}
              </text>
            </g>
          )}

          {/* 1. BAR CHART RENDERING */}
          {chartType === 'bar' && (
            <g transform={`translate(${margin.left}, ${margin.top})`}>
              {displayRows.map((row, rIdx) => {
                const catLabel = String(row[xCol]);
                const isFiltered = activeFilter && activeFilter.value !== catLabel;
                const slotWidth = innerWidth / displayRows.length;
                const groupPadding = slotWidth * 0.2;
                const availableGroupWidth = slotWidth - groupPadding;
                const barWidth = config.isStacked
                  ? availableGroupWidth
                  : availableGroupWidth / Math.max(1, activeYCols.length);

                let accumulatedY = 0;

                return (
                  <g
                    key={`bar-group-${rIdx}`}
                    opacity={isFiltered ? 0.35 : 1}
                    className="chart-bar-group"
                    onClick={() => onSelectCategory && onSelectCategory(xCol, catLabel)}
                  >
                    {activeYCols.map((yCol, yIdx) => {
                      const val = Number(row[yCol]) || 0;
                      const barHeight = Math.max(2, (val / (yMax - yMin)) * innerHeight);
                      
                      let barX = rIdx * slotWidth + groupPadding / 2;
                      let barY = innerHeight - barHeight;

                      if (config.isStacked) {
                        barY = innerHeight - accumulatedY - barHeight;
                        accumulatedY += barHeight;
                      } else {
                        barX += yIdx * barWidth;
                      }

                      const color = palette.colors[yIdx % palette.colors.length];
                      const isHovered = hoveredItem?.rowIdx === rIdx && hoveredItem?.yIdx === yIdx;

                      return (
                        <rect
                          key={`rect-${rIdx}-${yCol}`}
                          x={barX}
                          y={barY}
                          width={Math.max(4, barWidth - 2)}
                          height={barHeight}
                          rx={3}
                          fill={color}
                          stroke={isHovered ? '#ffffff' : 'none'}
                          strokeWidth={isHovered ? 2 : 0}
                          className="interactive-bar-rect"
                          style={{
                            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                            cursor: 'pointer'
                          }}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredItem({
                              rowIdx: rIdx,
                              yIdx,
                              title: catLabel,
                              series: yCol,
                              value: val,
                              x: rect.left + rect.width / 2,
                              y: rect.top - 10
                            });
                          }}
                          onMouseLeave={() => setHoveredItem(null)}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </g>
          )}

          {/* 2. LINE & AREA CHART RENDERING */}
          {(chartType === 'line' || chartType === 'area') && (
            <g transform={`translate(${margin.left}, ${margin.top})`}>
              {activeYCols.map((yCol, yIdx) => {
                const color = palette.colors[yIdx % palette.colors.length];
                const points = displayRows.map((r, i) => {
                  const val = Number(r[yCol]) || 0;
                  return { x: getX(i), y: getY(val), val, cat: String(r[xCol]) };
                });

                if (points.length === 0) return null;

                // Build smooth Bezier path
                let pathD = `M ${points[0].x} ${points[0].y}`;
                for (let i = 0; i < points.length - 1; i++) {
                  const curr = points[i];
                  const next = points[i + 1];
                  const cpX = (curr.x + next.x) / 2;
                  pathD += ` C ${cpX} ${curr.y}, ${cpX} ${next.y}, ${next.x} ${next.y}`;
                }

                // Area fill path
                const areaD = `${pathD} L ${points[points.length - 1].x} ${innerHeight} L ${points[0].x} ${innerHeight} Z`;

                return (
                  <g key={`line-series-${yCol}`} className="line-series-group">
                    {/* Area fill */}
                    {(chartType === 'area' || config.fillArea) && (
                      <path
                        d={areaD}
                        fill={`url(#chartzee-grad-${yIdx % palette.colors.length})`}
                        opacity="0.8"
                      />
                    )}

                    {/* Main stroke line */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke={color}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Data Points */}
                    {points.map((pt, pIdx) => {
                      const isHovered = hoveredItem?.rowIdx === pIdx && hoveredItem?.yIdx === yIdx;
                      return (
                        <circle
                          key={`pt-${pIdx}`}
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? 6 : 4}
                          fill={isHovered ? '#ffffff' : color}
                          stroke={isHovered ? color : '#0f172a'}
                          strokeWidth="2"
                          className="interactive-point"
                          style={{ cursor: 'pointer', transition: 'r 0.15s ease' }}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setHoveredItem({
                              rowIdx: pIdx,
                              yIdx,
                              title: pt.cat,
                              series: yCol,
                              value: pt.val,
                              x: rect.left + rect.width / 2,
                              y: rect.top - 10
                            });
                          }}
                          onMouseLeave={() => setHoveredItem(null)}
                          onClick={() => onSelectCategory && onSelectCategory(xCol, pt.cat)}
                        />
                      );
                    })}
                  </g>
                );
              })}
            </g>
          )}

          {/* 3. SCATTER PLOT RENDERING */}
          {chartType === 'scatter' && (
            <g transform={`translate(${margin.left}, ${margin.top})`}>
              {displayRows.map((r, rIdx) => {
                const xVal = Number(r[xCol]);
                const isXNum = columnMetadata[xCol]?.isNumeric && !isNaN(xVal);
                const yVal = Number(activeYCols[0] ? r[activeYCols[0]] : 0);
                const sizeVal = activeYCols[1] ? Number(r[activeYCols[1]]) : 1;

                if (isNaN(yVal)) return null;

                const cx = isXNum ? getNumericX(xVal) : getX(rIdx);
                const cy = getY(yVal);
                const rRadius = Math.max(5, Math.min(22, 6 + (sizeVal > 0 ? (sizeVal / (yMax || 100)) * 12 : 0)));
                const color = palette.colors[rIdx % palette.colors.length];
                const isHovered = hoveredItem?.rowIdx === rIdx;

                return (
                  <circle
                    key={`scatter-pt-${rIdx}`}
                    cx={cx}
                    cy={cy}
                    r={isHovered ? rRadius + 3 : rRadius}
                    fill={color}
                    fillOpacity="0.8"
                    stroke="#ffffff"
                    strokeWidth={isHovered ? 2.5 : 1}
                    className="interactive-scatter-bubble"
                    style={{ cursor: 'pointer', transition: 'all 0.15s ease' }}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoveredItem({
                        rowIdx: rIdx,
                        title: String(r[columns[0]] || `Item ${rIdx + 1}`),
                        series: `${xCol}: ${xVal} • ${activeYCols[0]}: ${yVal}`,
                        value: yVal,
                        x: rect.left + rect.width / 2,
                        y: rect.top - 10
                      });
                    }}
                    onMouseLeave={() => setHoveredItem(null)}
                    onClick={() => onSelectCategory && onSelectCategory(xCol, String(r[xCol]))}
                  />
                );
              })}
            </g>
          )}

          {/* 4. PIE & DONUT RENDERING */}
          {(chartType === 'pie' || chartType === 'donut') && (
            <g transform={`translate(${width / 2}, ${height / 2})`}>
              {pieData.map((slice, i) => {
                const outerRadius = Math.min(width, height) / 2.3 - 20;
                const innerRadius = chartType === 'donut' ? outerRadius * 0.58 : 0;
                const isSelected = activeFilter?.value === slice.label;
                const isHovered = hoveredItem?.rowIdx === i;

                // Pop-out offset for active or hovered slice
                const offset = isHovered || isSelected ? 10 : 0;
                const offsetX = Math.cos(slice.midAngle) * offset;
                const offsetY = Math.sin(slice.midAngle) * offset;

                // Arc coordinates
                const x1 = Math.cos(slice.startAngle) * outerRadius;
                const y1 = Math.sin(slice.startAngle) * outerRadius;
                const x2 = Math.cos(slice.endAngle) * outerRadius;
                const y2 = Math.sin(slice.endAngle) * outerRadius;

                const ix1 = Math.cos(slice.endAngle) * innerRadius;
                const iy1 = Math.sin(slice.endAngle) * innerRadius;
                const ix2 = Math.cos(slice.startAngle) * innerRadius;
                const iy2 = Math.sin(slice.startAngle) * innerRadius;

                const largeArc = slice.endAngle - slice.startAngle > Math.PI ? 1 : 0;

                const pathD = chartType === 'donut'
                  ? `M ${x1} ${y1} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${ix2} ${iy2} Z`
                  : `M ${x1} ${y1} A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x2} ${y2} L 0 0 Z`;

                const color = palette.colors[i % palette.colors.length];

                return (
                  <g
                    key={`slice-${i}`}
                    transform={`translate(${offsetX}, ${offsetY})`}
                    className="interactive-slice-group"
                    onClick={() => onSelectCategory && onSelectCategory(xCol, slice.label)}
                    style={{ cursor: 'pointer' }}
                  >
                    <path
                      d={pathD}
                      fill={color}
                      stroke="#0f172a"
                      strokeWidth="2"
                      onMouseEnter={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setHoveredItem({
                          rowIdx: i,
                          title: slice.label,
                          series: `${slice.percentage}% share`,
                          value: slice.value,
                          x: rect.left + rect.width / 2,
                          y: rect.top - 10
                        });
                      }}
                      onMouseLeave={() => setHoveredItem(null)}
                      style={{ transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                    />
                  </g>
                );
              })}

              {/* Central Donut Total Metric Badge */}
              {chartType === 'donut' && (
                <g className="donut-center-group">
                  <text
                    textAnchor="middle"
                    y="-4"
                    fill="var(--text-primary, #ffffff)"
                    fontSize="22"
                    fontWeight="700"
                    fontFamily="Inter, sans-serif"
                  >
                    {totalDonutValue}
                  </text>
                  <text
                    textAnchor="middle"
                    y="18"
                    fill="var(--text-muted, #94a3b8)"
                    fontSize="11"
                    fontWeight="500"
                  >
                    Total {activeYCols[0] || selectedYCols[0]}
                  </text>
                </g>
              )}
            </g>
          )}
        </svg>
      </div>

      {/* Floating Interactive Tooltip */}
      {hoveredItem && (
        <div
          className="chartzee-floating-tooltip"
          style={{
            position: 'fixed',
            left: `${hoveredItem.x}px`,
            top: `${hoveredItem.y}px`,
            transform: 'translate(-50%, -100%)',
            pointerEvents: 'none',
            zIndex: 1000
          }}
        >
          <div className="tooltip-header">{hoveredItem.title}</div>
          <div className="tooltip-body">
            <span className="tooltip-series">{hoveredItem.series}</span>
            <span className="tooltip-val">{hoveredItem.value?.toLocaleString()}</span>
          </div>
          <div className="tooltip-hint">Click item to cross-filter views</div>
        </div>
      )}
    </div>
  );
}
