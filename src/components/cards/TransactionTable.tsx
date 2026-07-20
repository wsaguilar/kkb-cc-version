import CloseIcon from '@mui/icons-material/Close';
import {
  IconButton,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useBillSplitter } from '../../state/BillSplitterContext';
import type { CardData } from '../../state/types';
import { percentOptions } from '../../utils/format';

export function TransactionTable({ card }: { card: CardData }) {
  const { people, meShareFor, updateTransaction, setSplit, removeRow } = useBillSplitter();
  const options = percentOptions();

  return (
    <TableContainer sx={{ mt: 1.5 }}>
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell sx={{ width: 90 }}>Date</TableCell>
            <TableCell>Description</TableCell>
            <TableCell sx={{ width: 100 }}>Amount</TableCell>
            {people.map((p) => (
              <TableCell key={p.id} sx={{ width: 80 }}>
                {p.name} %
              </TableCell>
            ))}
            <TableCell sx={{ width: 70 }}>Me</TableCell>
            <TableCell sx={{ width: 36 }} />
          </TableRow>
        </TableHead>
        <TableBody>
          {card.transactions.map((tx) => {
            const meShare = meShareFor(tx);
            return (
              <TableRow key={tx.id}>
                <TableCell>
                  <TextField
                    variant="standard"
                    value={tx.date}
                    onChange={(e) => updateTransaction(card.id, tx.id, { date: e.target.value })}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    variant="standard"
                    fullWidth
                    value={tx.description}
                    onChange={(e) => updateTransaction(card.id, tx.id, { description: e.target.value })}
                  />
                </TableCell>
                <TableCell>
                  <TextField
                    variant="standard"
                    type="number"
                    value={tx.amount}
                    onChange={(e) => updateTransaction(card.id, tx.id, { amount: parseFloat(e.target.value) || 0 })}
                  />
                </TableCell>
                {people.map((p) => (
                  <TableCell key={p.id}>
                    <Select
                      variant="standard"
                      value={tx.splits[p.id] || 0}
                      onChange={(e) => setSplit(card.id, tx.id, p.id, Number(e.target.value))}
                    >
                      {options.map((v) => (
                        <MenuItem key={v} value={v}>
                          {v}%
                        </MenuItem>
                      ))}
                    </Select>
                  </TableCell>
                ))}
                <TableCell>
                  <Typography
                    variant="caption"
                    sx={{ color: 'primary.dark', fontWeight: 700, bgcolor: '#EAF3F0', px: 0.75, py: 0.25, borderRadius: 1 }}
                  >
                    {meShare}%
                  </Typography>
                </TableCell>
                <TableCell>
                  <IconButton size="small" color="error" onClick={() => removeRow(card.id, tx.id)}>
                    <CloseIcon fontSize="inherit" />
                  </IconButton>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
