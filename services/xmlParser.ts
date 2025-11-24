import { CallGraphData, FunctionNode } from '../types';

export const parseCallGraphXml = (xmlContent: string): CallGraphData => {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlContent, "text/xml");

  const functionMap = new Map<string, FunctionNode>();
  const explicitRoots = new Set<string>();

  // 1. Parse Functions
  // The user requested to only focus on <function> nodes.
  const functionNodes = xmlDoc.getElementsByTagName("function");
  
  for (let i = 0; i < functionNodes.length; i++) {
    const node = functionNodes[i];
    
    const id = node.getElementsByTagName("id")[0]?.textContent || "";
    // Skip if no ID found
    if (!id) continue;

    const name = node.getElementsByTagName("name")[0]?.textContent || "Unknown";
    const address = node.getElementsByTagName("address")[0]?.textContent || undefined;
    const stack = node.getElementsByTagName("stack")[0]?.textContent || undefined;
    
    // Check for explicit root tag (present in some IAR XMLs like "Program entry")
    if (node.getElementsByTagName("root").length > 0) {
      explicitRoots.add(id);
    }

    // Parse callees (outgoing calls)
    const calleeNodes = node.getElementsByTagName("callee");
    const callees: string[] = [];
    for (let j = 0; j < calleeNodes.length; j++) {
      const calleeId = calleeNodes[j].textContent;
      if (calleeId) callees.push(calleeId);
    }

    functionMap.set(id, {
      id,
      name,
      address,
      stack,
      callees,
      callers: [] // Initialize empty, populate later
    });
  }

  // 2. Populate Callers (Reverse Lookup)
  functionMap.forEach((node) => {
    node.callees.forEach((calleeId) => {
      const callee = functionMap.get(calleeId);
      if (callee) {
        callee.callers.push(node.id);
      }
    });
  });

  // 3. Determine Roots
  // A root is either explicitly marked or has no incoming callers.
  const rootIds = new Set<string>(explicitRoots);
  
  functionMap.forEach((node) => {
    // If it has no callers and hasn't been added yet
    if (node.callers.length === 0) {
      rootIds.add(node.id);
    }
  });

  return {
    functions: functionMap,
    roots: Array.from(rootIds)
  };
};

/**
 * Helper to find all parent IDs up to roots for a specific target ID
 * Used for auto-expanding the tree during search
 */
export const getPathToRoots = (targetId: string, allFunctions: Map<string, FunctionNode>): Set<string> => {
  const path = new Set<string>();
  const queue = [targetId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId || visited.has(currentId)) continue;
    
    visited.add(currentId);
    path.add(currentId);

    const node = allFunctions.get(currentId);
    if (node) {
      // Add all callers to queue to traverse upwards to roots
      node.callers.forEach(callerId => {
        if (!visited.has(callerId)) {
          queue.push(callerId);
        }
      });
    }
  }
  return path;
};