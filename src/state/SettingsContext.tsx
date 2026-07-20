import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ExtractionMethod = 'ai' | 'ocr';

const STORAGE_KEYS = {
  apiKey: 'billSplitter.anthropicApiKey',
  model: 'billSplitter.anthropicModel',
  extractionMethod: 'billSplitter.extractionMethod',
} as const;

export const DEFAULT_MODEL = 'claude-sonnet-5';

function readLocalStorage(key: string, fallback: string): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocalStorage(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // localStorage unavailable (private browsing, etc.) — setting just won't persist.
  }
}

interface SettingsValue {
  apiKey: string;
  setApiKey: (v: string) => void;
  model: string;
  setModel: (v: string) => void;
  extractionMethod: ExtractionMethod;
  setExtractionMethod: (v: ExtractionMethod) => void;
}

const SettingsCtx = createContext<SettingsValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [apiKey, setApiKey] = useState(() => readLocalStorage(STORAGE_KEYS.apiKey, ''));
  const [model, setModel] = useState(() => readLocalStorage(STORAGE_KEYS.model, DEFAULT_MODEL));
  const [extractionMethod, setExtractionMethod] = useState<ExtractionMethod>(
    () => (readLocalStorage(STORAGE_KEYS.extractionMethod, 'ai') as ExtractionMethod) || 'ai',
  );

  useEffect(() => writeLocalStorage(STORAGE_KEYS.apiKey, apiKey), [apiKey]);
  useEffect(() => writeLocalStorage(STORAGE_KEYS.model, model), [model]);
  useEffect(() => writeLocalStorage(STORAGE_KEYS.extractionMethod, extractionMethod), [extractionMethod]);

  return (
    <SettingsCtx.Provider value={{ apiKey, setApiKey, model, setModel, extractionMethod, setExtractionMethod }}>
      {children}
    </SettingsCtx.Provider>
  );
}

export function useSettings(): SettingsValue {
  const ctx = useContext(SettingsCtx);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}
