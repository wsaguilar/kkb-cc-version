import { useState } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { useBillSplitter } from '../../state/BillSplitterContext';
import { ME_ID } from '../../state/types';
import { buildPersonDocx } from '../../utils/docxBuilder';
import { fmt } from '../../utils/format';
import { buildPersonPdf } from '../../utils/pdfBuilder';
import { PanelHeading } from '../common/PanelHeading';

interface GeneratedDoc {
  personId: string;
  personName: string;
  total: number;
  docxUrl: string;
  pdfUrl: string;
  filenameBase: string;
}

export function GenerateSection() {
  const { people, cards, statementTitle, meShareFor } = useBillSplitter();
  const [generating, setGenerating] = useState(false);
  const [docs, setDocs] = useState<GeneratedDoc[]>([]);

  const onGenerate = async () => {
    setGenerating(true);
    docs.forEach((d) => {
      URL.revokeObjectURL(d.docxUrl);
      URL.revokeObjectURL(d.pdfUrl);
    });
    setDocs([]);
    try {
      const allPeople = [{ id: ME_ID, name: 'Me', color: '#0B1220' }, ...people];
      const results: GeneratedDoc[] = [];
      const safeTitle = (statementTitle || 'Statement').replace(/[^a-z0-9]+/gi, '_');

      for (const p of allPeople) {
        const hasShare = cards.some((c) =>
          c.transactions.some((t) => (p.id === ME_ID ? meShareFor(t) : t.splits[p.id] || 0) > 0),
        );
        if (!hasShare) continue;

        const [docxResult, pdfResult] = await Promise.all([
          buildPersonDocx(p.id, p.name, p.color, cards, people, statementTitle),
          buildPersonPdf(p.id, p.name, p.color, cards, people, statementTitle),
        ]);

        const filenameBase = `${safeTitle}_${p.name.replace(/[^a-z0-9]+/gi, '_')}`;
        results.push({
          personId: p.id,
          personName: p.name,
          total: docxResult.total,
          docxUrl: URL.createObjectURL(docxResult.blob),
          pdfUrl: URL.createObjectURL(pdfResult.blob),
          filenameBase,
        });
      }
      setDocs(results);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Paper sx={{ p: 3, mb: 2.5 }} elevation={0}>
      <PanelHeading num={5} title="Generate documents" />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Creates one document per person (including you), formatted like your existing template — per-card subtotal
        and a grand total. Screenshots are included with each person's items boxed automatically, based on where
        OCR detected each line. Choose Word (.docx) or PDF per person.
      </Typography>
      <Button variant="contained" color="primary" disabled={generating} onClick={onGenerate}>
        {generating ? 'Generating…' : docs.length ? 'Regenerate documents' : 'Generate documents'}
      </Button>
      <Stack spacing={1} sx={{ mt: 1.75 }}>
        {docs.map((d) => (
          <Box
            key={d.personId}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              px: 1.5,
              py: 1.25,
              bgcolor: '#FCFBF8',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1.5,
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography>{d.personName}</Typography>
            <Typography sx={{ fontWeight: 700 }}>₱{fmt(d.total)}</Typography>
            <Stack direction="row" spacing={2}>
              <a href={d.docxUrl} download={`${d.filenameBase}.docx`} style={{ color: '#0E6E5F', fontWeight: 700, fontSize: 12.5, textDecoration: 'none' }}>
                Download .docx
              </a>
              <a href={d.pdfUrl} download={`${d.filenameBase}.pdf`} style={{ color: '#0E6E5F', fontWeight: 700, fontSize: 12.5, textDecoration: 'none' }}>
                Download PDF
              </a>
            </Stack>
          </Box>
        ))}
      </Stack>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
        Files are generated entirely in your browser — nothing is uploaded anywhere.
      </Typography>
    </Paper>
  );
}
