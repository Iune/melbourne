import { useEffect, useMemo, useRef, useState } from 'react';

import { buildGenerationAssets } from '../assets/generationAssets';
import type { ContestData } from '../contest/contestTypes';
import { toPreviewRenderConfig, type DesignSettings } from '../design/designSettings';
import type { PreviewWorkerRequest, PreviewWorkerResponse } from './previewWorkerTypes';

const RENDER_DEBOUNCE_MS = 250;
/** Preview resolution multiplier; exports use 2.5, so previews render about 2.8x fewer pixels. */
const PREVIEW_SCALING_RATIO = 1.5;

/**
 * The current state of the live preview.
 */
export interface ScoreboardPreview {
  /** A message when the latest render failed, otherwise `null`. */
  error: string | null;
  /** `true` while a render for the latest settings is pending or running. */
  isRendering: boolean;
  /** An object URL for the latest rendered PNG, or `null` before the first render finishes. */
  url: string | null;
}

/**
 * Keeps a preview image of one scoreboard up to date as the design settings change.
 *
 * A single worker lives for as long as the hook is mounted. Setting changes are debounced, and only the latest
 * request's result is ever shown, so quickly dragging a color never leaves an old image on screen.
 *
 * @param contest The contest, already in its final voting order.
 * @param design The design settings chosen so far.
 * @param voterIndex The zero-based voter whose standings should be shown.
 * @param enabled Whether to render at all, for example `false` while flag references are invalid.
 * @returns The latest preview image URL together with its loading and error state.
 */
export function useScoreboardPreview(
  contest: ContestData,
  design: DesignSettings,
  voterIndex: number,
  enabled: boolean,
): ScoreboardPreview {
  const workerRef = useRef<Worker | null>(null);
  const latestRequestId = useRef(0);
  const urlRef = useRef<string | null>(null);
  const [assetsVersion, setAssetsVersion] = useState(0);
  const [preview, setPreview] = useState<ScoreboardPreview>({ error: null, isRendering: false, url: null });

  const { baseFontFile, customFlagFiles, pointsFontFile } = design;
  const renderConfig = useMemo(
    () => ({ ...toPreviewRenderConfig(design), scalingRatio: PREVIEW_SCALING_RATIO }),
    [design],
  );

  // One worker for the lifetime of the preview.
  useEffect(() => {
    const worker = new Worker(new URL('./scoreboardPreviewWorker.ts', import.meta.url), { type: 'module' });

    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<PreviewWorkerResponse>) => {
      const response = event.data;

      if (response.id !== latestRequestId.current) {
        return;
      }

      if (response.type === 'error') {
        setPreview((current) => ({ ...current, error: response.message, isRendering: false }));
        return;
      }

      const nextUrl = URL.createObjectURL(new Blob([response.png as BlobPart], { type: 'image/png' }));

      if (urlRef.current !== null) {
        URL.revokeObjectURL(urlRef.current);
      }

      urlRef.current = nextUrl;
      setPreview({ error: null, isRendering: false, url: nextUrl });
    };

    return () => {
      worker.terminate();
      workerRef.current = null;

      if (urlRef.current !== null) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, []);

  // Send uploaded fonts and flags whenever they change.
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let isStale = false;

    void buildGenerationAssets({ baseFontFile, customFlagFiles, pointsFontFile })
      .then((assets) => {
        if (!isStale) {
          const message: PreviewWorkerRequest = { assets, type: 'assets' };

          workerRef.current?.postMessage(message);
          setAssetsVersion((version) => version + 1);
        }
      })
      .catch((error: unknown) => {
        if (!isStale) {
          setPreview((current) => ({
            ...current,
            error: error instanceof Error ? error.message : 'Unable to read the uploaded files.',
            isRendering: false,
          }));
        }
      });

    return () => {
      isStale = true;
    };
  }, [baseFontFile, customFlagFiles, enabled, pointsFontFile]);

  // Ask for a render shortly after the settings stop changing.
  useEffect(() => {
    if (!enabled || assetsVersion === 0) {
      return;
    }

    const timer = setTimeout(() => {
      latestRequestId.current += 1;
      setPreview((current) => ({ ...current, isRendering: true }));

      const message: PreviewWorkerRequest = {
        config: renderConfig,
        contest,
        id: latestRequestId.current,
        type: 'render',
        voterIndex,
      };

      workerRef.current?.postMessage(message);
    }, RENDER_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [assetsVersion, contest, enabled, renderConfig, voterIndex]);

  return preview;
}
