export type ColumnType = 'text' | 'ai' | 'number' | 'select' | 'url' | 'currency' | 'date';

export interface Column {
  id: string;
  title: string;
  type: ColumnType;
  width: number;
  systemPrompt?: string; 
  userPromptTemplate?: string;
  options?: string[];
  formula?: string; // Default formula for calculated columns
}

export type CellStatus = 'idle' | 'queued' | 'loading' | 'success' | 'error';

export interface CellValue {
  value: string;
  formula?: string; // If the cell has a specific formula
  status?: CellStatus;
  errorMessage?: string;
  cost?: number;
}

export type RowSource = 'user' | 'scraped' | 'api' | 'calculated';

export interface Row {
  id: string;
  source: RowSource;
  selected?: boolean;
  cells: Record<string, CellValue>;
}

export interface SheetData {
  id: string;
  name: string;
  columns: Column[];
  rows: Row[];
}

export interface Job {
  id: string;
  type: 'ai_batch' | 'transform' | 'scrape';
  total: number;
  completed: number;
  failed: number;
  status: 'running' | 'paused' | 'completed';
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  isTool?: boolean;
  toolName?: string;
  timestamp: number;
}