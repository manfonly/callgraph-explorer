import React, { useState, useCallback } from 'react';
import { Upload, Search, FileCode, Network, X } from 'lucide-react';
import { parseCallGraphXml, getPathToRoots } from './services/xmlParser';
import { CallGraphData } from './types';
import { TreeNode } from './components/TreeNode';

const App: React.FC = () => {
  const [data, setData] = useState<CallGraphData | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Handle file selection
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setFileName(file.name);
    setError(null);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsedData = parseCallGraphXml(content);
        
        setData(parsedData);
        // Initially collapse all nodes (only roots will be visible at top level)
        setExpandedIds(new Set());
        setHighlightedId(null);
        setSearchQuery('');
      } catch (err) {
        setError("Failed to parse the XML file. Please ensure it is a valid IAR .cgx file.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsText(file);
  };

  // Toggle node expansion
  const toggleNode = useCallback((id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Search logic
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !searchQuery.trim()) return;

    const query = searchQuery.toLowerCase();
    
    // Find matching function
    let foundId: string | null = null;
    
    // Iterate over map values to find match
    for (const node of data.functions.values()) {
      if (node.name.toLowerCase() === query) {
        foundId = node.id;
        break; // Exact match priority
      }
    }
    
    // If no exact match, try fuzzy
    if (!foundId) {
      for (const node of data.functions.values()) {
        if (node.name.toLowerCase().includes(query)) {
          foundId = node.id;
          break;
        }
      }
    }

    if (foundId) {
      setHighlightedId(foundId);
      
      // Calculate path from this node up to all roots to expand the tree
      const pathSet = getPathToRoots(foundId, data.functions);
      
      // Update expanded IDs to include the path
      setExpandedIds(prev => {
        const next = new Set(prev);
        pathSet.forEach(id => next.add(id));
        return next;
      });

      setError(null);
    } else {
      setHighlightedId(null);
      setError(`Function "${searchQuery}" not found.`);
    }
  };

  const resetData = () => {
    setData(null);
    setFileName(null);
    setExpandedIds(new Set());
    setSearchQuery('');
    setHighlightedId(null);
    setError(null);
  };

  return (
    <div className="flex h-screen w-full flex-col bg-slate-50 overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-slate-200 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <Network size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">CallGraph Explorer</h1>
            <p className="text-xs text-slate-500 font-medium">IAR EWARM Visualization Tool</p>
          </div>
        </div>
        
        {data && (
           <div className="flex items-center gap-4">
             <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200 flex items-center gap-2">
               <FileCode size={14} />
               {fileName}
             </span>
             <button 
               onClick={resetData}
               className="text-sm text-red-600 hover:text-red-700 font-medium hover:bg-red-50 px-3 py-1.5 rounded transition-colors"
             >
               Close File
             </button>
           </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative">
        {!data ? (
          // Upload State
          <div className="h-full flex flex-col items-center justify-center p-8">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-slate-200 p-8 text-center">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-6">
                <Upload size={32} />
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Upload Call Graph</h2>
              <p className="text-slate-500 mb-8">
                Select a <code className="bg-slate-100 px-1 py-0.5 rounded text-slate-700">.cgx</code> XML file exported from IAR EWARM to visualize the function call hierarchy.
              </p>
              
              <label className="relative inline-flex items-center justify-center px-6 py-3 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition-all cursor-pointer shadow-md shadow-indigo-200 hover:shadow-indigo-300 transform active:scale-95">
                <input 
                  type="file" 
                  accept=".xml,.cgx" 
                  onChange={handleFileUpload} 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <span>Browse Files</span>
              </label>
              
              {loading && <p className="mt-4 text-indigo-600 animate-pulse">Parsing XML...</p>}
              {error && <p className="mt-4 text-red-500 text-sm bg-red-50 p-2 rounded">{error}</p>}
            </div>
          </div>
        ) : (
          // Visualization State
          <div className="flex h-full">
            {/* Sidebar / Controls */}
            <aside className="w-80 bg-white border-r border-slate-200 flex flex-col z-10 shadow-lg">
              <div className="p-4 border-b border-slate-100">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Search Functions</h3>
                <form onSubmit={handleSearch} className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Uart0_Printf"
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  />
                  <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                  {searchQuery && (
                    <button 
                      type="button"
                      onClick={() => { setSearchQuery(''); setHighlightedId(null); setError(null); }}
                      className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 p-0.5"
                    >
                      <X size={14} />
                    </button>
                  )}
                </form>
                {error && (
                  <div className="mt-2 text-xs text-red-500 flex items-center gap-1">
                    <span className="block w-1.5 h-1.5 rounded-full bg-red-500"></span>
                    {error}
                  </div>
                )}
              </div>

              <div className="p-4 flex-1 overflow-y-auto">
                 <div className="space-y-4">
                   <div className="bg-slate-50 p-3 rounded border border-slate-100">
                     <h4 className="text-xs font-semibold text-slate-700 mb-2">Statistics</h4>
                     <div className="space-y-1 text-xs text-slate-600">
                       <div className="flex justify-between">
                         <span>Total Functions:</span>
                         <span className="font-mono">{data.functions.size}</span>
                       </div>
                       <div className="flex justify-between">
                         <span>Entry Points (Roots):</span>
                         <span className="font-mono">{data.roots.length}</span>
                       </div>
                     </div>
                   </div>
                   
                   <div className="bg-blue-50 p-3 rounded border border-blue-100 text-xs text-blue-800">
                      <p><strong>Tip:</strong> Search for a function name to automatically expand the call tree to reach it.</p>
                   </div>
                 </div>
              </div>
            </aside>

            {/* Tree View Area */}
            <div className="flex-1 overflow-auto bg-slate-50 p-6 relative">
              <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 min-h-full">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10 rounded-t-xl">
                  <h3 className="font-semibold text-slate-700">Call Hierarchy</h3>
                  <div className="text-xs text-slate-400 flex gap-4">
                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-slate-100 border border-slate-300"></div> Normal</span>
                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-orange-100 border border-orange-300"></div> Stack &gt; 100</span>
                    <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-100 border border-red-300"></div> Stack &gt; 500</span>
                  </div>
                </div>
                
                <div className="p-2">
                  {data.roots.map(rootId => (
                    <div key={rootId} className="mb-2 last:mb-0">
                      <TreeNode 
                        nodeId={rootId} 
                        functions={data.functions} 
                        expandedIds={expandedIds}
                        highlightedId={highlightedId}
                        onToggle={toggleNode}
                      />
                    </div>
                  ))}
                  
                  {data.roots.length === 0 && (
                     <div className="p-8 text-center text-slate-400">
                        No explicit root nodes found (all functions seem to be called by others, or circular dependency).
                     </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;