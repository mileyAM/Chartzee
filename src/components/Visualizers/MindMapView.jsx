// src/components/Visualizers/MindMapView.jsx
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Plus, Trash2, Edit3, ZoomIn, ZoomOut, RotateCcw, Layout } from 'lucide-react';
import { layoutMindMap } from '../../utils/dataParser';

export default function MindMapView({
  mindMapData,
  onChange,
  onRecordHistory,
  svgRef,
  selectedNodeId: controlledSelectedNodeId,
  onSelectNode,
  customWidth = 1100,
  customHeight = 700
}) {
  const baseNodes = useMemo(() => mindMapData?.nodes || [], [mindMapData?.nodes]);
  const edges = useMemo(() => mindMapData?.edges || [], [mindMapData?.edges]);

  // Local overlay only during active drag so props stay source of truth without set-state-in-effect
  const [dragNodes, setDragNodes] = useState(null);
  const dragNodesRef = useRef(null);
  const nodes = dragNodes ?? baseNodes;

  const [internalSelectedNodeId, setInternalSelectedNodeId] = useState(null);
  const selectedNodeId = controlledSelectedNodeId !== undefined ? controlledSelectedNodeId : internalSelectedNodeId;
  const setSelectedNodeId = useCallback((id) => {
    if (onSelectNode) {
      onSelectNode(id);
    } else {
      setInternalSelectedNodeId(id);
    }
  }, [onSelectNode]);

  const [editingNodeId, setEditingNodeId] = useState(null);
  const [editLabel, setEditLabel] = useState('');

  // Pan and zoom state (in SVG viewBox units)
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  // Node dragging state
  const [draggingNodeId, setDraggingNodeId] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  // SVG-to-container coordinate mapping for uniform preserveAspectRatio="xMidYMid meet"
  const [svgMetrics, setSvgMetrics] = useState({
    scale: 1,
    originX: 0,
    originY: 0
  });

  const containerRef = useRef(null);

  const measureSvg = useCallback(() => {
    const containerEl = containerRef.current;
    const svgEl = containerEl?.querySelector('svg.mindmap-svg');
    if (!svgEl || !containerEl) return;

    const svgRect = svgEl.getBoundingClientRect();
    const containerRect = containerEl.getBoundingClientRect();
    if (svgRect.width === 0 || svgRect.height === 0) return;

    const scaleX = svgRect.width / customWidth;
    const scaleY = svgRect.height / customHeight;
    const scale = Math.min(scaleX, scaleY);
    const padX = (svgRect.width - customWidth * scale) / 2;
    const padY = (svgRect.height - customHeight * scale) / 2;

    setSvgMetrics({
      scale,
      originX: (svgRect.left - containerRect.left) + padX,
      originY: (svgRect.top - containerRect.top) + padY
    });
  }, [customWidth, customHeight]);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(measureSvg);
    window.addEventListener('resize', measureSvg);

    let observer;
    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      observer = new ResizeObserver(measureSvg);
      observer.observe(containerRef.current);
      const svgEl = containerRef.current.querySelector('svg.mindmap-svg');
      if (svgEl) {
        observer.observe(svgEl);
      }
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', measureSvg);
      if (observer) observer.disconnect();
    };
  }, [measureSvg]);

  // Convert client mouse coordinates to SVG graph coordinates
  const clientToGraphCoords = useCallback((clientX, clientY) => {
    const containerEl = containerRef.current;
    const svgEl = containerEl?.querySelector('svg.mindmap-svg');
    if (!containerEl || !svgEl) return { x: 0, y: 0 };

    const svgRect = svgEl.getBoundingClientRect();
    const scaleX = svgRect.width / customWidth;
    const scaleY = svgRect.height / customHeight;
    const scale = Math.min(scaleX, scaleY) || 1;
    const padX = (svgRect.width - customWidth * scale) / 2;
    const padY = (svgRect.height - customHeight * scale) / 2;

    const vbX = (clientX - svgRect.left - padX) / scale;
    const vbY = (clientY - svgRect.top - padY) / scale;

    return {
      x: (vbX - pan.x) / zoom,
      y: (vbY - pan.y) / zoom
    };
  }, [customWidth, customHeight, pan.x, pan.y, zoom]);

  // Propagate changes up
  const notifyChange = useCallback((newNodes, newEdges) => {
    if (onChange) {
      onChange({ nodes: newNodes, edges: newEdges });
    }
    if (onRecordHistory) {
      onRecordHistory();
    }
  }, [onChange, onRecordHistory]);

  // Canvas Pan Handlers
  const handleMouseDownCanvas = (e) => {
    if (e.target.tagName === 'svg' || e.target.classList.contains('canvas-bg')) {
      setIsPanning(true);
      const scale = svgMetrics.scale || 1;
      setPanStart({ x: e.clientX / scale - pan.x, y: e.clientY / scale - pan.y });
      setSelectedNodeId(null);
      setEditingNodeId(null);
    }
  };

  const handleMouseMove = (e) => {
    if (isPanning) {
      const scale = svgMetrics.scale || 1;
      setPan({ x: e.clientX / scale - panStart.x, y: e.clientY / scale - panStart.y });
    } else if (draggingNodeId) {
      const { x: mouseX, y: mouseY } = clientToGraphCoords(e.clientX, e.clientY);
      const sourceNodes = dragNodesRef.current || baseNodes;
      const updated = sourceNodes.map(n => {
        if (n.id === draggingNodeId) {
          return {
            ...n,
            x: mouseX - dragOffset.x,
            y: mouseY - dragOffset.y
          };
        }
        return n;
      });
      dragNodesRef.current = updated;
      setDragNodes(updated);
    }
  };

  const handleMouseUp = () => {
    if (isPanning) {
      setIsPanning(false);
    }
    if (draggingNodeId) {
      const latestNodes = dragNodesRef.current;
      setDraggingNodeId(null);
      setDragNodes(null);
      dragNodesRef.current = null;
      if (latestNodes) {
        notifyChange(latestNodes, edges);
      }
    }
  };

  const handleWheel = (e) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.08 : 0.92;
    setZoom(prev => Math.min(2.5, Math.max(0.4, prev * zoomFactor)));
  };

  // Node Drag Start
  const handleNodeMouseDown = (e, node) => {
    e.stopPropagation();
    setSelectedNodeId(node.id);
    setDraggingNodeId(node.id);
    dragNodesRef.current = baseNodes;

    const { x: mouseX, y: mouseY } = clientToGraphCoords(e.clientX, e.clientY);
    setDragOffset({
      x: mouseX - node.x,
      y: mouseY - node.y
    });
  };

  // Add Child Node
  const handleAddChild = (parentId) => {
    const parent = nodes.find(n => n.id === parentId);
    if (!parent) return;

    const newId = `node_${Date.now()}`;
    const newNode = {
      id: newId,
      label: 'New Idea',
      parentId: parent.id,
      level: (parent.level || 0) + 1,
      x: parent.x + 160 + (Math.random() * 40 - 20),
      y: parent.y + (Math.random() * 80 - 40),
      color: '#00d2ff',
      notes: ''
    };

    const newEdge = {
      id: `edge_${parent.id}_${newId}`,
      source: parent.id,
      target: newId
    };

    const newNodes = [...nodes, newNode];
    const newEdges = [...edges, newEdge];
    notifyChange(newNodes, newEdges);
    setSelectedNodeId(newId);
    setEditingNodeId(newId);
    setEditLabel('New Idea');
  };

  // Add Sibling Node
  const handleAddSibling = (nodeId) => {
    const current = nodes.find(n => n.id === nodeId);
    if (!current || !current.parentId) {
      handleAddChild(nodeId);
      return;
    }

    const newId = `node_${Date.now()}`;
    const newNode = {
      id: newId,
      label: 'New Branch',
      parentId: current.parentId,
      level: current.level,
      x: current.x,
      y: current.y + 70,
      color: current.color || '#863bff',
      notes: ''
    };

    const newEdge = {
      id: `edge_${current.parentId}_${newId}`,
      source: current.parentId,
      target: newId
    };

    const newNodes = [...nodes, newNode];
    const newEdges = [...edges, newEdge];
    notifyChange(newNodes, newEdges);
    setSelectedNodeId(newId);
    setEditingNodeId(newId);
    setEditLabel('New Branch');
  };

  // Delete Node
  const handleDeleteNode = (nodeId) => {
    if (nodes.length <= 1) return; // Keep at least root
    const nodeToDelete = nodes.find(n => n.id === nodeId);
    if (!nodeToDelete) return;

    // Reparent children to node's parent if exists
    const newNodes = nodes
      .filter(n => n.id !== nodeId)
      .map(n => {
        if (n.parentId === nodeId) {
          return { ...n, parentId: nodeToDelete.parentId };
        }
        return n;
      });

    // Remove connected edges and reroute
    const newEdges = edges
      .filter(e => e.source !== nodeId && e.target !== nodeId);

    if (nodeToDelete.parentId) {
      nodes
        .filter(n => n.parentId === nodeId)
        .forEach(child => {
          newEdges.push({
            id: `edge_${nodeToDelete.parentId}_${child.id}`,
            source: nodeToDelete.parentId,
            target: child.id
          });
        });
    }

    notifyChange(newNodes, newEdges);
    setSelectedNodeId(null);
  };

  // Inline rename submit
  const handleSaveRename = (nodeId) => {
    if (!editLabel.trim()) return;
    const newNodes = nodes.map(n => {
      if (n.id === nodeId) {
        return { ...n, label: editLabel.trim() };
      }
      return n;
    });
    notifyChange(newNodes, edges);
    setEditingNodeId(null);
  };

  // Auto-layout trigger
  const handleAutoLayout = () => {
    const cloned = JSON.parse(JSON.stringify(nodes));
    layoutMindMap(cloned);
    notifyChange(cloned, edges);
    setPan({ x: 0, y: 0 });
    setZoom(1);
  };

  const selectedNode = useMemo(
    () => nodes.find(n => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  );

  // Compute node map via useMemo (no ref mutation during render)
  const nodeMap = useMemo(() => {
    const map = {};
    nodes.forEach(n => {
      map[n.id] = n;
    });
    return map;
  }, [nodes]);

  // Compute selected node flyout coordinates in container pixel space
  const flyoutPosition = useMemo(() => {
    if (!selectedNode) return null;
    const isRoot = !selectedNode.parentId;
    const nodeTopOffset = isRoot ? 34 : 30;
    const vbX = selectedNode.x * zoom + pan.x;
    const vbY = (selectedNode.y - nodeTopOffset) * zoom + pan.y;
    return {
      left: svgMetrics.originX + vbX * svgMetrics.scale,
      top: svgMetrics.originY + vbY * svgMetrics.scale
    };
  }, [selectedNode, zoom, pan.x, pan.y, svgMetrics]);

  return (
    <div
      className="mindmap-container"
      ref={containerRef}
      onMouseDown={handleMouseDownCanvas}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
      style={{ cursor: isPanning ? 'grabbing' : 'default' }}
    >
      {/* Top Floating Control Bar */}
      <div className="mindmap-toolbar">
        <button
          type="button"
          className="tool-btn"
          onClick={() => setZoom(z => Math.min(2.5, z * 1.2))}
          title="Zoom In"
        >
          <ZoomIn size={16} />
        </button>
        <span className="tool-zoom-text">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          className="tool-btn"
          onClick={() => setZoom(z => Math.max(0.4, z * 0.8))}
          title="Zoom Out"
        >
          <ZoomOut size={16} />
        </button>
        <button
          type="button"
          className="tool-btn"
          onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
          title="Reset View"
        >
          <RotateCcw size={16} />
        </button>
        <button
          type="button"
          className="tool-btn tool-btn-primary"
          onClick={handleAutoLayout}
          title="Auto-Align Nodes"
        >
          <Layout size={16} />
          <span>Auto-Layout</span>
        </button>
      </div>

      {/* Main SVG Graph Canvas */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${customWidth} ${customHeight}`}
        preserveAspectRatio="xMidYMid meet"
        className="mindmap-svg"
      >
        <defs>
          <filter id="node-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#000000" floodOpacity="0.4" />
          </filter>
        </defs>

        {/* Scaled & Panned Group */}
        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Background Grid Dots */}
          <pattern id="mindmap-dots" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
            <circle cx="15" cy="15" r="1.5" fill="var(--border-subtle, rgba(255, 255, 255, 0.08))" />
          </pattern>
          <rect
            className="canvas-bg"
            x={-2000}
            y={-2000}
            width={5000}
            height={5000}
            fill="url(#mindmap-dots)"
          />

          {/* Connected Curved Bezier Edges */}
          {edges.map(edge => {
            const sourceNode = nodeMap[edge.source];
            const targetNode = nodeMap[edge.target];
            if (!sourceNode || !targetNode) return null;

            const dx = targetNode.x - sourceNode.x;
            const cp1X = sourceNode.x + dx * 0.45;
            const cp1Y = sourceNode.y;
            const cp2X = sourceNode.x + dx * 0.55;
            const cp2Y = targetNode.y;

            const edgePath = `M ${sourceNode.x} ${sourceNode.y} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${targetNode.x} ${targetNode.y}`;
            const isHighlighted = selectedNodeId === sourceNode.id || selectedNodeId === targetNode.id;

            return (
              <path
                key={edge.id}
                d={edgePath}
                fill="none"
                stroke={isHighlighted ? '#00d2ff' : 'var(--mindmap-edge, rgba(134, 59, 255, 0.45))'}
                strokeWidth={isHighlighted ? 3 : 2}
                strokeLinecap="round"
                style={{ transition: 'stroke 0.2s ease, stroke-width 0.2s ease' }}
              />
            );
          })}

          {/* Interactive Mind Map Nodes */}
          {nodes.map(node => {
            const isSelected = selectedNodeId === node.id;
            const isRoot = !node.parentId;
            const hasNotes = Boolean(node.notes && String(node.notes).trim().length > 0);
            const nodeWidth = Math.max(120, Math.min(220, node.label.length * 9 + 36));
            const nodeHeight = isRoot ? 48 : 40;
            const halfW = nodeWidth / 2;
            const halfH = nodeHeight / 2;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x - halfW}, ${node.y - halfH})`}
                className={`mindmap-node-group ${isSelected ? 'is-selected' : ''}`}
                onMouseDown={(e) => handleNodeMouseDown(e, node)}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setSelectedNodeId(node.id);
                  setEditingNodeId(node.id);
                  setEditLabel(node.label);
                }}
                style={{ cursor: draggingNodeId === node.id ? 'grabbing' : 'grab' }}
              >
                {/* Node Pill Background */}
                <rect
                  width={nodeWidth}
                  height={nodeHeight}
                  rx={nodeHeight / 2}
                  fill={isRoot ? '#863bff' : 'var(--bg-card, #1e293b)'}
                  stroke={isSelected ? '#00d2ff' : (node.color || 'var(--border-subtle, rgba(255,255,255,0.15))')}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  filter="url(#node-shadow)"
                  className="mindmap-node-rect"
                />

                {/* Subtle indicator dot when node has notes */}
                {hasNotes && (
                  <circle
                    cx={nodeWidth - 14}
                    cy={10}
                    r={4}
                    fill="var(--brand-cyan, #00D9EE)"
                    stroke={isRoot ? '#863bff' : 'var(--bg-card, #1e293b)'}
                    strokeWidth={1.5}
                  >
                    <title>Has notes</title>
                  </circle>
                )}

                {/* Node Label Text */}
                {editingNodeId !== node.id ? (
                  <text
                    x={halfW}
                    y={halfH + 5}
                    textAnchor="middle"
                    fill={isRoot ? '#ffffff' : 'var(--text-primary, #ffffff)'}
                    fontSize={isRoot ? 14 : 12}
                    fontWeight={isRoot ? '600' : '500'}
                    fontFamily="Inter, sans-serif"
                    pointerEvents="none"
                  >
                    {node.label.length > 24 ? `${node.label.substring(0, 22)}…` : node.label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Floating Action Menu for Selected Node */}
      {selectedNode && flyoutPosition && (
        <div
          className="selected-node-flyout"
          style={{
            position: 'absolute',
            left: `${flyoutPosition.left}px`,
            top: `${flyoutPosition.top}px`,
            transform: 'translate(-50%, -100%)',
            zIndex: 100
          }}
        >
          {editingNodeId === selectedNode.id ? (
            <div className="inline-rename-box">
              <input
                type="text"
                value={editLabel}
                autoFocus
                onChange={(e) => setEditLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveRename(selectedNode.id);
                  if (e.key === 'Escape') setEditingNodeId(null);
                }}
                className="rename-input"
              />
              <button
                type="button"
                className="btn-save-rename"
                onClick={() => handleSaveRename(selectedNode.id)}
              >
                Save
              </button>
            </div>
          ) : (
            <div className="flyout-actions">
              <span className="flyout-label">{selectedNode.label}</span>
              <button
                type="button"
                className="flyout-btn"
                onClick={() => handleAddChild(selectedNode.id)}
                title="Add Sub-Idea (+ Child)"
              >
                <Plus size={14} />
                <span>Child</span>
              </button>
              <button
                type="button"
                className="flyout-btn"
                onClick={() => handleAddSibling(selectedNode.id)}
                title="Add Sibling Idea"
              >
                <Plus size={14} />
                <span>Sibling</span>
              </button>
              <button
                type="button"
                className="flyout-btn"
                onClick={() => {
                  setEditingNodeId(selectedNode.id);
                  setEditLabel(selectedNode.label);
                }}
                title="Rename Idea"
              >
                <Edit3 size={14} />
                <span>Rename</span>
              </button>
              {nodes.length > 1 && (
                <button
                  type="button"
                  className="flyout-btn flyout-btn-danger"
                  onClick={() => handleDeleteNode(selectedNode.id)}
                  title="Delete Idea"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
