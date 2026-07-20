import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CardData, ImageAsset, Person, Summary, Transaction } from './types';
import { ME_ID } from './types';
import { AiExtractError, extractTransactionsWithAI } from '../utils/aiExtract';
import { flattenLines, getImageDims, getWorker, parseLine, type PixelBbox } from '../utils/ocr';

export interface ExtractOptions {
  method: 'ai' | 'ocr';
  apiKey?: string;
  model?: string;
}

export const COLORS = ['#C98A2C', '#3B7DB2', '#7C5CBF', '#B2593B', '#4E9E6E', '#B23B7D'];

function toPercentBbox(bb: PixelBbox, dims: { w: number; h: number }) {
  if (dims.w <= 1) return null;
  return {
    x: (bb.x0 / dims.w) * 100,
    y: (bb.y0 / dims.h) * 100,
    w: ((bb.x1 - bb.x0) / dims.w) * 100,
    h: ((bb.y1 - bb.y0) / dims.h) * 100,
  };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

function meShareFor(tx: Transaction, people: Person[]): number {
  const usedByOthers = people.reduce((s, p) => s + (tx.splits[p.id] || 0), 0);
  return Math.max(0, 100 - usedByOthers);
}

interface BillSplitterValue {
  people: Person[];
  cards: CardData[];
  statementTitle: string;
  setStatementTitle: (v: string) => void;
  addPerson: (name: string) => void;
  removePerson: (id: string) => void;
  addCard: () => void;
  removeCard: (cardId: string) => void;
  updateCard: (cardId: string, patch: Partial<Pick<CardData, 'name' | 'dueDate'>>) => void;
  handleFiles: (cardId: string, files: FileList | File[]) => Promise<void>;
  removeImage: (cardId: string, imageId: string) => void;
  extractCard: (cardId: string, options: ExtractOptions) => Promise<void>;
  addManualRow: (cardId: string) => void;
  removeRow: (cardId: string, txId: string) => void;
  updateTransaction: (cardId: string, txId: string, patch: Partial<Transaction>) => void;
  setSplit: (cardId: string, txId: string, personId: string, pct: number) => void;
  setDefaultSplit: (cardId: string, personId: string, pct: number) => void;
  applyDefaultsToAll: (cardId: string) => void;
  meShareFor: (tx: Transaction) => number;
  computeSummary: () => Summary;
}

const BillSplitterCtx = createContext<BillSplitterValue | null>(null);

export function BillSplitterProvider({ children }: { children: ReactNode }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [cards, setCards] = useState<CardData[]>([]);
  const [statementTitle, setStatementTitle] = useState('');

  const personSeq = useRef(1);
  const cardSeq = useRef(1);
  const txSeq = useRef(1);
  const imgSeq = useRef(1);

  const addPerson = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setPeople((prev) => {
      const color = COLORS[prev.length % COLORS.length];
      return [...prev, { id: `p_${personSeq.current++}`, name: trimmed, color }];
    });
  }, []);

  const removePerson = useCallback((id: string) => {
    setPeople((prev) => prev.filter((p) => p.id !== id));
    setCards((prev) =>
      prev.map((c) => {
        const defaultSplits = { ...c.defaultSplits };
        delete defaultSplits[id];
        const transactions = c.transactions.map((t) => {
          if (!(id in t.splits)) return t;
          const splits = { ...t.splits };
          delete splits[id];
          return { ...t, splits };
        });
        return { ...c, defaultSplits, transactions };
      }),
    );
  }, []);

  const addCard = useCallback(() => {
    setCards((prev) => [
      ...prev,
      {
        id: `c_${cardSeq.current++}`,
        name: 'New Card',
        dueDate: '',
        images: [],
        transactions: [],
        defaultSplits: {},
        status: null,
      },
    ]);
  }, []);

  const removeCard = useCallback((cardId: string) => {
    setCards((prev) => prev.filter((c) => c.id !== cardId));
  }, []);

  const updateCard = useCallback((cardId: string, patch: Partial<Pick<CardData, 'name' | 'dueDate'>>) => {
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, ...patch } : c)));
  }, []);

  const handleFiles = useCallback(async (cardId: string, files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    const newImages: ImageAsset[] = [];
    for (const file of list) {
      const dataUrl = await fileToDataUrl(file);
      newImages.push({ id: `img_${imgSeq.current++}`, dataUrl, mediaType: file.type });
    }
    if (!newImages.length) return;
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, images: [...c.images, ...newImages] } : c)));
  }, []);

  const removeImage = useCallback((cardId: string, imageId: string) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? {
              ...c,
              images: c.images.filter((i) => i.id !== imageId),
              transactions: c.transactions.filter((t) => t.imageId !== imageId),
            }
          : c,
      ),
    );
  }, []);

  const setCardStatus = useCallback((cardId: string, status: CardData['status']) => {
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, status } : c)));
  }, []);

  const extractCardWithOcr = useCallback(
    async (card: CardData, setStatus: (msg: string) => void) => {
      const worker = await getWorker(setStatus);
      let foundAny = 0;
      let skippedLines = 0;
      const newTransactions: Transaction[] = [];
      const extractedImageIds: string[] = [];
      for (const img of card.images) {
        if (img.extracted) continue;
        setStatus('Reading text from screenshot…');
        const dims = await getImageDims(img.dataUrl);
        const ret = await worker.recognize(img.dataUrl, {}, { blocks: true });
        const blocks = (ret.data as unknown as { blocks?: Parameters<typeof flattenLines>[0] }).blocks;
        const lines = flattenLines(blocks);
        lines.forEach((line) => {
          const parsed = parseLine(line.text);
          if (!parsed) {
            skippedLines++;
            return;
          }
          foundAny++;
          const bbox = toPercentBbox(line.bbox, dims);
          newTransactions.push({
            id: `t_${txSeq.current++}`,
            imageId: img.id,
            date: parsed.date,
            description: parsed.description,
            amount: parsed.amount,
            bbox,
            splits: {},
          });
        });
        extractedImageIds.push(img.id);
      }
      return {
        extractedImageIds,
        newTransactions,
        statusMsg: `OCR done, fully in your browser. Found ${foundAny} line(s) that look like transactions${
          skippedLines ? ` (${skippedLines} other line(s) skipped/unmatched)` : ''
        }. Double-check against the screenshot below — local OCR is more error-prone than AI reading, especially on blurry or skewed shots.`,
      };
    },
    [],
  );

  const extractCardWithAi = useCallback(
    async (card: CardData, apiKey: string, model: string, setStatus: (msg: string) => void) => {
      const newTransactions: Transaction[] = [];
      const extractedImageIds: string[] = [];
      for (const img of card.images) {
        if (img.extracted) continue;
        setStatus('Reading screenshot with Claude…');
        const aiTransactions = await extractTransactionsWithAI(img.dataUrl, img.mediaType, apiKey, model);
        aiTransactions.forEach((t) => {
          newTransactions.push({
            id: `t_${txSeq.current++}`,
            imageId: img.id,
            date: t.date,
            description: t.description,
            amount: t.amount,
            bbox: t.bbox,
            splits: {},
          });
        });
        extractedImageIds.push(img.id);
      }
      return {
        extractedImageIds,
        newTransactions,
        statusMsg: `AI extraction done via Claude. Found ${newTransactions.length} transaction(s). Screenshots are sent to Anthropic for this — double-check the results below.`,
      };
    },
    [],
  );

  const extractCard = useCallback(
    async (cardId: string, options: ExtractOptions) => {
      const card = cards.find((c) => c.id === cardId);
      if (!card) return;
      if (!card.images.length) {
        setCardStatus(cardId, { type: 'error', msg: 'Upload at least one screenshot first.' });
        return;
      }
      const setStatus = (msg: string) => setCardStatus(cardId, { type: 'info', msg });
      try {
        const result =
          options.method === 'ai'
            ? await extractCardWithAi(card, options.apiKey ?? '', options.model ?? '', setStatus)
            : await extractCardWithOcr(card, setStatus);
        setCards((prev) =>
          prev.map((c) =>
            c.id === cardId
              ? {
                  ...c,
                  images: c.images.map((i) =>
                    result.extractedImageIds.includes(i.id) ? { ...i, extracted: true } : i,
                  ),
                  transactions: [...c.transactions, ...result.newTransactions],
                  status: { type: 'ok', msg: result.statusMsg },
                }
              : c,
          ),
        );
      } catch (err) {
        const msg = err instanceof AiExtractError ? err.message : `Extraction failed: ${err instanceof Error ? err.message : String(err)}`;
        setCardStatus(cardId, { type: 'error', msg });
      }
    },
    [cards, setCardStatus, extractCardWithAi, extractCardWithOcr],
  );

  const addManualRow = useCallback((cardId: string) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? {
              ...c,
              transactions: [
                ...c.transactions,
                { id: `t_${txSeq.current++}`, imageId: null, date: '', description: '', amount: 0, bbox: null, splits: {} },
              ],
            }
          : c,
      ),
    );
  }, []);

  const removeRow = useCallback((cardId: string, txId: string) => {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, transactions: c.transactions.filter((t) => t.id !== txId) } : c)),
    );
  }, []);

  const updateTransaction = useCallback((cardId: string, txId: string, patch: Partial<Transaction>) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? { ...c, transactions: c.transactions.map((t) => (t.id === txId ? { ...t, ...patch } : t)) }
          : c,
      ),
    );
  }, []);

  const setSplit = useCallback((cardId: string, txId: string, personId: string, pct: number) => {
    const v = Math.max(0, Math.min(100, pct));
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId
          ? {
              ...c,
              transactions: c.transactions.map((t) =>
                t.id === txId ? { ...t, splits: { ...t.splits, [personId]: v } } : t,
              ),
            }
          : c,
      ),
    );
  }, []);

  const setDefaultSplit = useCallback((cardId: string, personId: string, pct: number) => {
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, defaultSplits: { ...c.defaultSplits, [personId]: pct } } : c)),
    );
  }, []);

  const applyDefaultsToAll = useCallback((cardId: string) => {
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        return {
          ...c,
          transactions: c.transactions.map((t) => {
            const splits = { ...t.splits };
            Object.entries(c.defaultSplits).forEach(([personId, pct]) => {
              splits[personId] = pct;
            });
            return { ...t, splits };
          }),
        };
      }),
    );
  }, []);

  const meShareForFn = useCallback((tx: Transaction) => meShareFor(tx, people), [people]);

  const computeSummary = useCallback((): Summary => {
    const allPeople = [{ id: ME_ID, name: 'Me', color: '#0B1220' }, ...people];
    const perPersonPerCard: Record<string, Record<string, number>> = {};
    const perPersonTotal: Record<string, number> = {};
    allPeople.forEach((p) => {
      perPersonPerCard[p.id] = {};
      perPersonTotal[p.id] = 0;
    });
    cards.forEach((card) => {
      allPeople.forEach((p) => {
        perPersonPerCard[p.id][card.id] = 0;
      });
      card.transactions.forEach((tx) => {
        allPeople.forEach((p) => {
          const share = p.id === ME_ID ? meShareFor(tx, people) : tx.splits[p.id] || 0;
          const amt = (tx.amount * share) / 100;
          perPersonPerCard[p.id][card.id] += amt;
          perPersonTotal[p.id] += amt;
        });
      });
    });
    return { allPeople, perPersonPerCard, perPersonTotal };
  }, [cards, people]);

  const value = useMemo<BillSplitterValue>(
    () => ({
      people,
      cards,
      statementTitle,
      setStatementTitle,
      addPerson,
      removePerson,
      addCard,
      removeCard,
      updateCard,
      handleFiles,
      removeImage,
      extractCard,
      addManualRow,
      removeRow,
      updateTransaction,
      setSplit,
      setDefaultSplit,
      applyDefaultsToAll,
      meShareFor: meShareForFn,
      computeSummary,
    }),
    [
      people,
      cards,
      statementTitle,
      addPerson,
      removePerson,
      addCard,
      removeCard,
      updateCard,
      handleFiles,
      removeImage,
      extractCard,
      addManualRow,
      removeRow,
      updateTransaction,
      setSplit,
      setDefaultSplit,
      applyDefaultsToAll,
      meShareForFn,
      computeSummary,
    ],
  );

  return <BillSplitterCtx.Provider value={value}>{children}</BillSplitterCtx.Provider>;
}

export function useBillSplitter(): BillSplitterValue {
  const ctx = useContext(BillSplitterCtx);
  if (!ctx) throw new Error('useBillSplitter must be used within a BillSplitterProvider');
  return ctx;
}
