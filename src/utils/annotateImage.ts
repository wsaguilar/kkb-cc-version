import type { Bbox } from '../state/types';

// Draws colored boxes (in percent-of-image coordinates) over an image and
// returns a new PNG data URL — used to highlight a person's line items on
// the original SOA screenshot before embedding it into their document.
export function annotateImage(dataUrl: string, boxes: Bbox[], color: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0);
      boxes.forEach((b) => {
        const x = (b.x / 100) * canvas.width;
        const y = (b.y / 100) * canvas.height;
        const w = (b.w / 100) * canvas.width;
        const h = (b.h / 100) * canvas.height;
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(2, canvas.width * 0.003);
        ctx.strokeRect(x, y, w, h);
      });
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
