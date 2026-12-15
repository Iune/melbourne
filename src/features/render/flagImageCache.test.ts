import { describe, expect, it, vi } from 'vitest';

import { FlagImageCache, type ResizedFlagImage } from './flagImageCache';

/**
 * Creates a fake resized flag whose image records whether it was deleted.
 */
function createFakeFlag(): { deleteMock: ReturnType<typeof vi.fn>; flag: ResizedFlagImage } {
  const deleteMock = vi.fn();

  return {
    deleteMock,
    flag: { height: 13, image: { delete: deleteMock } as never, width: 50 },
  };
}

describe('FlagImageCache', () => {
  it('creates a flag once and reuses it for later requests', async () => {
    const cache = new FlagImageCache();
    const { flag } = createFakeFlag();
    const create = vi.fn(async () => flag);

    const first = await cache.getOrCreate('2.5:World/is.png', create);
    const second = await cache.getOrCreate('2.5:World/is.png', create);

    expect(first).toBe(flag);
    expect(second).toBe(flag);
    expect(create).toHaveBeenCalledTimes(1);
    expect(cache.size).toBe(1);
  });

  it('shares one creation between concurrent requests for the same key', async () => {
    const cache = new FlagImageCache();
    const { flag } = createFakeFlag();
    const create = vi.fn(async () => flag);

    const results = await Promise.all([
      cache.getOrCreate('2.5:World/is.png', create),
      cache.getOrCreate('2.5:World/is.png', create),
    ]);

    expect(results[0]).toBe(results[1]);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('keeps separate entries for different keys', async () => {
    const cache = new FlagImageCache();

    const first = await cache.getOrCreate('2.5:World/is.png', async () => createFakeFlag().flag);
    const second = await cache.getOrCreate('2.5:World/se.png', async () => createFakeFlag().flag);
    const otherScale = await cache.getOrCreate('3:World/is.png', async () => createFakeFlag().flag);

    expect(first).not.toBe(second);
    expect(first).not.toBe(otherScale);
    expect(cache.size).toBe(3);
  });

  it('does not keep a failed creation, so the next request retries', async () => {
    const cache = new FlagImageCache();
    const { flag } = createFakeFlag();
    const create = vi.fn<() => Promise<ResizedFlagImage>>().mockRejectedValueOnce(new Error('boom'));

    create.mockResolvedValueOnce(flag);

    await expect(cache.getOrCreate('2.5:World/is.png', create)).rejects.toThrow('boom');
    await expect(cache.getOrCreate('2.5:World/is.png', create)).resolves.toBe(flag);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('deletes every cached image and empties the cache on dispose', async () => {
    const cache = new FlagImageCache();
    const first = createFakeFlag();
    const second = createFakeFlag();

    await cache.getOrCreate('a', async () => first.flag);
    await cache.getOrCreate('b', async () => second.flag);
    await cache.dispose();

    expect(first.deleteMock).toHaveBeenCalledTimes(1);
    expect(second.deleteMock).toHaveBeenCalledTimes(1);
    expect(cache.size).toBe(0);
  });

  it('waits for flags that are still loading before deleting them on dispose', async () => {
    const cache = new FlagImageCache();
    const { deleteMock, flag } = createFakeFlag();
    let resolveFlag: (value: ResizedFlagImage) => void = () => undefined;

    void cache.getOrCreate(
      'a',
      () =>
        new Promise<ResizedFlagImage>((resolve) => {
          resolveFlag = resolve;
        }),
    );

    const disposal = cache.dispose();

    resolveFlag(flag);
    await disposal;

    expect(deleteMock).toHaveBeenCalledTimes(1);
  });

  it('ignores flags that failed to load when disposing', async () => {
    const cache = new FlagImageCache();
    const failing = cache.getOrCreate('a', async () => {
      throw new Error('boom');
    });

    await expect(failing).rejects.toThrow('boom');
    await expect(cache.dispose()).resolves.toBeUndefined();
  });
});
