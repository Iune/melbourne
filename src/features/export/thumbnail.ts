const THUMBNAIL_WIDTH = 640;
const THUMBNAIL_QUALITY = 0.85;

/**
 * Shrinks a rendered scoreboard PNG to a small JPEG for the gallery.
 *
 * Runs in the generation worker so the gallery never has to decode and scale full-size images on the UI thread.
 *
 * @param png The full-size scoreboard PNG.
 * @returns The thumbnail's JPEG bytes, about {@link THUMBNAIL_WIDTH} pixels wide.
 */
export async function createThumbnail(png: Uint8Array): Promise<Uint8Array> {
  const bitmap = await createImageBitmap(new Blob([png as BlobPart], { type: 'image/png' }));

  try {
    const width = Math.min(THUMBNAIL_WIDTH, bitmap.width);
    const height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width));
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext('2d');

    if (context === null) {
      throw new Error('Unable to create a thumbnail.');
    }

    context.drawImage(bitmap, 0, 0, width, height);

    const blob = await canvas.convertToBlob({ quality: THUMBNAIL_QUALITY, type: 'image/jpeg' });

    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    bitmap.close();
  }
}
