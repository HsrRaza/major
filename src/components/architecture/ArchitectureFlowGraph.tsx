'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  Node,
  Edge,
  ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import {
  AlertTriangle,
  Sparkles,
  X,
  FileCode,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
} from 'lucide-react';
import { CustomNode } from './CustomNode';
import { useRepoStore } from '@/stores/repoStore';
import { useRefactorStore } from '@/stores/refactorStore';
import { Button } from '@/components/ui/Button';
import { PageHeader, SearchInput, FilterDropdown } from '@/components/ui/Primitives';
import { GraphNodeData } from '@/types/graph';

const nodeTypes = {
  fileNode: CustomNode,
};

export function ArchitectureFlowGraph() {
  const router = useRouter();
  const { analysisResult, getActiveRepo, activeRepoId } = useRepoStore();
  const { generateProposal } = useRefactorStore();

  const [rfInstance, setRfInstance] = useState<ReactFlowInstance<any, Edge> | null>(null);
  const [selectedNodeData, setSelectedNodeData] = useState<GraphNodeData | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [layerFilter, setLayerFilter] = useState('All');
  const [showCircularOnly, setShowCircularOnly] = useState(false);

  const activeRepo = getActiveRepo();
  const fileMetrics = analysisResult?.fileMetrics || {};
  const adjacencyList = analysisResult?.adjacencyList || {};
  const circularDeps = analysisResult?.circularDependencies || [];
  const couplingMap = analysisResult?.couplingMap || {};
  const issues = analysisResult?.issues || [];

  const { flowNodes, flowEdges } = useMemo(() => {
    const files = Object.keys(activeRepo?.files || {});
    if (files.length === 0) return { flowNodes: [], flowEdges: [] };

    const layerColumns: Record<string, number> = {
      Controller: 0,
      Component: 0,
      Service: 1,
      Repository: 2,
      Utility: 3,
      Config: 3,
      Test: 3,
      General: 1,
    };

    const layerColors: Record<string, string> = {
      Controller: '#4F46E5',
      Component: '#0284C7',
      Service: '#7C3AED',
      Repository: '#16A34A',
      Utility: '#D97706',
      Config: '#64748B',
      Test: '#16A34A',
      General: '#475569',
    };

    const columnBuckets: string[][] = [[], [], [], []];
    files.forEach((file) => {
      const metrics = fileMetrics[file] || { layer: 'General', complexity: 1, lineCount: 0 };
      const colIdx = layerColumns[metrics.layer] ?? 1;
      columnBuckets[colIdx].push(file);
    });

    const nodes: Node<GraphNodeData>[] = [];
    const colXSpacing = 320;
    const startX = 60;

    columnBuckets.forEach((bucket, colIdx) => {
      const colX = startX + colIdx * colXSpacing;
      const totalInCol = bucket.length;
      const startY = 80;
      const ySpacing = Math.max(115, Math.min(155, 600 / Math.max(1, totalInCol)));

      bucket.forEach((file, rowIdx) => {
        const metrics = fileMetrics[file] || { layer: 'General', complexity: 1, lineCount: 0 };
        const coupling = couplingMap[file] || { afferent: 0, efferent: 0, instability: 0, isHotspot: false };
        const fileIssues = issues.filter((i) => i.filePath === file);

        const isCircular = circularDeps.some(
          (c) => c.nodes?.includes(file) || c.source === file || c.target === file
        );

        const nodeData: GraphNodeData = {
          id: file,
          label: file.split('/').pop() || file,
          path: file,
          layer: metrics.layer,
          color: layerColors[metrics.layer] || '#475569',
          complexity: metrics.complexity,
          lines: metrics.lineCount,
          isCircular,
          isHotspot: coupling.isHotspot,
          afferent: coupling.afferent,
          efferent: coupling.efferent,
          instability: coupling.instability,
          issuesCount: fileIssues.length,
          deps: adjacencyList[file] || [],
        };

        nodes.push({
          id: file,
          type: 'fileNode',
          position: { x: colX, y: startY + rowIdx * ySpacing },
          data: nodeData,
        });
      });
    });

    const edges: Edge[] = [];
    Object.entries(adjacencyList).forEach(([sourceFile, targets]) => {
      targets.forEach((targetFile) => {
        const isCycleEdge = circularDeps.some(
          (c) =>
            (c.source === sourceFile && c.target === targetFile) ||
            (c.source === targetFile && c.target === sourceFile)
        );

        edges.push({
          id: `edge-${sourceFile}-${targetFile}`,
          source: sourceFile,
          target: targetFile,
          animated: isCycleEdge,
          style: {
            stroke: isCycleEdge ? '#DC2626' : '#CBD5E1',
            strokeWidth: isCycleEdge ? 2.5 : 1.5,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isCycleEdge ? '#DC2626' : '#94A3B8',
          },
          data: { isCircular: isCycleEdge },
        });
      });
    });

    return { flowNodes: nodes, flowEdges: edges };
  }, [activeRepo, fileMetrics, adjacencyList, circularDeps, couplingMap, issues]);

  const filteredNodes = useMemo(() => {
    return flowNodes.filter((node) => {
      const data = node.data;
      const matchesSearch =
        searchTerm === '' ||
        data.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
        data.path.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesLayer = layerFilter === 'All' || data.layer === layerFilter;
      const matchesCircular = !showCircularOnly || data.isCircular;
      return matchesSearch && matchesLayer && matchesCircular;
    });
  }, [flowNodes, searchTerm, layerFilter, showCircularOnly]);

  const [nodes, setNodes, onNodesChange] = useNodesState<any>(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  React.useEffect(() => {
    setNodes(filteredNodes as any);
    setEdges(flowEdges);
  }, [filteredNodes, flowEdges, setNodes, setEdges]);

  const onNodeClick = useCallback((_: any, node: any) => {
    setSelectedNodeData(node.data as GraphNodeData);
  }, []);

  const handleResetLayout = () => {
    setNodes(filteredNodes as any);
    setTimeout(() => rfInstance?.fitView({ padding: 0.2, duration: 250 }), 40);
  };

  const handleRefactorFile = (filePath: string) => {
    const originalCode = activeRepo?.files[filePath] || '';
    const fileIssue = issues.find((i) => i.filePath === filePath);
    generateProposal({
      filePath,
      originalCode,
      issue: fileIssue || null,
      customPrompt: 'Decouple tightly bound dependencies and reduce cyclomatic branching.',
    });
    router.push(`/refactor/${activeRepoId}`);
  };

  // Compute dependents (reverse edges) for selected node
  const selectedDependents = useMemo(() => {
    if (!selectedNodeData) return [];
    return flowEdges
      .filter((e) => e.target === selectedNodeData.path)
      .map((e) => e.source);
  }, [selectedNodeData, flowEdges]);

  const layers = ['All', 'Controller', 'Component', 'Service', 'Repository', 'Utility', 'Config', 'Test'];

  return (
    <div className="space-y-5 animate-fadeIn">
      <PageHeader
        title="Architecture"
        description="Interactive module dependency graph with layer classification, cycle detection, and coupling metrics."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowCircularOnly((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
                showCircularOnly
                  ? 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA] font-semibold'
                  : 'bg-white text-[#475569] hover:text-[#0F172A] border-[#E2E8F0]'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Cycles Only ({circularDeps.length})</span>
            </button>

            <FilterDropdown
              value={layerFilter}
              onChange={(e) => setLayerFilter(e.target.value)}
              aria-label="Filter by architectural layer"
            >
              {layers.map((l) => (
                <option key={l} value={l}>
                  Layer: {l}
                </option>
              ))}
            </FilterDropdown>

            <SearchInput
              wrapperClassName="w-48"
              placeholder="Search nodes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        }
      />

      {/* Graph Workspace + Right Details Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div
          className={`${
            selectedNodeData ? 'lg:col-span-8' : 'lg:col-span-12'
          } relative h-[640px] rounded-xl border border-[#E2E8F0] overflow-hidden bg-[#F8FAFC] shadow-2xs`}
        >
          {/* Floating Graph Toolbar */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-xs border border-[#E2E8F0] rounded-lg p-1 shadow-xs">
            <button
              onClick={() => rfInstance?.zoomIn({ duration: 200 })}
              className="p-1.5 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => rfInstance?.zoomOut({ duration: 200 })}
              className="p-1.5 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => rfInstance?.fitView({ padding: 0.2, duration: 250 })}
              className="p-1.5 rounded-md text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
              title="Fit view"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <div className="w-px h-4 bg-[#E2E8F0] mx-0.5" />
            <button
              onClick={handleResetLayout}
              className="px-2 py-1 rounded-md text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors flex items-center gap-1 cursor-pointer"
              title="Reset layout"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            onInit={setRfInstance}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.2}
            maxZoom={2}
          >
            <Background color="#CBD5E1" gap={22} size={1.2} />
            <Controls className="!bg-white !border-[#E2E8F0] !fill-[#475569] !shadow-xs !rounded-lg" />
            <MiniMap
              nodeColor={(node: any) => (node.data?.isCircular ? '#DC2626' : '#CBD5E1')}
              className="!bg-white !border-[#E2E8F0] !rounded-lg !shadow-xs"
            />
          </ReactFlow>
        </div>

        {/* Right-Side Node Details Panel */}
        {selectedNodeData && (
          <div className="lg:col-span-4 bg-white border border-[#E2E8F0] rounded-xl p-5 shadow-2xs flex flex-col justify-between gap-4 h-[640px] overflow-y-auto animate-fadeIn">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                    <FileCode className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-[#0F172A] truncate">
                      {selectedNodeData.label}
                    </h3>
                    <span className="text-xs text-[#4F46E5] font-medium">
                      {selectedNodeData.layer} Layer
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedNodeData(null)}
                  className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#0F172A] hover:bg-[#F1F5F9] cursor-pointer"
                  title="Close details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <span className="text-[11px] font-medium text-[#475569] block">File Path</span>
                <span className="text-xs font-mono text-[#0F172A] break-all">
                  {selectedNodeData.path}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">LOC</span>
                  <span className="text-sm font-semibold text-[#0F172A] tabular-nums">
                    {selectedNodeData.lines}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">Complexity</span>
                  <span className="text-sm font-semibold text-[#0F172A] tabular-nums">
                    {selectedNodeData.complexity}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span className="text-[11px] text-[#475569] block">Instability</span>
                  <span className="text-sm font-semibold text-[#4F46E5] tabular-nums">
                    {selectedNodeData.instability}
                  </span>
                </div>
              </div>

              {selectedNodeData.isCircular && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] space-y-1 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Circular Dependency Detected</span>
                  </div>
                  <p className="text-[#475569]">
                    This module participates in a cyclic import chain.
                  </p>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#0F172A]">
                  Dependencies ({selectedNodeData.deps.length})
                </h4>
                {selectedNodeData.deps.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">No outbound module dependencies.</p>
                ) : (
                  <ul className="space-y-1 max-h-28 overflow-y-auto">
                    {selectedNodeData.deps.map((dep, idx) => (
                      <li
                        key={idx}
                        className="px-2.5 py-1.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-mono text-[#475569] truncate"
                      >
                        {dep}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#0F172A]">
                  Dependents ({selectedDependents.length})
                </h4>
                {selectedDependents.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">No modules depend on this file.</p>
                ) : (
                  <ul className="space-y-1 max-h-28 overflow-y-auto">
                    {selectedDependents.map((dep, idx) => (
                      <li
                        key={idx}
                        className="px-2.5 py-1.5 rounded-md bg-[#F8FAFC] border border-[#E2E8F0] text-xs font-mono text-[#475569] truncate"
                      >
                        {dep}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() => handleRefactorFile(selectedNodeData.path)}
              className="w-full"
            >
              <Sparkles className="w-4 h-4" />
              <span>Refactor in Studio</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
