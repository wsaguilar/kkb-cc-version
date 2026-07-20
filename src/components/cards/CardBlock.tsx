import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Link,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useBillSplitter } from '../../state/BillSplitterContext';
import { useSettings } from '../../state/SettingsContext';
import type { CardData } from '../../state/types';
import { percentOptions } from '../../utils/format';
import { Dropzone } from './Dropzone';
import { TransactionTable } from './TransactionTable';

export function CardBlock({ card, onOpenSettings }: { card: CardData; onOpenSettings: () => void }) {
  const {
    people,
    updateCard,
    removeCard,
    handleFiles,
    removeImage,
    extractCard,
    addManualRow,
    applyDefaultsToAll,
    setDefaultSplit,
  } = useBillSplitter();
  const { apiKey, model, extractionMethod } = useSettings();
  const [extracting, setExtracting] = useState(false);
  const options = percentOptions();

  const onExtract = async () => {
    setExtracting(true);
    try {
      await extractCard(card.id, { method: extractionMethod, apiKey, model });
    } finally {
      setExtracting(false);
    }
  };

  return (
    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2, mt: 1.75, bgcolor: '#FCFBF8' }}>
      <Stack
        direction="row"
        sx={{ justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1, mb: 1.5 }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <TextField
            label="Card name"
            size="small"
            value={card.name}
            onChange={(e) => updateCard(card.id, { name: e.target.value })}
            sx={{ '& input': { fontWeight: 700 } }}
          />
          <TextField
            label="Due date"
            size="small"
            placeholder="e.g. Jul-28"
            value={card.dueDate}
            onChange={(e) => updateCard(card.id, { dueDate: e.target.value })}
            sx={{ maxWidth: 160 }}
          />
        </Stack>
        <Button size="small" color="error" variant="outlined" onClick={() => removeCard(card.id)}>
          Remove card
        </Button>
      </Stack>

      <Dropzone onFiles={(files) => handleFiles(card.id, files)} />

      {card.images.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mt: 1.25 }}>
          {card.images.map((img) => (
            <Box key={img.id} sx={{ position: 'relative', width: 64, height: 64, borderRadius: 1, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
              <Box component="img" src={img.dataUrl} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              <IconButton
                size="small"
                onClick={() => removeImage(card.id, img.id)}
                sx={{ position: 'absolute', top: 2, right: 2, bgcolor: 'rgba(0,0,0,.6)', color: '#fff', width: 16, height: 16, '&:hover': { bgcolor: 'rgba(0,0,0,.8)' } }}
              >
                ×
              </IconButton>
            </Box>
          ))}
        </Stack>
      )}

      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1.5 }}>
        <Button
          variant="contained"
          color="inherit"
          sx={{ bgcolor: 'text.primary', color: '#fff' }}
          disabled={extracting}
          onClick={onExtract}
        >
          {extracting ? 'Extracting…' : 'Extract transactions'}
        </Button>
        <Button variant="outlined" size="small" onClick={() => addManualRow(card.id)}>
          + Add row manually
        </Button>
        <Typography variant="caption" color="text.secondary">
          Using {extractionMethod === 'ai' ? 'AI (Claude)' : 'Local OCR (Tesseract)'} —{' '}
          <Link component="button" type="button" onClick={onOpenSettings} sx={{ fontSize: 'inherit' }}>
            change in Settings
          </Link>
        </Typography>
      </Stack>

      {card.status && (
        <Alert severity={card.status.type === 'ok' ? 'success' : (card.status.type as 'info' | 'error')} sx={{ mt: 1 }}>
          {card.status.msg}
        </Alert>
      )}

      {card.transactions.length > 0 ? (
        <>
          <TransactionTable card={card} />
          {people.length > 0 && (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                alignItems: 'center',
                flexWrap: 'wrap',
                mt: 1.25,
                pt: 1.25,
                borderTop: '1px dashed',
                borderColor: 'divider',
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                Quick apply default split to all rows:
              </Typography>
              {people.map((p) => (
                <Stack
                  key={p.id}
                  direction="row"
                  spacing={0.5}
                  sx={{ alignItems: 'center', bgcolor: '#fff', border: '1px solid', borderColor: 'divider', borderRadius: 1, px: 0.75, py: 0.25 }}
                >
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    {p.name}
                  </Typography>
                  <Select
                    variant="standard"
                    size="small"
                    value={card.defaultSplits[p.id] || 0}
                    onChange={(e) => setDefaultSplit(card.id, p.id, Number(e.target.value))}
                  >
                    {options.map((v) => (
                      <MenuItem key={v} value={v}>
                        {v}%
                      </MenuItem>
                    ))}
                  </Select>
                </Stack>
              ))}
              <Button size="small" variant="outlined" onClick={() => applyDefaultsToAll(card.id)}>
                Apply to all rows
              </Button>
            </Stack>
          )}
        </>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, fontStyle: 'italic' }}>
          No transactions yet for this card.
        </Typography>
      )}
    </Box>
  );
}
