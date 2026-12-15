/// <reference lib="webworker" />

import type { GenerationAssets } from '../assets/generationAssets';
import { buildRankedContest } from '../contest/contestResults';
import { FlagImageCache } from '../render/flagImageCache';
import { renderScoreboardPng } from '../render/scoreboardRenderer';
import type { PreviewRenderMessage, PreviewWorkerRequest, PreviewWorkerResponse } from './previewWorkerTypes';

let assets: GenerationAssets = { customBaseFont: null, customFlags: {}, customPointsFont: null };
let pendingAssets: GenerationAssets | null = null;
let flagCache = new FlagImageCache();
let pendingRender: PreviewRenderMessage | null = null;
let isRendering = false;

/**
 * Posts a typed response back to the UI thread.
 *
 * @param message The response to deliver.
 */
function respond(message: PreviewWorkerResponse): void {
  self.postMessage(message);
}

/**
 * Renders queued requests one at a time, always taking the newest.
 *
 * Requests that arrive while a render is running replace each other, so the worker never spends time on a result the
 * user has already moved past. New assets are applied between renders, which also starts a fresh flag cache because
 * custom flags may have changed.
 */
async function drainRenderQueue(): Promise<void> {
  if (isRendering) {
    return;
  }

  isRendering = true;

  try {
    while (pendingRender !== null) {
      const request = pendingRender;

      pendingRender = null;

      if (pendingAssets !== null) {
        const previousCache = flagCache;

        assets = pendingAssets;
        pendingAssets = null;
        flagCache = new FlagImageCache();
        await previousCache.dispose();
      }

      try {
        const png = await renderScoreboardPng(
          buildRankedContest(request.contest),
          request.config,
          request.voterIndex,
          assets,
          flagCache,
        );

        respond({ id: request.id, png, type: 'rendered' });
      } catch (error) {
        respond({
          id: request.id,
          message: error instanceof Error ? error.message : 'Unable to render the preview.',
          type: 'error',
        });
      }
    }
  } finally {
    isRendering = false;
  }
}

self.onmessage = (event: MessageEvent<PreviewWorkerRequest>) => {
  if (event.data.type === 'assets') {
    pendingAssets = event.data.assets;
    return;
  }

  pendingRender = event.data;
  void drainRenderQueue();
};
