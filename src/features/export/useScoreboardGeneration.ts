import { useCallback, useEffect, useRef, useState } from 'react';

import { buildGenerationAssets } from '../assets/generationAssets';
import type { ContestData } from '../contest/contestTypes';
import { toRenderConfig, type DesignSettings } from '../design/designSettings';
import { startScoreboardGeneration, type ScoreboardGenerationController } from './scoreboardGenerationClient';

/**
 * One finished scoreboard image.
 */
export interface GeneratedImage {
  fileName: string;
  /** An object URL for downloading the full-size PNG. */
  url: string;
  /** An object URL for the small image shown in the gallery. */
  thumbnailUrl: string;
  voterIndex: number;
}

/**
 * The finished ZIP archive.
 */
export interface GeneratedArchive {
  fileName: string;
  /** An object URL for downloading the ZIP. */
  url: string;
}

/**
 * The state of a generation run as the UI sees it.
 */
export interface ScoreboardGenerationState {
  archive: GeneratedArchive | null;
  completed: number;
  error: string | null;
  images: GeneratedImage[];
  status: 'idle' | 'running' | 'done';
  total: number;
}

const IDLE_STATE: ScoreboardGenerationState = {
  archive: null,
  completed: 0,
  error: null,
  images: [],
  status: 'idle',
  total: 0,
};

/**
 * Runs scoreboard generation and exposes its progress, images and ZIP.
 *
 * Images appear as they are rendered; the ZIP is built once all of them are done. Results live only as long as the
 * component using this hook, so they can never be out of date with respect to the settings.
 *
 * @param contest The contest in its final voting order.
 * @param design The design settings to render with.
 * @returns The current state together with `start` and `cancel` actions.
 */
export function useScoreboardGeneration(contest: ContestData, design: DesignSettings) {
  const [state, setState] = useState<ScoreboardGenerationState>(IDLE_STATE);
  const controllerRef = useRef<ScoreboardGenerationController | null>(null);
  const urlsRef = useRef<string[]>([]);

  const releaseUrls = useCallback(() => {
    for (const url of urlsRef.current) {
      URL.revokeObjectURL(url);
    }

    urlsRef.current = [];
  }, []);

  const cancel = useCallback(() => {
    controllerRef.current?.cancel();
    controllerRef.current = null;
    releaseUrls();
    setState(IDLE_STATE);
  }, [releaseUrls]);

  const start = useCallback(async () => {
    controllerRef.current?.cancel();
    releaseUrls();
    setState({ ...IDLE_STATE, status: 'running', total: contest.voterNames.length });

    let assets;

    try {
      assets = await buildGenerationAssets({
        baseFontFile: design.baseFontFile,
        customFlagFiles: design.customFlagFiles,
        pointsFontFile: design.pointsFontFile,
      });
    } catch (error) {
      setState({ ...IDLE_STATE, error: error instanceof Error ? error.message : 'Unable to read the uploaded files.' });
      return;
    }

    const track = (blob: Blob): string => {
      const url = URL.createObjectURL(blob);

      urlsRef.current.push(url);
      return url;
    };

    controllerRef.current = startScoreboardGeneration(contest, assets, toRenderConfig(design), {
      onError: (message) => {
        controllerRef.current = null;
        releaseUrls();
        setState({ ...IDLE_STATE, error: message });
      },
      onImage: (fileName, png, thumbnail, voterIndex) => {
        const url = track(new Blob([png as BlobPart], { type: 'image/png' }));
        const thumbnailUrl = track(new Blob([thumbnail as BlobPart], { type: 'image/jpeg' }));

        setState((current) => ({
          ...current,
          images: [...current.images, { fileName, thumbnailUrl, url, voterIndex }],
        }));
      },
      onProgress: (completed, total) => {
        setState((current) => ({ ...current, completed, total }));
      },
      onSuccess: (archiveBytes, zipFileName) => {
        const url = track(new Blob([archiveBytes as BlobPart], { type: 'application/zip' }));

        controllerRef.current = null;
        setState((current) => ({ ...current, archive: { fileName: zipFileName, url }, status: 'done' }));
      },
    });
  }, [contest, design, releaseUrls]);

  // Stop any run and free its images when the page is left.
  useEffect(() => {
    return () => {
      controllerRef.current?.cancel();
      releaseUrls();
    };
  }, [releaseUrls]);

  return { cancel, start, state };
}
