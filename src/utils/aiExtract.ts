import type { Bbox } from '../state/types';

const ANTHROPIC_MESSAGES_URL = 'https://api.anthropic.com/v1/messages';
const ANTHROPIC_VERSION = '2023-06-01';
const MAX_TOKENS = 8192;

const EXTRACTION_TOOL_NAME = 'record_transactions';

const PROMPT_TEXT = `This is a screenshot of a credit card statement of account. Identify every individual
transaction line item (skip headers, column labels, running balances, previous-statement totals, and any other
non-transaction text). For each transaction, report:
- date: exactly as printed on the statement
- description: the merchant/description text
- amount: a positive number for a charge/purchase, a negative number for a payment or credit
- bbox: your best estimate of a tight bounding box around that line's text, as percentages (0-100) of the full
  image's width/height, with x/y measured from the top-left corner

If you cannot confidently estimate a bounding box for a line, omit the bbox field for that transaction rather than
guessing wildly.`;

const INPUT_SCHEMA = {
  type: 'object',
  properties: {
    transactions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          date: { type: 'string' },
          description: { type: 'string' },
          amount: { type: 'number' },
          bbox: {
            type: 'object',
            properties: {
              x: { type: 'number' },
              y: { type: 'number' },
              w: { type: 'number' },
              h: { type: 'number' },
            },
            required: ['x', 'y', 'w', 'h'],
          },
        },
        required: ['date', 'description', 'amount'],
      },
    },
  },
  required: ['transactions'],
} as const;

export interface AiTransaction {
  date: string;
  description: string;
  amount: number;
  bbox: Bbox | null;
}

interface RawTransaction {
  date?: unknown;
  description?: unknown;
  amount?: unknown;
  bbox?: { x?: unknown; y?: unknown; w?: unknown; h?: unknown } | null;
}

function clampPct(n: unknown): number | null {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null;
  return Math.max(0, Math.min(100, n));
}

function normalizeBbox(raw: RawTransaction['bbox']): Bbox | null {
  if (!raw) return null;
  const x = clampPct(raw.x);
  const y = clampPct(raw.y);
  const w = clampPct(raw.w);
  const h = clampPct(raw.h);
  if (x === null || y === null || w === null || h === null) return null;
  return { x, y, w, h };
}

function dataUrlToBase64(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx === -1 ? dataUrl : dataUrl.slice(idx + 1);
}

export class AiExtractError extends Error {}

export async function extractTransactionsWithAI(
  imageDataUrl: string,
  mediaType: string,
  apiKey: string,
  model: string,
): Promise<AiTransaction[]> {
  if (!apiKey.trim()) {
    throw new AiExtractError('No Anthropic API key set. Add one in Settings to use AI extraction.');
  }

  let response: Response;
  try {
    response = await fetch(ANTHROPIC_MESSAGES_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model,
        max_tokens: MAX_TOKENS,
        tools: [
          {
            name: EXTRACTION_TOOL_NAME,
            description: 'Record every transaction line item found in the statement screenshot.',
            input_schema: INPUT_SCHEMA,
          },
        ],
        tool_choice: { type: 'tool', name: EXTRACTION_TOOL_NAME },
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: mediaType, data: dataUrlToBase64(imageDataUrl) },
              },
              { type: 'text', text: PROMPT_TEXT },
            ],
          },
        ],
      }),
    });
  } catch {
    throw new AiExtractError(
      'Could not reach the Anthropic API (network error or blocked request). Check your connection and try again.',
    );
  }

  if (response.status === 401) {
    throw new AiExtractError('Anthropic rejected the API key (401). Double-check it in Settings.');
  }
  if (response.status === 429) {
    throw new AiExtractError('Rate limited by Anthropic (429). Wait a moment and try again.');
  }
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new AiExtractError(`Anthropic API error (${response.status}): ${text.slice(0, 200)}`);
  }

  const data = (await response.json()) as {
    content?: { type: string; input?: { transactions?: RawTransaction[] } }[];
  };
  const toolUse = data.content?.find((c) => c.type === 'tool_use');
  const rawTransactions = toolUse?.input?.transactions ?? [];

  return rawTransactions
    .filter((t): t is RawTransaction & { date: string; description: string; amount: number } =>
      typeof t.date === 'string' && typeof t.description === 'string' && typeof t.amount === 'number',
    )
    .map((t) => ({
      date: t.date,
      description: t.description,
      amount: t.amount,
      bbox: normalizeBbox(t.bbox),
    }));
}
