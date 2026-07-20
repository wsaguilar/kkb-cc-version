import { useState } from 'react';
import { Box, Button, Chip, Paper, Stack, TextField, Typography } from '@mui/material';
import { useBillSplitter } from '../../state/BillSplitterContext';
import { PanelHeading } from '../common/PanelHeading';

export function PeopleSection() {
  const { people, addPerson, removePerson } = useBillSplitter();
  const [name, setName] = useState('');

  const submit = () => {
    addPerson(name);
    setName('');
  };

  return (
    <Paper sx={{ p: 3, mb: 2.5 }} elevation={0}>
      <PanelHeading num={1} title="Who are you splitting with?" />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        "Me" is always included. Add anyone else you regularly split charges with — you'll set their % per
        transaction later.
      </Typography>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <TextField
          label="Person's name"
          placeholder="e.g. Tito Val"
          size="small"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
        />
        <Button variant="contained" color="inherit" sx={{ bgcolor: 'text.primary', color: '#fff' }} onClick={submit}>
          Add person
        </Button>
      </Stack>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
        <Chip label="Me" sx={{ bgcolor: '#0B1220', color: '#fff' }} />
        {people.map((p) => (
          <Chip
            key={p.id}
            label={p.name}
            onDelete={() => removePerson(p.id)}
            sx={{ bgcolor: p.color, color: '#fff', '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.8)' } }}
          />
        ))}
      </Box>
    </Paper>
  );
}
