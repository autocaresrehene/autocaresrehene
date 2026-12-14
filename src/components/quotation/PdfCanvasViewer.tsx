import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { AlertCircle, Loader2, RefreshCw, ZoomIn, ZoomOut } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  url: string;
  className?: string;
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({ url, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number>(1.15);
  const [numPages, setNumPages] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    let currentLoadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    async function renderPdf() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`Unable to load PDF (${res.status})`);
        }
        const arrayBuffer = await res.arrayBuffer();
        if (cancelled) return;

        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
        currentLoadingTask = loadingTask;
        const pdf = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        setNumPages(pdf.numPages);

        const container = containerRef.current;
        if (!container) return;
        container.innerHTML = '';

        const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
          if (cancelled) return;
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale });

          const wrapper = document.createElement('div');
          wrapper.className =
            'bg-white rounded-xl shadow-md border border-neutral-200/90 overflow-hidden mx-auto max-w-full';
          wrapper.style.width = `${Math.floor(viewport.width)}px`;

          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (!context) continue;

          canvas.width = Math.floor(viewport.width * devicePixelRatio);
          canvas.height = Math.floor(viewport.height * devicePixelRatio);
          canvas.style.width = '100%';
          canvas.style.height = 'auto';
          canvas.style.display = 'block';

          wrapper.appendChild(canvas);
          container.appendChild(wrapper);

          await page.render({
            canvasContext: context,
            canvas,
            viewport,
            transform:
              devicePixelRatio !== 1
                ? [devicePixelRatio, 0, 0, devicePixelRatio, 0, 0]
                : undefined,
          }).promise;
        }
      } catch (err) {
        if (!cancelled) {
          console.error('PDF render failed:', err);
          setError(err instanceof Error ? err.message : 'Unable to preview PDF document.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void renderPdf();

    return () => {
      cancelled = true;
      if (currentLoadingTask) {
        void currentLoadingTask.destroy();
      }
    };
  }, [url, scale, reloadTick]);

  return (
    <div className={`flex flex-col bg-[#16100D] ${className}`}>
      {/* Viewer Controls Bar */}
      <div className="px-4 py-2 bg-[#140E0B] border-b border-white/[0.08] flex items-center justify-between gap-3 text-xs">
        <span className="font-mono text-neutral-400">
          {numPages > 0 ? `${numPages} page${numPages > 1 ? 's' : ''}` : 'PDF'}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.75, Number((s - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono font-semibold text-white min-w-[44px] text-center tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(1.85, Number((s + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="p-1.5 rounded-lg text-neutral-300 hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Rendered PDF Canvas Area */}
      <div className="relative flex-1 overflow-auto p-4 sm:p-6">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-neutral-300">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF6B1A]" />
            <span className="text-xs font-medium">Rendering official PDF…</span>
          </div>
        )}

        {error && !loading && (
          <div className="max-w-sm mx-auto my-12 ar-glass rounded-2xl p-6 text-center space-y-3">
            <AlertCircle className="w-6 h-6 text-red-400 mx-auto" />
            <p className="text-xs font-medium text-neutral-200">{error}</p>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-gradient-to-r from-[#FF7526] to-[#E04A00] text-white rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        <div
          ref={containerRef}
          className={`space-y-4 ${loading || error ? 'hidden' : 'block'}`}
        />
      </div>
    </div>
  );
};
