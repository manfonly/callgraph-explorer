import React, { memo } from 'react';
import { FunctionNode } from '../types';
import { ChevronRight, ChevronDown, Circle, CornerDownRight, AlertCircle } from 'lucide-react';

interface TreeNodeProps {
  nodeId: string;
  functions: Map<string, FunctionNode>;
  expandedIds: Set<string>;
  highlightedId: string | null;
  onToggle: (id: string) => void;
  depth?: number;
  path?: string[]; // To detect recursion cycles
}

export const TreeNode: React.FC<TreeNodeProps> = memo(({ 
  nodeId, 
  functions, 
  expandedIds, 
  highlightedId, 
  onToggle, 
  depth = 0,
  path = []
}) => {
  const node = functions.get(nodeId);

  if (!node) {
    return <div className="text-red-500 text-xs py-1 px-2">Error: Node {nodeId} not found</div>;
  }

  const isExpanded = expandedIds.has(nodeId);
  const hasChildren = node.callees.length > 0;
  const isHighlighted = highlightedId === nodeId;
  
  // Check for recursion: is this node ID already in the current render path?
  const isRecursive = path.includes(nodeId);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasChildren && !isRecursive) {
      onToggle(nodeId);
    }
  };

  const stackSize = node.stack ? parseInt(node.stack, 10) : 0;
  
  // Determine stack badge color
  let stackBadgeColor = "bg-slate-100 text-slate-500";
  if (stackSize > 100) stackBadgeColor = "bg-orange-100 text-orange-700";
  if (stackSize > 500) stackBadgeColor = "bg-red-100 text-red-700";

  return (
    <div className="select-none">
      <div 
        className={`
          flex items-center py-1 px-2 hover:bg-slate-100 rounded cursor-pointer transition-colors duration-150 group
          ${isHighlighted ? 'bg-blue-100 ring-1 ring-blue-300' : ''}
        `}
        style={{ paddingLeft: `${depth * 20 + 8}px` }}
        onClick={handleToggle}
      >
        <span className="mr-1 text-slate-400 shrink-0 w-4 h-4 flex items-center justify-center">
          {isRecursive ? (
            <AlertCircle size={14} className="text-amber-500" title="Recursive call detected" />
          ) : hasChildren ? (
            isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />
          ) : (
            <Circle size={8} className="opacity-50" />
          )}
        </span>

        <span className={`font-mono text-sm mr-2 ${isHighlighted ? 'font-bold text-blue-800' : 'text-slate-700'}`}>
          {node.name}
        </span>

        {node.stack && node.stack !== "0" && (
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${stackBadgeColor} ml-auto`}>
            stack: {node.stack}
          </span>
        )}
      </div>

      {isExpanded && !isRecursive && hasChildren && (
        <div className="border-l border-slate-200 ml-[15px]">
          {node.callees.map((calleeId, idx) => (
            <TreeNode 
              key={`${nodeId}-${calleeId}-${idx}`} 
              nodeId={calleeId}
              functions={functions}
              expandedIds={expandedIds}
              highlightedId={highlightedId}
              onToggle={onToggle}
              depth={depth + 1}
              path={[...path, nodeId]}
            />
          ))}
        </div>
      )}
      
      {isExpanded && isRecursive && (
         <div 
           className="text-xs text-amber-600 italic py-1 flex items-center gap-1"
           style={{ paddingLeft: `${(depth + 1) * 20 + 8}px` }}
         >
           <CornerDownRight size={12} /> Recursive call to {node.name}
         </div>
      )}
    </div>
  );
});

TreeNode.displayName = 'TreeNode';
