import { Box, Stack, Typography } from '@mui/material';

export function PanelHeading({ num, title }: { num: number; title: string }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
      <Box
        sx={{
          width: 20,
          height: 20,
          borderRadius: '5px',
          bgcolor: 'text.primary',
          color: '#fff',
          fontSize: 11,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {num}
      </Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, fontSize: 15 }}>
        {title}
      </Typography>
    </Stack>
  );
}
