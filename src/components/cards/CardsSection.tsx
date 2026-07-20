import { Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { useBillSplitter } from '../../state/BillSplitterContext';
import { PanelHeading } from '../common/PanelHeading';
import { CardBlock } from './CardBlock';

export function CardsSection({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { cards, addCard, statementTitle, setStatementTitle } = useBillSplitter();

  return (
    <Paper sx={{ p: 3, mb: 2.5 }} elevation={0}>
      <PanelHeading num={2} title="Credit cards & statement of account" />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Add a card, enter its due date, and upload a screenshot (or several) of the SOA transaction list. Then
        extract — using AI (Claude, needs your own API key in Settings) or local OCR (Tesseract, fully offline but
        less accurate). Choose the method in Settings.
      </Typography>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-end', flexWrap: 'wrap', mb: 1 }}>
        <TextField
          label="Statement title (shown on the docs)"
          placeholder="e.g. July 2026"
          size="small"
          value={statementTitle}
          onChange={(e) => setStatementTitle(e.target.value)}
        />
        <Button variant="contained" color="inherit" sx={{ bgcolor: 'text.primary', color: '#fff' }} onClick={addCard}>
          + Add credit card
        </Button>
      </Stack>
      {cards.length ? (
        cards.map((card) => <CardBlock key={card.id} card={card} onOpenSettings={onOpenSettings} />)
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
          No cards yet — click "Add credit card" above.
        </Typography>
      )}
    </Paper>
  );
}
