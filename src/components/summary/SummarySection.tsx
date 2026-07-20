import { Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { useBillSplitter } from '../../state/BillSplitterContext';
import { fmt } from '../../utils/format';
import { PanelHeading } from '../common/PanelHeading';

export function SummarySection() {
  const { cards, computeSummary } = useBillSplitter();

  const { allPeople, perPersonPerCard, perPersonTotal } = computeSummary();
  const grand = allPeople.reduce((s, p) => s + perPersonTotal[p.id], 0);

  return (
    <Paper sx={{ p: 3, mb: 2.5 }} elevation={0}>
      <PanelHeading num={4} title="Summary" />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Per-card subtotal and grand total for each person, computed live as you edit splits above.
      </Typography>
      {!cards.length ? (
        <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
          Add a card and some transactions to see totals.
        </Typography>
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ textAlign: 'left' }}>Person</TableCell>
                {cards.map((c) => (
                  <TableCell key={c.id} align="right">
                    {c.name}
                  </TableCell>
                ))}
                <TableCell align="right">Grand total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {allPeople.map((p) => (
                <TableRow key={p.id}>
                  <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                  {cards.map((c) => (
                    <TableCell key={c.id} align="right">
                      ₱{fmt(perPersonPerCard[p.id][c.id])}
                    </TableCell>
                  ))}
                  <TableCell align="right" sx={{ fontWeight: 700 }}>
                    ₱{fmt(perPersonTotal[p.id])}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableCell sx={{ fontWeight: 800, borderTop: '2px solid', borderColor: 'text.primary' }}>
                  All combined
                </TableCell>
                {cards.map((c) => {
                  const cardSum = allPeople.reduce((s, p) => s + perPersonPerCard[p.id][c.id], 0);
                  return (
                    <TableCell key={c.id} align="right" sx={{ fontWeight: 800, borderTop: '2px solid', borderColor: 'text.primary' }}>
                      ₱{fmt(cardSum)}
                    </TableCell>
                  );
                })}
                <TableCell align="right" sx={{ fontWeight: 800, borderTop: '2px solid', borderColor: 'text.primary' }}>
                  ₱{fmt(grand)}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  );
}
