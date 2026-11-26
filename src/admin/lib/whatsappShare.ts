export async function loadWhatsappImage(url: string, signal: AbortSignal, logoUrl?: string): Promise<File | null> {
  if (!url) return null;
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) return null;
    if (logoUrl) {
      const logoResponse = await fetch(logoUrl, { signal });
      if (!logoResponse.ok) return null;
      const logoBlob = await logoResponse.blob();
      if (!logoBlob.type.startsWith('image/')) return null;
      const cover = await createImageBitmap(blob);
      try {
        const logo = await createImageBitmap(logoBlob);
        try {
          if (signal.aborted) return null;
          const width = Math.min(1600, cover.width);
          const coverHeight = Math.round(cover.height * width / cover.width);
          const padding = Math.round(width * 0.035);
          const logoScale = Math.min(width * 0.28 / logo.width, width * 0.12 / logo.height);
          const logoWidth = Math.round(logo.width * logoScale);
          const logoHeight = Math.round(logo.height * logoScale);
          const headerHeight = logoHeight + padding * 2;
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = headerHeight + coverHeight;
          const context = canvas.getContext('2d');
          if (!context) return null;
          // The exported image uses the same semantic surface as the email preview.
          context.fillStyle = `hsl(${getComputedStyle(document.documentElement).getPropertyValue('--background').trim()})`;
          context.fillRect(0, 0, width, canvas.height);
          context.drawImage(logo, (width - logoWidth) / 2, padding, logoWidth, logoHeight);
          context.drawImage(cover, 0, headerHeight, width, coverHeight);
          const composed = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.86));
          if (!composed || signal.aborted) return null;
          return new File([composed], 'event.webp', { type: 'image/webp' });
        } finally { logo.close(); }
      } finally { cover.close(); }
    }
    return new File([blob], `event.${blob.type.split('/')[1] || 'webp'}`, { type: blob.type });
  } catch { return null; }
}