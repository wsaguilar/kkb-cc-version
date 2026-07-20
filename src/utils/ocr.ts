import { createWorker, type Worker } from 'tesseract.js';

let tesseractWorker: Worker | null = null;

export async function getWorker(onStatus?: (msg: string) => void): Promise<Worker> {
  if (!tesseractWorker) {
    tesseractWorker = await createWorker('eng', 1, {
      logger: (m: { status?: string; progress?: number }) => {
        if (onStatus && m.status) {
          const pct = m.progress !== undefined ? `${Math.round(m.progress * 100)}%` : '';
          onStatus(`${m.status}… ${pct}`);
        }
      },
    });
  }
  return tesseractWorker;
}

export function getImageDims(dataUrl: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 1, h: 1 });
    img.src = dataUrl;
  });
}

export interface PixelBbox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface OcrLine {
  text: string;
  bbox: PixelBbox;
}

interface OcrBlock {
  paragraphs?: {
    lines?: {
      text?: string;
      bbox?: PixelBbox;
    }[];
  }[];
}

export function flattenLines(blocks: OcrBlock[] | undefined): OcrLine[] {
  const lines: OcrLine[] = [];
  (blocks || []).forEach((b) => {
    (b.paragraphs || []).forEach((p) => {
      (p.lines || []).forEach((l) => {
        if (l.text && l.text.trim() && l.bbox) {
          lines.push({ text: l.text.trim(), bbox: l.bbox });
        }
      });
    });
  });
  return lines;
}

export interface ParsedLine {
  date: string;
  description: string;
  amount: number;
}

// Best-effort parse of one OCR'd line into a transaction. Assumes lines that
// are real transactions start with a date (common on PH bank SOAs) and end
// with a peso amount like "1,252.70" or a credit like "10,486.99-".
export function parseLine(text: string): ParsedLine | null {
  const skipWords =
    /SALE DATE|POST DATE|DESCRIPTION|AMOUNT|PREVIOUS STATEMENT|BALANCE END|END OF STATEMENT|STATEMENT OF ACCOUNT/i;
  if (skipWords.test(text)) return null;
  const m = text.match(
    /^(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s+(?:\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\s+)?(.+?)\s+([\d,]+\.\d{2})\s*(-?)\s*$/,
  );
  if (!m) return null;
  const date = m[1];
  const description = m[2].trim();
  let amount = parseFloat(m[3].replace(/,/g, '')) || 0;
  if (m[4] === '-') amount = -amount;
  if (!description) return null;
  return { date, description, amount };
}
