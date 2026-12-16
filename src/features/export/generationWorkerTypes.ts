import type { GenerationAssets } from '../assets/generationAssets';
import type { ContestData } from '../contest/contestTypes';
import type { ScoreboardRenderConfig } from '../render/scoreboardRenderer';

/**
 * Represents a scoreboard export job sent from the UI thread to the generation worker.
 */
export interface ScoreboardGenerationRequest {
  contest: ContestData;
  generationAssets: GenerationAssets;
  renderConfig: ScoreboardRenderConfig;
}

/**
 * Represents an incremental progress update emitted by the generation worker.
 */
export interface ScoreboardGenerationProgressMessage {
  completed: number;
  total: number;
  type: 'progress';
}

/**
 * Represents one finished scoreboard image, sent as soon as it is rendered so the UI can show it right away.
 */
export interface ScoreboardGenerationImageMessage {
  fileName: string;
  png: Uint8Array;
  /** A small JPEG version of the scoreboard for the gallery. */
  thumbnail: Uint8Array;
  type: 'image';
  /** The zero-based position of the voter this scoreboard shows. */
  voterIndex: number;
}

/**
 * Represents a successful generation result emitted by the worker.
 */
export interface ScoreboardGenerationSuccessMessage {
  archiveBytes: Uint8Array;
  type: 'success';
  zipFileName: string;
}

/**
 * Represents a generation failure emitted by the worker.
 */
export interface ScoreboardGenerationErrorMessage {
  message: string;
  type: 'error';
}

/**
 * Represents any typed message posted from the generation worker back to the UI thread.
 */
export type ScoreboardGenerationWorkerMessage =
  | ScoreboardGenerationErrorMessage
  | ScoreboardGenerationImageMessage
  | ScoreboardGenerationProgressMessage
  | ScoreboardGenerationSuccessMessage;
