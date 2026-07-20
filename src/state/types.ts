export interface Person {
  id: string;
  name: string;
  color: string;
}

export interface ImageAsset {
  id: string;
  dataUrl: string;
  mediaType: string;
  extracted?: boolean;
}

export interface Bbox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Transaction {
  id: string;
  imageId: string | null;
  date: string;
  description: string;
  amount: number;
  bbox: Bbox | null;
  splits: Record<string, number>; // personId -> pct
}

export interface CardStatus {
  type: 'info' | 'error' | 'ok';
  msg: string;
}

export interface CardData {
  id: string;
  name: string;
  dueDate: string;
  images: ImageAsset[];
  transactions: Transaction[];
  defaultSplits: Record<string, number>;
  status: CardStatus | null;
}

export const ME_ID = 'me';

export interface SummaryPerson {
  id: string;
  name: string;
  color: string;
}

export interface Summary {
  allPeople: SummaryPerson[];
  perPersonPerCard: Record<string, Record<string, number>>;
  perPersonTotal: Record<string, number>;
}
