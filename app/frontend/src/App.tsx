import React, { useState, useCallback, useEffect, useRef } from 'react';
import { SheetData, Column, Row, Job, CellValue, RowSource, ColumnType } from './types';
import { Spreadsheet } from './components/Spreadsheet';
import { RightPanel } from './components/RightPanel';
import { ChatPanel } from './components/ChatPanel';
import { Sidebar } from './components/Sidebar';
import { Footer } from './components/Footer';
import { TemplateGalleryModal } from './components/TemplateGalleryModal';
import { ScrapeModal } from './components/ScrapeModal';
import { generateCellContent, ScrapeResult } from './services/geminiService';
import { evaluateFormula } from './utils/formulas';
import { Button } from './components/ui/Button';
import { Plus, Play, Sparkles, Download, Upload, LayoutTemplate, StretchHorizontal } from 'lucide-react';
import { parseCSV, exportToCSV } from './utils/csvHelper';
import { PRESETS } from './constants';

// --- CLEAN INITIAL STATE ---
const INITIAL_DATA: SheetData = {
  id: 'sheet-1',
  name: 'Untitled Spreadsheet',
  columns: [
    { id: 'c1', title: 'Column A', type: 'text', width: 200 },
    { id: 'c2', title: 'Column B', type: 'text', width: 200 },
    { id: 'c3', title: 'Column C', type: 'text', width: 200 },
  ],
  rows: Array.from({ length: 50 }).map((_, i) => ({
    id: `r${i}`,
    source: 'user',
    cells: {
      c1: { value: '', status: 'idle' },
      c2: { value: '', status: 'idle' },
      c3: { value: '', status: 'idle' },
    }
  }))
};

