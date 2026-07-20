import { useState } from 'react';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import {
  Alert,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Button,
} from '@mui/material';
import { DEFAULT_MODEL, useSettings } from '../../state/SettingsContext';

export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { apiKey, setApiKey, model, setModel, extractionMethod, setExtractionMethod } = useSettings();
  const [showKey, setShowKey] = useState(false);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Settings</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 0.5 }}>
          <Alert severity="info" sx={{ fontSize: 13 }}>
            Your API key is stored only in this browser (localStorage) and is sent only directly from this browser
            to Anthropic when you use AI extraction — it is never bundled with this app or sent anywhere else. If
            you share this project, each person enters their own key here. Get a key at{' '}
            <Link href="https://console.anthropic.com" target="_blank" rel="noreferrer">
              console.anthropic.com
            </Link>
            . Note: when using AI extraction, your statement screenshots are sent to Anthropic to be read.
          </Alert>

          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={extractionMethod}
            onChange={(_, v) => v && setExtractionMethod(v)}
          >
            <ToggleButton value="ai">AI (Claude)</ToggleButton>
            <ToggleButton value="ocr">Local OCR (Tesseract)</ToggleButton>
          </ToggleButtonGroup>

          <TextField
            label="Anthropic API key"
            size="small"
            fullWidth
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-ant-..."
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setShowKey((s) => !s)} edge="end">
                      {showKey ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <TextField
            label="Model"
            size="small"
            fullWidth
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder={DEFAULT_MODEL}
            helperText="Vision-capable Claude model id. Change this if the default is ever retired."
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Done</Button>
      </DialogActions>
    </Dialog>
  );
}
