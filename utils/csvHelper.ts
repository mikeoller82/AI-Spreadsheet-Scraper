import { SheetData, Row, Column } from '../types';

export const parseCSV = (text: string): { columns: Column[], rows: Row[] } => {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== '');
  if (lines.length === 0) return { columns: [], rows: [] };

  const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
  
  const columns: Column[] = headers.map((h, i) => ({
    id: `col_${crypto.randomUUID()}`,
    title: h,
    type: 'text',
    width: 200
  }));

  const rows: Row[] = lines.slice(1).map(line => {
    // Simple CSV split (note: does not handle commas inside quotes for simplicity)
    const values = line.split(',');
    const cells: Record<string, any> = {};
    columns.forEach((col, i) => {
      cells[col.id] = { 
        value: values[i]?.trim().replace(/^"|"$/g, '') || '', 
        status: 'idle' 
      };
    });
    return {
      id: crypto.randomUUID(),
      source: 'user',
      selected: false,
      cells
    };
  });

  return { columns, rows };
};

export const exportToCSV = (data: SheetData) => {
  const headers = data.columns.map(c => `"${c.title}"`).join(',');
  const rows = data.rows.map(r => {
    return data.columns.map(c => {
      const val = r.cells[c.id]?.value || '';
      return `"${val.replace(/"/g, '""')}"`; // Escape quotes
    }).join(',');
  }).join('\n');

  const csvContent = `${headers}\n${rows}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${data.name}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};