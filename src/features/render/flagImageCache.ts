import type { Image } from 'canvaskit-wasm';

/**
 * Represents one flag that has already been decoded and resized to its scoreboard slot size.
 */
export interface ResizedFlagImage {
  /** The resized raster image, ready to be drawn onto any scoreboard canvas. */
  image: Image;
  height: number;
  width: number;
}

/**
 * Holds resized flag images for the duration of one export run.
 *
 * Every scoreboard in a run draws the same flags at the same size, so decoding and resizing a flag once and
 * reusing it for every later row and voter avoids repeating the most expensive part of flag rendering. The cache
 * owns the images it stores, so callers must call `dispose` when the run ends to free the underlying CanvasKit
 * memory.
 */
export class FlagImageCache {
  private readonly pendingImages = new Map<string, Promise<ResizedFlagImage>>();

  /**
   * Returns the cached flag for a key, creating and storing it on the first request.
   *
   * Concurrent requests for the same key share one creation so a flag is never decoded twice. A failed creation is
   * not kept, so a later request retries instead of replaying a stale error.
   *
   * @param key A string identifying the flag and every input that affects its resized pixels, such as the logical
   * flag reference and the scaling ratio.
   * @param create Builds the resized flag image when the key is not cached yet.
   * @returns The cached or newly created resized flag.
   */
  getOrCreate(key: string, create: () => Promise<ResizedFlagImage>): Promise<ResizedFlagImage> {
    const existingImage = this.pendingImages.get(key);

    if (existingImage !== undefined) {
      return existingImage;
    }

    const imagePromise = create();

    this.pendingImages.set(key, imagePromise);
    imagePromise.catch(() => {
      if (this.pendingImages.get(key) === imagePromise) {
        this.pendingImages.delete(key);
      }
    });

    return imagePromise;
  }

  /**
   * Returns how many flags are currently stored in the cache.
   *
   * @returns The number of distinct cached (or still-loading) flags.
   */
  get size(): number {
    return this.pendingImages.size;
  }

  /**
   * Frees every cached image and empties the cache.
   *
   * Flags that are still loading are awaited first so their images are released too. Flags that failed to load have
   * nothing to free.
   */
  async dispose(): Promise<void> {
    const pendingImages = [...this.pendingImages.values()];

    this.pendingImages.clear();

    const results = await Promise.allSettled(pendingImages);

    for (const result of results) {
      if (result.status === 'fulfilled') {
        result.value.image.delete();
      }
    }
  }
}
