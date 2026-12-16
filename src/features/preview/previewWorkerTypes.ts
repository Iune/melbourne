import type { GenerationAssets } from '../assets/generationAssets';
import type { ContestData } from '../contest/contestTypes';
import type { ScoreboardRenderConfig } from '../render/scoreboardRenderer';

/**
 * Hands the preview worker the fonts and flags uploaded by the user. Sent before any render that depends on them.
 */
export interface PreviewAssetsMessage {
  assets: GenerationAssets;
  type: 'assets';
}

/**
 * Asks the preview worker to render one scoreboard.
 */
export interface PreviewRenderMessage {
  config: ScoreboardRenderConfig;
  contest: ContestData;
  /** Identifies the request so the UI can ignore results that are no longer the latest. */
  id: number;
  type: 'render';
  /** The zero-based voter whose standings are shown. */
  voterIndex: number;
}

/** Any message the UI thread sends to the preview worker. */
export type PreviewWorkerRequest = PreviewAssetsMessage | PreviewRenderMessage;

/**
 * Reports a finished preview render.
 */
export interface PreviewRenderedMessage {
  id: number;
  png: Uint8Array;
  type: 'rendered';
}

/**
 * Reports that a preview render failed.
 */
export interface PreviewErrorMessage {
  id: number;
  message: string;
  type: 'error';
}

/** Any message the preview worker sends back to the UI thread. */
export type PreviewWorkerResponse = PreviewErrorMessage | PreviewRenderedMessage;
