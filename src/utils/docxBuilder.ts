import {
  AlignmentType,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { CardData, Person, Transaction } from '../state/types';
import { ME_ID } from '../state/types';
import { annotateImage } from './annotateImage';
import { fmt } from './format';
import { getImageDims } from './ocr';

// ImageRun's transformation width/height are in pixels (96 DPI), not points.
const MAX_IMAGE_WIDTH_PX = 600;

function shareFor(tx: Transaction, personId: string, people: Person[]): number {
  if (personId === ME_ID) {
    const usedByOthers = people.reduce((s, p) => s + (tx.splits[p.id] || 0), 0);
    return Math.max(0, 100 - usedByOthers);
  }
  return tx.splits[personId] || 0;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function cell(text: string, opts: { bold?: boolean; color?: string; align?: (typeof AlignmentType)[keyof typeof AlignmentType] } = {}) {
  return new TableCell({
    children: [
      new Paragraph({
        alignment: opts.align,
        children: [new TextRun({ text, bold: opts.bold, color: opts.color })],
      }),
    ],
  });
}

export interface PersonDocResult {
  blob: Blob;
  total: number;
}

export async function buildPersonDocx(
  personId: string,
  personName: string,
  color: string,
  cards: CardData[],
  people: Person[],
  title: string,
): Promise<PersonDocResult> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({ text: title, heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: `${personName}'s share`, heading: HeadingLevel.HEADING_3 }),
  ];

  let grandTotal = 0;
  let anyRows = false;

  for (const card of cards) {
    const rows = card.transactions.filter((tx) => shareFor(tx, personId, people) > 0.0001);
    if (!rows.length) continue;
    anyRows = true;

    let subtotal = 0;
    const tableRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [cell('Card', { bold: true }), cell('Details', { bold: true }), cell('Amount', { bold: true, align: AlignmentType.RIGHT }), cell('Due Date', { bold: true })],
      }),
    ];

    rows.forEach((tx, idx) => {
      const share = shareFor(tx, personId, people);
      const amt = (tx.amount * share) / 100;
      subtotal += amt;
      const label = `${tx.date ? tx.date + ': ' : ''}${tx.description}${share < 100 ? ` (${share}% share of ₱${fmt(tx.amount)})` : ''}`;
      tableRows.push(
        new TableRow({
          children: [
            cell(idx === 0 ? card.name : ''),
            cell(label),
            cell(fmt(amt), { align: AlignmentType.RIGHT }),
            cell(idx === 0 ? card.dueDate : ''),
          ],
        }),
      );
    });

    tableRows.push(
      new TableRow({
        children: [
          cell(''),
          cell('SUB TOTAL', { bold: true, color: '2E6BA6' }),
          cell(fmt(subtotal), { bold: true, color: '2E6BA6', align: AlignmentType.RIGHT }),
          cell(''),
        ],
      }),
    );

    grandTotal += subtotal;

    children.push(
      new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: tableRows }),
      new Paragraph({ text: '' }),
    );

    for (const img of card.images) {
      const boxes = card.transactions
        .filter((t) => t.imageId === img.id && t.bbox && rows.includes(t))
        .map((t) => t.bbox!);
      if (!boxes.length) continue;
      const annotated = await annotateImage(img.dataUrl, boxes, color);
      const dims = await getImageDims(annotated);
      const width = Math.min(MAX_IMAGE_WIDTH_PX, dims.w);
      const height = dims.w > 0 ? (dims.h / dims.w) * width : width;
      children.push(
        new Paragraph({
          children: [
            new ImageRun({
              type: 'png',
              data: dataUrlToUint8Array(annotated),
              transformation: { width, height },
            }),
          ],
        }),
        new Paragraph({ text: '' }),
      );
    }
  }

  if (!anyRows) {
    children.push(new Paragraph({ children: [new TextRun({ text: 'No items for this person.', italics: true })] }));
  }

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            cell('TOTAL', { bold: true, color: '2E6BA6' }),
            cell(`₱ ${fmt(grandTotal)}`, { bold: true, color: '2E6BA6', align: AlignmentType.RIGHT }),
          ],
        }),
      ],
    }),
  );

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  return { blob, total: grandTotal };
}
