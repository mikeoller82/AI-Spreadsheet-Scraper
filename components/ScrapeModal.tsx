import React, { useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Globe, Search, Loader2, CheckCircle, AlertCircle, FileText, ArrowRight } from 'lucide-react';
import { extractScrapedData, ScrapeResult } from '../services/geminiService';

interface ScrapeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyData: (data: ScrapeResult) => void;
  existingColumns: string[];
}

export const ScrapeModal: React.FC<ScrapeModalProps> = ({ isOpen, onClose, onApplyData, existingColumns }) => {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'preview' | 'error'>('idle');
  const [result, setResult] = useState<ScrapeResult | null>(null);

  const handleScrape = async () => {
    if (!url) return;
    setStatus('analyzing');
    try {
        const data = await extractScrapedData(url, existingColumns);
        setResult(data);
        setStatus('preview');
    } catch (e) {
        setStatus('error');
    }
  };

  const handleApply = () => {
    if (result) {
        onApplyData(result);
        onClose();
        // Reset
        setUrl('');
        setStatus('idle');
        setResult(null);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New Web Scrape Job">
        {status === 'idle' || status === 'analyzing' || status === 'error' ? (
          <div className="space-y-6">
            <div className="space-y-2">
                <label className="text-sm font-semibold text-zinc-700">Target URL or Topic</label>
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <Globe className="absolute left-3 top-3 text-zinc-400" size={16} />
                        <input 
                            type="text" 
                            className="w-full bg-white border border-zinc-300 rounded-lg py-2.5 pl-10 text-zinc-900 placeholder-zinc-400 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none shadow-sm transition-all"
                            placeholder="https://example.com/products or 'Top 10 SaaS Companies'"
                            value={url}
                            onChange={e => setUrl(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleScrape()}
                        />
                    </div>
                    <Button onClick={handleScrape} disabled={!url || status === 'analyzing'}>
                        {status === 'analyzing' ? <Loader2 size={16} className="animate-spin" /> : 'Start Scrape'}
                    </Button>
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                    Powered by Firecrawl & Gemini 2.5. Supports JavaScript rendering and smart extraction.
                </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 border border-zinc-200 rounded-lg bg-zinc-50 hover:bg-white hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group">
                    <FileText className="text-blue-500 mb-2 group-hover:scale-110 transition-transform" size={24} />
                    <h4 className="text-sm font-semibold text-zinc-900">Bulk URLs</h4>
                    <p className="text-xs text-zinc-500 mt-1">Upload a CSV list of URLs to process in batch.</p>
                </div>
                <div className="p-4 border border-zinc-200 rounded-lg bg-zinc-50 hover:bg-white hover:border-purple-300 hover:shadow-md transition-all cursor-pointer group">
                    <Search className="text-purple-500 mb-2 group-hover:scale-110 transition-transform" size={24} />
                    <h4 className="text-sm font-semibold text-zinc-900">Sitemap Crawl</h4>
                    <p className="text-xs text-zinc-500 mt-1">Map an entire domain and extract structured data.</p>
                </div>
            </div>

            {status === 'error' && (
                <div className="p-3 bg-red-50 border border-red-200 rounded flex items-center gap-2 text-red-600 text-sm">
                    <AlertCircle size={16} /> Failed to analyze content. Please try again.
                </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
             <div className="flex items-center gap-2 text-green-700 bg-green-50 p-3 rounded border border-green-200 shadow-sm">
                <CheckCircle size={16} />
                <span className="text-sm font-medium">Analysis Complete</span>
             </div>

             <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-zinc-700">Detected Structure</h3>
                    <span className="text-xs px-2 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                        {result?.metadata.entityType || 'General Data'}
                    </span>
                </div>

                <div className="border border-zinc-200 rounded-lg overflow-hidden shadow-sm">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-zinc-50 text-zinc-500">
                            <tr>
                                {result?.columns.map((c, i) => (
                                    <th key={i} className="px-3 py-2 font-medium border-b border-zinc-200">{c.title}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="bg-white text-zinc-700">
                            {result?.rows.slice(0, 3).map((r, i) => (
                                <tr key={i} className="border-b border-zinc-100 last:border-0">
                                    {result.columns.map((c, j) => (
                                        <td key={j} className="px-3 py-2 truncate max-w-[150px]">{r[c.title]}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {result?.rows.length ? (
                         <div className="px-3 py-2 bg-zinc-50 text-xs text-zinc-500 text-center border-t border-zinc-200">
                            + {result.rows.length - 3} more rows detected
                         </div>
                    ) : null}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="ghost" onClick={() => setStatus('idle')}>Back</Button>
                    <Button onClick={handleApply}>
                        Merge Data <ArrowRight size={16} className="ml-2" />
                    </Button>
                </div>
             </div>
          </div>
        )}
    </Modal>
  );
};