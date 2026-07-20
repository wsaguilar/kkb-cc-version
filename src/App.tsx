import { useState } from 'react';
import SettingsIcon from '@mui/icons-material/Settings';
import { Box, Container, IconButton, Stack, Typography } from '@mui/material';
import { CardsSection } from './components/cards/CardsSection';
import { GenerateSection } from './components/generate/GenerateSection';
import { PeopleSection } from './components/people/PeopleSection';
import { SettingsDialog } from './components/settings/SettingsDialog';
import { StepsIndicator } from './components/steps/StepsIndicator';
import { SummarySection } from './components/summary/SummarySection';

function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, sm: 4 }, pb: 10 }}>
      <Stack
        direction="row"
        sx={{
          justifyContent: 'space-between',
          alignItems: 'baseline',
          borderBottom: '2px solid',
          borderColor: 'text.primary',
          pb: 1.75,
          mb: 3.5,
        }}
      >
        <Typography variant="h5" sx={{ fontWeight: 700, letterSpacing: '-0.01em' }}>
          KKB: Kanya-kanyang Bayad
          <Box component="span" sx={{ color: 'primary.main' }}>
            .
          </Box>
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            Credit Card Version
          </Typography>
          <IconButton size="small" onClick={() => setSettingsOpen(true)} aria-label="Settings">
            <SettingsIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Stack>

      <StepsIndicator />
      <PeopleSection />
      <CardsSection onOpenSettings={() => setSettingsOpen(true)} />
      <SummarySection />
      <GenerateSection />

      <SettingsDialog open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </Container>
  );
}

export default App;
