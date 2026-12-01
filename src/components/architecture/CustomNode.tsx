'use client';

import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { FileCode, AlertTriangle, Flame } from 'lucide-react';
import { GraphNodeData } from '@/types/graph';

export const CustomNode = memo(({ data, selected }: { data: GraphNodeData; selected?: boolean }) => {
  const isCircular = data.isCircular;
  const isHotspot = data.isHotspot;

  return (
    <div
      className={`px-3.5 py-3 rounded-xl border transition-all text-xs min-w-[210px] select-none bg-white ${
        selected
          ? 'ring-2 ring-[#4F46E5] border-[#4F46E5] shadow-md'
          : isCircular
            ? 'border-[#FECACA] bg-[#FEF2F2]/60 shadow-2xs'
            : isHotspot
              ? 'border-[#FDE68A] bg-[#FFFBEB]/60 shadow-2xs'
              : 'border-[#E2E8F0] hover:border-[#CBD5E1] shadow-2xs'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2.5 !h-2.5 !bg-[#4F46E5] !border-2 !border-white"
      />

      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
        <span
          className="text-[10px] uppercase px-2 py-0.5 rounded-full font-semibold"
          style={{
            backgroundColor: `${data.color}15`,
            color: data.color,
            border: `1px solid ${data.color}35`,
          }}
        >
          {data.layer}
        </span>

        <div className="flex items-center gap-1">
          {isCircular && (
            <span
              className="flex items-center gap-1 text-[10px] text-[#DC2626] font-semibold bg-[#FEF2F2] px-1.5 py-0.5 rounded-full border border-[#FECACA]"
              title="Circular Dependency Loop"
            >
              <AlertTriangle className="w-2.5 h-2.5" />
              Cycle
            </span>
          )}
          {isHotspot && (
            <span
              className="flex items-center gap-1 text-[10px] text-[#D97706] font-semibold bg-[#FFFBEB] px-1.5 py-0.5 rounded-full border border-[#FDE68A]"
              title="Architectural Hotspot"
            >
              <Flame className="w-2.5 h-2.5" />
              Hotspot
            </span>
          )}
        </div>
      </div>

      <div className="pt-2.5 flex items-center gap-2 text-[#0F172A] font-semibold truncate">
        <FileCode className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
        <span className="truncate font-mono text-[12px]">{data.label}</span>
      </div>

      <div className="flex items-center justify-between text-[11px] text-[#475569] pt-2 tabular-nums">
        <span>{data.lines} LOC</span>
        <span>CC: {data.complexity}</span>
        {data.issuesCount > 0 && (
          <span className="text-[#DC2626] font-semibold">
            {data.issuesCount} issue{data.issuesCount > 1 ? 's' : ''}
          </span>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!w-2.5 !h-2.5 !bg-[#94A3B8] !border-2 !border-white"
      />
    </div>
  );
});

CustomNode.displayName = 'CustomNode';
