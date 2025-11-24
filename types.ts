export interface FunctionNode {
  id: string;
  name: string;
  address?: string;
  stack?: string;
  callees: string[]; // List of IDs called by this function
  callers: string[]; // List of IDs that call this function (computed for search)
}

export interface CallGraphData {
  functions: Map<string, FunctionNode>;
  roots: string[]; // IDs of the top-level entry points
}

export interface ParsedModule {
  id: string;
  name: string;
}