const App: React.FC = () => {
  const [data, setData] = useState<SheetData>(INITIAL_DATA);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isScrapeOpen, setIsScrapeOpen] = useState(false);
  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  
  // Selection State
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());

  // Job Queue State
  const [job, setJob] = useState<Job | null>(null);
  const processingRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Layout & Formatting ---
  const measureTextWidth = (text: string) => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return 0;
    context.font = '14px Inter, sans-serif'; 
    return context.measureText(text).width;
  };

  const autoFitColumns = (sheetData: SheetData): SheetData => {
    const newCols = sheetData.columns.map(col => {
      let maxWidth = measureTextWidth(col.title) + 56; 

      sheetData.rows.forEach(row => {
        const val = row.cells[col.id]?.value;
        if (val) {
          const w = measureTextWidth(val) + 32; 
          if (w > maxWidth) maxWidth = w;
        }
      });

      return {
        ...col,
        width: Math.min(Math.max(maxWidth, 100), 800) 
      };
    });

    return { ...sheetData, columns: newCols };
  };

  const handleAutoFitAll = () => {
    setData(prev => autoFitColumns(prev));
  };

  const handleCellValueChange = (rowId: string, colId: string, newValue: string) => {
    setData(prev => {
      // 1. Update the target cell value
      const newRows = prev.rows.map(row => {
        if (row.id === rowId) {
            let updatedCells = { ...row.cells };
            
            // If the user manually edits a cell, assume it's now a user input override (unless it's a formula edit)
            updatedCells[colId] = { 
                ...updatedCells[colId], 
                value: newValue, 
                status: 'idle' as const 
            };

            // 2. Re-calculate formulas for this row if they depend on the changed column
            prev.columns.forEach(c => {
                if (c.formula) {
                    const res = evaluateFormula(c.formula, prev.rows, prev.columns, row.id);
                }
            });

            return { ...row, cells: updatedCells, source: 'user' as RowSource };
        }
        return row;
      });

      // Recalculate formulas (Simplistic: Recalculate all formula columns for the affected row)
      const recalculatedRows = newRows.map(row => {
         if (row.id !== rowId) return row;
         
         const newCells = { ...row.cells };
         prev.columns.forEach(col => {
             const formula = newCells[col.id]?.formula || col.formula;
             if (formula && formula.startsWith('=')) {
                 const tempRows = newRows; 
                 const result = evaluateFormula(formula, tempRows, prev.columns, row.id);
                 newCells[col.id] = { ...newCells[col.id], value: result };
             }
         });
         return { ...row, cells: newCells };
      });
      
      return { ...prev, rows: recalculatedRows };
    });
  };

  // --- Scrape & Import (MERGE LOGIC) ---
  const handleScrapeApply = (result: ScrapeResult) => {
    setData(prev => {
        // 1. Map existing columns by title for easy lookup (case-insensitive)
        const existingColMap = new Map<string, Column>(
            prev.columns.map(c => [c.title.toLowerCase(), c] as [string, Column])
        );
        
        // 2. Identify new columns to add from scrape result
        const newColsToAdd: Column[] = [];
        const resultColToIdMap = new Map<string, string>(); // Maps Scrape Result Title -> App Column ID

        result.columns.forEach(rc => {
            const normalizedTitle = rc.title.toLowerCase();
            
            // Exact match check
            if (existingColMap.has(normalizedTitle)) {
                const existingCol = existingColMap.get(normalizedTitle);
                if (existingCol) {
                    resultColToIdMap.set(rc.title, existingCol.id);
                    return;
                }
            } 
            
            // Fallback: Check if user has a similar column (simple containment)
            // e.g. "Product" -> "Product Name"
            let found = false;
            for (const [title, col] of Array.from(existingColMap.entries())) {
               if (title.includes(normalizedTitle) || normalizedTitle.includes(title)) {
                  resultColToIdMap.set(rc.title, col.id);
                  found = true;
                  break;
               }
            }
            if (found) return;

            // If no match, create new column
            const newId = `col_${crypto.randomUUID()}`;
            const newCol: Column = {
                id: newId,
                title: rc.title,
                type: (['text', 'number', 'currency', 'url'].includes(rc.type) ? rc.type : 'text') as ColumnType,
                width: 150
            };
            newColsToAdd.push(newCol);
            resultColToIdMap.set(rc.title, newId);
        });

        // Combined Columns List
        const updatedColumns = [...prev.columns, ...newColsToAdd];

        // 3. Create new rows from scrape data
        const newRows: Row[] = result.rows.map(r => {
            const cells: Record<string, CellValue> = {};
            
            // Initialize empty cells for ALL columns
            updatedColumns.forEach(col => {
                cells[col.id] = { value: '', status: 'idle' };
            });

            // Fill in the data we have
            result.columns.forEach(rc => {
                const targetId = resultColToIdMap.get(rc.title);
                if (targetId) {
                    // Try to map scrape result value to the matched column
                    cells[targetId] = { value: String(r[rc.title] || ''), status: 'idle' };
                }
            });

            return {
                id: crypto.randomUUID(),
                source: 'scraped',
                cells
            };
        });

        // 4. Update EXISTING rows if we added new columns
        const updatedExistingRows = prev.rows.map(row => {
            if (newColsToAdd.length === 0) return row;
            const newCells = { ...row.cells };
            newColsToAdd.forEach(c => {
                newCells[c.id] = { value: '', status: 'idle' };
            });
            return { ...row, cells: newCells };
        });

        const newData = {
            ...prev,
            columns: updatedColumns,
            rows: [...updatedExistingRows, ...newRows]
        };

        return autoFitColumns(newData);
    });
  };

  const handleImportClick = () => fileInputRef.current?.click();
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const { columns, rows } = parseCSV(text);
      if (columns.length > 0) {
        let newData: SheetData = {
            id: 'imported',
            name: file.name.replace('.csv', ''),
            columns,
            rows
        };
        newData = autoFitColumns(newData);
        setData(newData);
        setSelectedRowIds(new Set());
      }
    };
    reader.readAsText(file);
    e.target.value = ''; 
  };

  const handleExport = () => exportToCSV(data);

  // --- Selection Logic ---
  const handleToggleRow = (rowId: string, multi: boolean) => {
    const newSet = new Set(multi ? selectedRowIds : []);
    if (selectedRowIds.has(rowId)) {
        if (!multi) newSet.delete(rowId);
    } else {
        newSet.add(rowId);
    }
    if (selectedRowIds.has(rowId)) {
        const next = new Set(selectedRowIds);
        next.delete(rowId);
        setSelectedRowIds(next);
    } else {
        setSelectedRowIds(prev => new Set(prev).add(rowId));
    }
  };

  const handleToggleAll = () => {
    if (selectedRowIds.size === data.rows.length) {
        setSelectedRowIds(new Set());
    } else {
        setSelectedRowIds(new Set(data.rows.map(r => r.id)));
    }
  };

  // --- Column Management ---
  const handleDeleteColumn = (colId: string) => {
    if (window.confirm('Are you sure you want to delete this column?')) {
      setData(prev => ({
        ...prev,
        columns: prev.columns.filter(c => c.id !== colId),
        rows: prev.rows.map(row => {
          const newCells = { ...row.cells };
          delete newCells[colId];
          return { ...row, cells: newCells };
        })
      }));
      
      if (activeColumn?.id === colId) {
        setIsPanelOpen(false);
        setActiveColumn(null);
      }
    }
  };

  // --- AI Queue ---
  useEffect(() => {
    if (!job || job.status !== 'running' || processingRef.current) return;
    const processNext = async () => {
        const pendingRows = data.rows.filter(r => Object.values(r.cells).some(c => (c as CellValue).status === 'queued'));
        if (pendingRows.length === 0) {
            setJob(prev => prev ? { ...prev, status: 'completed' } : null);
            return;
        }

        processingRef.current = true;
        const row = pendingRows[0];
        const aiCols = data.columns.filter(c => c.type === 'ai');
        let rowFailed = false;

        setData(prev => ({
            ...prev,
            rows: prev.rows.map(r => r.id === row.id ? {
                ...r,
                cells: Object.fromEntries(Object.entries(r.cells).map(([k, v]) => {
                    const cell = v as CellValue;
                    const isAi = aiCols.find(c => c.id === k);
                    if (isAi && cell.status === 'queued') return [k, { ...cell, status: 'loading' }];
                    return [k, cell];
                }))
            } : r)
        }));

        const newCells = { ...row.cells };
        for (const col of aiCols) {
             if (newCells[col.id]?.status !== 'queued' && newCells[col.id]?.status !== 'loading') continue;
             if (!col.userPromptTemplate) continue;
             const prompt = constructPrompt(col.userPromptTemplate, row, data.columns);
             try {
                const result = await generateCellContent(prompt, col.systemPrompt);
                newCells[col.id] = { value: result, status: 'success' };
             } catch (e) {
                console.error(e);
                newCells[col.id] = { value: '', status: 'error', errorMessage: 'Failed' };
                rowFailed = true;
             }
        }

        setData(prev => ({
            ...prev,
            rows: prev.rows.map(r => r.id === row.id ? { ...r, cells: newCells } : r)
        }));

        setJob(prev => {
            if (!prev) return null;
            return {
                ...prev,
                completed: prev.completed + 1,
                failed: rowFailed ? prev.failed + 1 : prev.failed
            };
        });
        processingRef.current = false;
    };
    processNext();
  }, [data, job]);

  const constructPrompt = (template: string, row: Row, columns: Column[]): string => {
    let prompt = template;
    columns.forEach(col => {
      const cellValue = row.cells[col.id]?.value || '';
      prompt = prompt.split(`{{${col.title}}}`).join(cellValue);
    });
    return prompt;
  };

  const startBatchRun = () => {
    if (job?.status === 'running') return;
    const aiCols = data.columns.filter(c => c.type === 'ai');
    if (aiCols.length === 0) { alert("No AI columns defined."); return; }
    const targetRowIds = selectedRowIds.size > 0 ? Array.from(selectedRowIds) : data.rows.map(r => r.id);
    
    setData(prev => ({
        ...prev,
        rows: prev.rows.map(r => {
            if (targetRowIds.includes(r.id)) {
                const newCells = { ...r.cells };
                aiCols.forEach(c => { newCells[c.id] = { ...newCells[c.id], status: 'queued' }; });
                return { ...r, cells: newCells };
            }
            return r;
        })
    }));

    setJob({ id: crypto.randomUUID(), type: 'ai_batch', total: targetRowIds.length, completed: 0, failed: 0, status: 'running' });
  };

  const stopJob = () => {
    setJob(prev => prev ? { ...prev, status: 'paused' } : null);
    processingRef.current = false;
  };

  // --- Column & Transform Handlers ---
  const openEditColumn = (col: Column) => { setActiveColumn(col); setIsPanelOpen(true); };
  
  const handleSaveColumn = (col: Column) => {
    setData(prev => {
        const exists = prev.columns.find(c => c.id === col.id);
        if (exists) { return { ...prev, columns: prev.columns.map(c => c.id === col.id ? col : c) }; }
        return {
            ...prev,
            columns: [...prev.columns, col],
            rows: prev.rows.map(r => ({ ...r, cells: { ...r.cells, [col.id]: { value: '', status: 'idle' } } }))
        };
    });
  };

  const handleAddNewColumn = () => { setActiveColumn(null); setIsPanelOpen(true); };

  // UPGRADED TEMPLATE HANDLER: Supports multi-column presets
  const handleTemplateSelect = (preset: typeof PRESETS[0]) => {
    setData(prev => {
        const newCols: Column[] = [];
        
        // Convert Preset columns to actual Columns
        preset.columns.forEach(pCol => {
            newCols.push({
                id: `col_${crypto.randomUUID()}`,
                title: pCol.title,
                type: pCol.type,
                width: pCol.width,
                systemPrompt: pCol.system,
                userPromptTemplate: pCol.user
            });
        });

        // Add to existing columns
        const updatedColumns = [...prev.columns, ...newCols];

        // Update rows to include new empty cells
        const updatedRows = prev.rows.map(r => {
            const newCells = { ...r.cells };
            newCols.forEach(c => {
                newCells[c.id] = { value: '', status: 'idle' };
            });
            return { ...r, cells: newCells };
        });

        return {
            ...prev,
            columns: updatedColumns,
            rows: updatedRows
        };
    });
    setIsGalleryOpen(false);
  };
  
  const applyTransform = (type: string, targetColId: string) => {
    if (selectedRowIds.size === 0) return;
    if (type === 'dedupe') {
        const seen = new Set();
        const dedupedRows = data.rows.filter(row => {
            if (selectedRowIds.has(row.id)) {
                const val = JSON.stringify(row.cells);
                if (seen.has(val)) return false;
                seen.add(val);
                return true;
            }
            return true;
        });
        setData(prev => ({ ...prev, rows: dedupedRows }));
        setSelectedRowIds(new Set()); 
        return;
    }
    setData(prev => ({
        ...prev,
        rows: prev.rows.map(row => {
            if (!selectedRowIds.has(row.id)) return row;
            const cell = row.cells[targetColId];
            if (!cell) return row;
            let newValue = cell.value;
            if (type === 'uppercase') newValue = newValue.toUpperCase();
            if (type === 'lowercase') newValue = newValue.toLowerCase();
            if (type === 'trim') newValue = newValue.trim();
            return { ...row, cells: { ...row.cells, [targetColId]: { ...cell, value: newValue } } };
        })
    }));
  };

  return (
    <div className="flex h-screen w-full bg-white text-zinc-900 font-sans overflow-hidden">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".csv,.txt" />

      <Sidebar onImportClick={handleImportClick} onChatToggle={() => setIsChatOpen(!isChatOpen)} />

      <div className="flex-1 flex flex-col min-w-0 relative bg-zinc-50">
        {/* Top Bar */}
        <div className="h-16 border-b border-zinc-200 flex items-center justify-between px-6 bg-white z-30 flex-shrink-0 shadow-sm">
          <div className="flex items-center gap-4">
            <h1 className="font-semibold text-lg tracking-tight text-zinc-900">{data.name}</h1>
            <span className="px-2 py-0.5 rounded-full bg-zinc-100 border border-zinc-200 text-xs text-zinc-500 font-medium">
              {data.rows.length} rows
            </span>
            {selectedRowIds.size > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-xs text-blue-600 animate-in fade-in font-medium">
                    {selectedRowIds.size} selected
                </span>
            )}
          </div>

          <div className="flex items-center gap-3">
             <Button variant="secondary" size="sm" icon={<Download size={14} />} onClick={handleExport} title="Export to CSV">Export</Button>
             <Button variant="secondary" size="sm" icon={<Upload size={14} />} onClick={() => setIsScrapeOpen(true)} title="Scrape Web">New Scrape</Button>
            <Button variant="secondary" size="sm" icon={<StretchHorizontal size={14} />} onClick={handleAutoFitAll}>Auto Fit</Button>
            <div className="h-6 w-px bg-zinc-200 mx-2"/>
            <Button variant="secondary" size="sm" icon={<LayoutTemplate size={16} />} onClick={() => setIsGalleryOpen(true)}>Templates</Button>
            <Button variant="secondary" size="sm" icon={<Plus size={16} />} onClick={handleAddNewColumn}>Column</Button>
            <Button 
              variant="primary" size="sm" 
              icon={job?.status === 'running' ? <Sparkles className="animate-pulse" size={16}/> : <Play size={16} />}
              onClick={startBatchRun} disabled={job?.status === 'running'}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 border-0 text-white shadow-md"
            >
              {job?.status === 'running' ? 'Processing...' : 'Run Batch AI'}
            </Button>
          </div>
        </div>

        <Spreadsheet 
          data={data} 
          setData={setData}
          onEditColumn={openEditColumn}
          onDeleteColumn={handleDeleteColumn}
          selectedRowIds={selectedRowIds}
          onToggleRowSelection={handleToggleRow}
          onToggleAllSelection={handleToggleAll}
          onCellValueChange={handleCellValueChange}
        />
        
        <Footer job={job} onStopJob={stopJob} rowCount={data.rows.length} />
      </div>

      <RightPanel 
        isOpen={isPanelOpen} onClose={() => setIsPanelOpen(false)}
        activeColumn={activeColumn} onSaveColumn={handleSaveColumn}
        allColumns={data.columns} onApplyTransform={applyTransform} selectedCount={selectedRowIds.size}
        onDeleteColumn={handleDeleteColumn}
      />

      <ChatPanel isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} data={data} setData={setData} />
      
      <ScrapeModal 
        isOpen={isScrapeOpen} 
        onClose={() => setIsScrapeOpen(false)} 
        onApplyData={handleScrapeApply} 
        existingColumns={data.columns.map(c => c.title)}
      />

      <TemplateGalleryModal isOpen={isGalleryOpen} onClose={() => setIsGalleryOpen(false)} onSelectTemplate={handleTemplateSelect} />
    </div>
  );
};

export default App;