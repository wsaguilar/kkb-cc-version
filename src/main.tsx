import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import App from './App.tsx';
import { BillSplitterProvider } from './state/BillSplitterContext.tsx';
import { SettingsProvider } from './state/SettingsContext.tsx';
import { theme } from './theme';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SettingsProvider>
        <BillSplitterProvider>
          <App />
        </BillSplitterProvider>
      </SettingsProvider>
    </ThemeProvider>
  </StrictMode>,
);
