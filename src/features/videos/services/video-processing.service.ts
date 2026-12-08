
import * as FileSystem from 'expo-file-system/legacy';

import type { Video } from '../types/video.types';

/**
 * Booth360 - Video Processing Service
 *
 * Coordina las operaciones de edición y exportación de videos.
 *
 * El procesamiento multimedia real se delega a un adaptador nativo.
 * Esto permite integrar FFmpeg u otro motor compatible sin acoplar
 * la lógica de la aplicación a una librería específica.
 */

export type VideoProcessingMode =
  | 'normal'
  | 'reverse'
  | 'boomerang';

export type VideoProcessingFilter =
  | 'none'
  | 'warm'
  | 'cool'
  | 'vintage'
  | 'mono'
  | 'bright';

export interface VideoProcessingOptions {
  speed: number;
  mode: VideoProcessingMode;
  filter: VideoProcessingFilter;

  musicEnabled: boolean;
  musicUri?: string;
  musicVolume?: number;

  originalAudioEnabled: boolean;
  originalAudioVolume?: number;

  text?: string;
  textColor?: string;
  textPosition?: 'top' | 'center' | 'bottom';

  watermarkEnabled: boolean;
  watermarkUri?: string;
  watermarkText?: string;

  outputWidth?: number;
  outputHeight?: number;
  outputFrameRate?: number;
  outputBitrate?: number;
}

export interface VideoProcessingProgress {
  jobId: string;
  progress: number;
  stage:
    | 'preparing'
    | 'processing'
    | 'finalizing'
    | 'completed'
    | 'failed'
    | 'cancelled';
  message: string;
  elapsedTime?: number;
  estimatedRemainingTime?: number;
}

export interface VideoProcessingResult {
  jobId: string;
  inputUri: string;
  outputUri: string;
  fileName: string;
  fileSize: number;
  duration: number;
  format: 'mp4';
  completedAt: string;
}

export interface VideoProcessingRequest {
  video: Video;
  options: VideoProcessingOptions;
}

export type VideoProcessingProgressCallback = (
  progress: VideoProcessingProgress,
) => void;

export interface VideoProcessingAdapter {
  /**
   * Ejecuta el procesamiento multimedia real.
   */
  process(
    inputUri: string,
    outputUri: string,
    options: VideoProcessingOptions,
    onProgress: (progress: number) => void,
  ): Promise<void>;

  /**
   * Cancela un trabajo en ejecución.
   */
  cancel?(jobId: string): Promise<void>;
}

export type VideoProcessingErrorCode =
  | 'ENGINE_NOT_AVAILABLE'
  | 'INVALID_INPUT'
  | 'INVALID_OPTIONS'
  | 'INPUT_NOT_FOUND'
  | 'OUTPUT_DIRECTORY_ERROR'
  | 'PROCESSING_FAILED'
  | 'PROCESSING_CANCELLED'
  | 'JOB_ALREADY_RUNNING';

export class VideoProcessingError extends Error {
  constructor(
    message: string,
    public readonly code: VideoProcessingErrorCode,
    public readonly originalError?: unknown,
  ) {
    super(message);
    this.name = 'VideoProcessingError';
  }
}

interface ProcessingJob {
  id: string;
  cancelled: boolean;
  startedAt: number;
}

const DEFAULT_OPTIONS: VideoProcessingOptions = {
  speed: 1,
  mode: 'normal',
  filter: 'none',

  musicEnabled: false,
  musicVolume: 0.5,

  originalAudioEnabled: true,
  originalAudioVolume: 1,

  watermarkEnabled: false,

  outputWidth: 1080,
  outputHeight: 1920,
  outputFrameRate: 30,
  outputBitrate: 8_000_000,
};

const OUTPUT_DIRECTORY = 'Booth360/processed/';

const MIN_SPEED = 0.25;
const MAX_SPEED = 4;

const clamp = (
  value: number,
  minimum: number,
  maximum: number,
): number => Math.min(Math.max(value, minimum), maximum);

