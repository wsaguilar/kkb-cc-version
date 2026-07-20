import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    background: {
      default: '#F6F5F1',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#0B1220',
      secondary: '#6B6558',
    },
    primary: {
      main: '#0E6E5F',
      dark: '#0A4F45',
      contrastText: '#FFFFFF',
    },
    warning: {
      main: '#C98A2C',
    },
    error: {
      main: '#B23B3B',
    },
    divider: '#E4E1D8',
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    fontFamily:
      '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 7,
          '&:hover': {
            opacity: 0.88,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          fontWeight: 600,
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          border: '1px solid #E4E1D8',
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          padding: '6px 8px',
          fontSize: '0.8rem',
        },
        head: {
          fontSize: '0.7rem',
          textTransform: 'uppercase',
          letterSpacing: '0.03em',
          color: '#6B6558',
          fontWeight: 700,
        },
      },
    },
  },
});
