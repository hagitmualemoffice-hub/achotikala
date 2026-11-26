import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadWhatsappImage } from './whatsappShare';

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
describe('WhatsApp event image', () => {
  it('returns the actual event image for sharing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(['image'], { type: 'image/webp' }) }));
    const file = await loadWhatsappImage('/event.webp', new AbortController().signal);
    expect(file?.type).toBe('image/webp');
    expect(file?.name).toBe('event.webp');
  });
  it('allows text sharing when image loading is cancelled', async () => {
    const controller = new AbortController();
    vi.stubGlobal('fetch', vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new Error('aborted')));
    })));
    const result = loadWhatsappImage('/event.webp', controller.signal);
    controller.abort();
    expect(await result).toBeNull();
  });
  it('includes the selected Achoti Kalah logo above the uncropped event cover', async () => {
    const cover = { width: 1000, height: 800, close: vi.fn() };
    const logo = { width: 400, height: 200, close: vi.fn() };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: async () => new Blob(['image'], { type: 'image/webp' }) }));
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValueOnce(cover).mockResolvedValueOnce(logo));
    const context = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn() };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => callback(new Blob(['composed'], { type: 'image/webp' })));
    const file = await loadWhatsappImage('/event.webp', new AbortController().signal, '/achoti-kala.webp');
    expect(fetch).toHaveBeenNthCalledWith(2, '/achoti-kala.webp', expect.objectContaining({ signal: expect.any(AbortSignal) }));
    expect(context.drawImage).toHaveBeenNthCalledWith(1, logo, 380, 35, 240, 120);
    expect(context.drawImage).toHaveBeenNthCalledWith(2, cover, 0, 190, 1000, 800);
    expect(file?.name).toBe('event.webp');
    expect(cover.close).toHaveBeenCalled();
    expect(logo.close).toHaveBeenCalled();
  });
  it('does not silently share an unbranded image when the selected logo fails to load', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, blob: async () => new Blob(['image'], { type: 'image/webp' }) }).mockResolvedValueOnce({ ok: false }));
    expect(await loadWhatsappImage('/event.webp', new AbortController().signal, '/logo.webp')).toBeNull();
  });
});