const createJobId = (): string => {
  return `processing_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
};

const getFileName = (): string => {
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-');

  return `booth360_${timestamp}.mp4`;
};

class VideoProcessingService {
  private adapter: VideoProcessingAdapter | null = null;

  private activeJobs = new Map<string, ProcessingJob>();

  /**
   * Registra el motor nativo de procesamiento.
   */
  setAdapter(adapter: VideoProcessingAdapter): void {
    this.adapter = adapter;
  }

  /**
   * Indica si existe un motor de procesamiento configurado.
   */
  isAvailable(): boolean {
    return this.adapter !== null;
  }

  /**
   * Obtiene las opciones predeterminadas.
   */
  getDefaultOptions(): VideoProcessingOptions {
    return { ...DEFAULT_OPTIONS };
  }

  /**
   * Combina y valida las opciones de edición.
   */
  normalizeOptions(
    options: Partial<VideoProcessingOptions>,
  ): VideoProcessingOptions {
    const normalized: VideoProcessingOptions = {
      ...DEFAULT_OPTIONS,
      ...options,
    };

    if (
      !Number.isFinite(normalized.speed) ||
      normalized.speed < MIN_SPEED ||
      normalized.speed > MAX_SPEED
    ) {
      throw new VideoProcessingError(
        `La velocidad debe estar entre ${MIN_SPEED}x y ${MAX_SPEED}x.`,
        'INVALID_OPTIONS',
      );
    }

    if (
      normalized.musicVolume !== undefined &&
      (normalized.musicVolume < 0 ||
        normalized.musicVolume > 1)
    ) {
      throw new VideoProcessingError(
        'El volumen de la música debe estar entre 0 y 1.',
        'INVALID_OPTIONS',
      );
    }

    if (
      normalized.originalAudioVolume !== undefined &&
      (normalized.originalAudioVolume < 0 ||
        normalized.originalAudioVolume > 1)
    ) {
      throw new VideoProcessingError(
        'El volumen del audio original debe estar entre 0 y 1.',
        'INVALID_OPTIONS',
      );
    }

    if (
      normalized.musicEnabled &&
      !normalized.musicUri
    ) {
      throw new VideoProcessingError(
        'Debes seleccionar una pista musical.',
        'INVALID_OPTIONS',
      );
    }

    if (
      normalized.watermarkEnabled &&
      !normalized.watermarkUri &&
      !normalized.watermarkText
    ) {
      throw new VideoProcessingError(
        'Debes proporcionar una imagen o texto para la marca de agua.',
        'INVALID_OPTIONS',
      );
    }

    if (
      normalized.mode !== 'normal' &&
      normalized.mode !== 'reverse' &&
      normalized.mode !== 'boomerang'
    ) {
      throw new VideoProcessingError(
        'El modo de reproducción no es válido.',
        'INVALID_OPTIONS',
      );
    }

    return {
      ...normalized,
      speed: clamp(normalized.speed, MIN_SPEED, MAX_SPEED),
      musicVolume: clamp(
        normalized.musicVolume ?? 0.5,
        0,
        1,
      ),
      originalAudioVolume: clamp(
        normalized.originalAudioVolume ?? 1,
        0,
        1,
      ),
    };
  }

  /**
   * Prepara el directorio donde se guardarán los videos.
   */
  async initialize(): Promise<void> {
    const rootDirectory = FileSystem.documentDirectory;

    if (!rootDirectory) {
      throw new VideoProcessingError(
        'No se pudo acceder al almacenamiento local.',
        'OUTPUT_DIRECTORY_ERROR',
      );
    }

    const directory = `${rootDirectory}${OUTPUT_DIRECTORY}`;

    try {
      const directoryInfo =
        await FileSystem.getInfoAsync(directory);

      if (!directoryInfo.exists) {
        await FileSystem.makeDirectoryAsync(directory, {
          intermediates: true,
        });
      }
    } catch (error) {
      throw new VideoProcessingError(
        'No se pudo crear el directorio de procesamiento.',
        'OUTPUT_DIRECTORY_ERROR',
        error,
      );
    }
  }

  /**
   * Obtiene una URI de salida para el nuevo video.
   */
  private async createOutputUri(): Promise<string> {
    await this.initialize();

    const rootDirectory = FileSystem.documentDirectory;

    if (!rootDirectory) {
      throw new VideoProcessingError(
        'El almacenamiento local no está disponible.',
        'OUTPUT_DIRECTORY_ERROR',
      );
    }

    return `${rootDirectory}${OUTPUT_DIRECTORY}${getFileName()}`;
  }

  /**
   * Procesa un video utilizando el motor nativo configurado.
   */
  async process(
    request: VideoProcessingRequest,
    onProgress?: VideoProcessingProgressCallback,
  ): Promise<VideoProcessingResult> {
    if (!this.adapter) {
      throw new VideoProcessingError(
        'No hay un motor de procesamiento configurado. Conecta un adaptador nativo antes de editar videos.',
        'ENGINE_NOT_AVAILABLE',
      );
    }

    const inputUri =
      request.video.localUri || request.video.uri;

    if (!inputUri) {
      throw new VideoProcessingError(
        'El video de origen no tiene una URI válida.',
        'INVALID_INPUT',
      );
    }

    const inputInfo = await FileSystem.getInfoAsync(inputUri);

    if (!inputInfo.exists) {
      throw new VideoProcessingError(
        'No se encontró el archivo de video original.',
        'INPUT_NOT_FOUND',
      );
    }

    const options = this.normalizeOptions(request.options);

    const jobId = createJobId();
    const startedAt = Date.now();

    const job: ProcessingJob = {
      id: jobId,
      cancelled: false,
      startedAt,
    };

    this.activeJobs.set(jobId, job);

    const outputUri = await this.createOutputUri();
    const fileName = outputUri.split('/').pop() ?? getFileName();

    const notify = (
      progress: number,
      stage: VideoProcessingProgress['stage'],
      message: string,
    ): void => {
      const elapsedTime = Date.now() - startedAt;
      const safeProgress = clamp(progress, 0, 100);

      const estimatedRemainingTime =
        safeProgress > 0 && safeProgress < 100
          ? (elapsedTime / safeProgress) *
            (100 - safeProgress)
          : undefined;

      onProgress?.({
        jobId,
        progress: safeProgress,
        stage,
        message,
        elapsedTime,
        estimatedRemainingTime,
      });
    };

    try {
      notify(0, 'preparing', 'Preparando video...');

      if (job.cancelled) {
        throw new VideoProcessingError(
          'El procesamiento fue cancelado.',
          'PROCESSING_CANCELLED',
        );
      }

      notify(5, 'processing', 'Aplicando efectos...');

      await this.adapter.process(
        inputUri,
        outputUri,
        options,
        (progress) => {
          if (job.cancelled) return;

          notify(
            5 + clamp(progress, 0, 100) * 0.9,
            'processing',
            'Procesando video...',
          );
        },
      );

      if (job.cancelled) {
        throw new VideoProcessingError(
          'El procesamiento fue cancelado.',
          'PROCESSING_CANCELLED',
        );
      }

      notify(95, 'finalizing', 'Finalizando archivo...');

      const outputInfo =
        await FileSystem.getInfoAsync(outputUri);

      if (!outputInfo.exists) {
        throw new VideoProcessingError(
          'El motor terminó sin generar el archivo de salida.',
          'PROCESSING_FAILED',
        );
      }

      const fileSize =
        'size' in outputInfo && typeof outputInfo.size === 'number'
          ? outputInfo.size
          : 0;

      const result: VideoProcessingResult = {
        jobId,
        inputUri,
        outputUri,
        fileName,
        fileSize,
        duration: this.calculateOutputDuration(
          request.video.metadata.duration,
          options,
        ),
        format: 'mp4',
        completedAt: new Date().toISOString(),
      };

      notify(100, 'completed', 'Video procesado correctamente.');

      return result;
    } catch (error) {
      if (error instanceof VideoProcessingError) {
        notify(
          0,
          error.code === 'PROCESSING_CANCELLED'
            ? 'cancelled'
            : 'failed',
          error.message,
        );

        throw error;
      }

      notify(0, 'failed', 'No se pudo procesar el video.');

      throw new VideoProcessingError(
        'Ocurrió un error durante el procesamiento del video.',
        'PROCESSING_FAILED',
        error,
      );
    } finally {
      this.activeJobs.delete(jobId);
    }
  }

  /**
   * Cancela un trabajo activo.
   */
  async cancel(jobId: string): Promise<boolean> {
    const job = this.activeJobs.get(jobId);

    if (!job) {
      return false;
    }

    job.cancelled = true;

    try {
      await this.adapter?.cancel?.(jobId);
    } catch {
      // El trabajo permanece marcado como cancelado.
    }

    return true;
  }

  /**
   * Comprueba si un trabajo sigue activo.
   */
  isProcessing(jobId: string): boolean {
    return this.activeJobs.has(jobId);
  }

  /**
   * Obtiene los identificadores de trabajos activos.
   */
  getActiveJobs(): string[] {
    return Array.from(this.activeJobs.keys());
  }

  /**
   * Calcula la duración aproximada después de aplicar velocidad.
   *
   * El modo boomerang duplica aproximadamente la duración.
   * El motor nativo debe confirmar la duración final real.
   */
  private calculateOutputDuration(
    originalDuration: number,
    options: VideoProcessingOptions,
  ): number {
    if (!Number.isFinite(originalDuration) || originalDuration <= 0) {
      return 0;
    }

    const speedAdjustedDuration =
      originalDuration / options.speed;

    return options.mode === 'boomerang'
      ? speedAdjustedDuration * 2
      : speedAdjustedDuration;
  }

  /**
   * Elimina un archivo procesado.
   */
  async deleteProcessedVideo(uri: string): Promise<void> {
    try {
      const info = await FileSystem.getInfoAsync(uri);

      if (info.exists) {
        await FileSystem.deleteAsync(uri, {
          idempotent: true,
        });
      }
    } catch (error) {
      throw new VideoProcessingError(
        'No se pudo eliminar el video procesado.',
        'PROCESSING_FAILED',
        error,
      );
    }
  }
}

export const videoProcessingService =
  new VideoProcessingService();

export default videoProcessingService;
