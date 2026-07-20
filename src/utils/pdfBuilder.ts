import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CardData, Person, Transaction } from '../state/types';
import { ME_ID } from '../state/types';
import { annotateImage } from './annotateImage';
import { fmt } from './format';
import { getImageDims } from './ocr';

const PAGE_MARGIN = 40;

function shareFor(tx: Transaction, personId: string, people: Person[]): number {
  if (personId === ME_ID) {
    const usedByOthers = people.reduce((s, p) => s + (tx.splits[p.id] || 0), 0);
    return Math.max(0, 100 - usedByOthers);
  }
  return tx.splits[personId] || 0;
}

interface DocWithAutoTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

export interface PersonPdfResult {
  blob: Blob;
  total: number;
}

export async function buildPersonPdf(
  personId: string,
  personName: string,
  color: string,
  cards: CardData[],
  people: Person[],
  title: string,
): Promise<PersonPdfResult> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' }) as DocWithAutoTable;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - PAGE_MARGIN * 2;

  doc.setFontSize(16);
  doc.text(title || 'Statement', PAGE_MARGIN, PAGE_MARGIN);
  doc.setFontSize(11);
  doc.text(`${personName}'s share`, PAGE_MARGIN, PAGE_MARGIN + 18);

  let cursorY = PAGE_MARGIN + 36;
  let grandTotal = 0;
  let anyRows = false;

  const ensureSpace = (needed: number) => {
    if (cursorY + needed > pageHeight - PAGE_MARGIN) {
      doc.addPage();
      cursorY = PAGE_MARGIN;
    }
  };

  for (const card of cards) {
    const rows = card.transactions.filter((tx) => shareFor(tx, personId, people) > 0.0001);
    if (!rows.length) continue;
    anyRows = true;

    let subtotal = 0;
    const body = rows.map((tx) => {
      const share = shareFor(tx, personId, people);
      const amt = (tx.amount * share) / 100;
      subtotal += amt;
      const label = `${tx.date ? tx.date + ': ' : ''}${tx.description}${share < 100 ? ` (${share}% share of ₱${fmt(tx.amount)})` : ''}`;
      return [label, fmt(amt)];
    });
    body.push(['SUB TOTAL', fmt(subtotal)]);
    grandTotal += subtotal;

    ensureSpace(60);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`${card.name}${card.dueDate ? ` — due ${card.dueDate}` : ''}`, PAGE_MARGIN, cursorY);
    doc.setFont('helvetica', 'normal');
    cursorY += 8;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: PAGE_MARGIN, right: PAGE_MARGIN },
      head: [['Details', 'Amount']],
      body,
      theme: 'grid',
      styles: { fontSize: 9, cellPadding: 6 },
      headStyles: { fillColor: [244, 242, 236], textColor: [11, 18, 32] },
      columnStyles: { 1: { halign: 'right', cellWidth: 90 } },
      didParseCell: (data) => {
        if (data.row.index === body.length - 1 && data.section === 'body') {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.textColor = [46, 107, 166];
        }
      },
    });
    cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 16;

    for (const img of card.images) {
      const boxes = card.transactions
        .filter((t) => t.imageId === img.id && t.bbox && rows.includes(t))
        .map((t) => t.bbox!);
      if (!boxes.length) continue;
      const annotated = await annotateImage(img.dataUrl, boxes, color);
      const dims = await getImageDims(annotated);
      const width = Math.min(contentWidth, dims.w);
      const height = dims.w > 0 ? (dims.h / dims.w) * width : width;
      ensureSpace(height + 16);
      doc.addImage(annotated, 'PNG', PAGE_MARGIN, cursorY, width, height);
      cursorY += height + 16;
    }
  }

  if (!anyRows) {
    doc.setFontSize(11);
    doc.text('No items for this person.', PAGE_MARGIN, cursorY);
    cursorY += 20;
  }

  ensureSpace(40);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(46, 107, 166);
  doc.text(`TOTAL: ₱ ${fmt(grandTotal)}`, PAGE_MARGIN, cursorY + 20);
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');

  const blob = doc.output('blob');
  return { blob, total: grandTotal };
}
