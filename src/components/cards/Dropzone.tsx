import { useRef, useState } from 'react';
import { Box } from '@mui/material';

export function Dropzone({ onFiles }: { onFiles: (files: FileList | File[]) => void }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <Box
      onClick={() => inputRef.current?.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        onFiles(e.dataTransfer.files);
      }}
      sx={{
        border: '1.5px dashed',
        borderColor: dragging ? 'primary.main' : 'divider',
        borderRadius: 2,
        p: 2,
        textAlign: 'center',
        fontSize: 12.5,
        color: dragging ? 'primary.dark' : 'text.secondary',
        cursor: 'pointer',
        bgcolor: dragging ? '#EAF3F0' : '#fff',
      }}
    >
      Click or drag SOA screenshot(s) here (PNG/JPG)
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => e.target.files && onFiles(e.target.files)}
      />
    </Box>
  );
}
