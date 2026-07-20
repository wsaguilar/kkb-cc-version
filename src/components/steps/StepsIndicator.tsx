import { Chip, Stack } from '@mui/material';

const STEPS = ['1 · People', '2 · Cards & statements', '3 · Review & split', '4 · Summary', '5 · Generate documents'];

export function StepsIndicator() {
  return (
    <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', mb: 3 }}>
      {STEPS.map((s) => (
        <Chip
          key={s}
          label={s}
          size="small"
          variant="outlined"
          sx={{
            borderColor: 'primary.main',
            color: 'primary.dark',
            backgroundColor: '#EAF3F0',
            fontWeight: 600,
          }}
        />
      ))}
    </Stack>
  );
}
