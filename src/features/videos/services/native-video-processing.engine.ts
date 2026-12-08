
import {
    NativeEventEmitter,
    NativeModules,
    Platform,
    type EmitterSubscription,
} from 'react-native';

import type {
    VideoProcessingAdapter,
    VideoProcessingOptions,
    VideoProcessingProgress,
} from './video-processing.service';

import {
    registerVideoProcessingEngine,
} from './video-processing.adapter';

const NATIVE_MODULE_NAME = 'Booth360VideoProcessor';
const PROGRESS_EVENT = 'Booth360VideoProcessingProgress';

interface NativeProcessingProgressEvent {
  jobId: string;
  progress: number;
  stage: VideoProcessingProgress['stage'];
  message: string;
  elapsedTime?: number;
  estimatedRemainingTime?: number;
}

interface Booth360NativeModule {
  processVideo(
    inputUri: string,
    outputUri: string,
    options: VideoProcessingOptions,
    jobId: string,
  ): Promise<void>;

  cancelVideo(jobId: string): Promise<void>;
}

export class NativeVideoProcessingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NativeVideoProcessingError';
  }
}

/**
 * Valida los eventos recibidos desde el módulo nativo.
 */
function isNativeProcessingProgressEvent(
  event: unknown,
): event is NativeProcessingProgressEvent {
  if (typeof event !== 'object' || event === null) {
    return false;
  }

  const value = event as Record<string, unknown>;

  const validStages: VideoProcessingProgress['stage'][] = [
    'preparing',
    'processing',
    'finalizing',
    'completed',
    'failed',
    'cancelled',
  ];

  return (
    typeof value.jobId === 'string' &&
    typeof value.progress === 'number' &&
    Number.isFinite(value.progress) &&
    typeof value.stage === 'string' &&
    validStages.includes(
      value.stage as VideoProcessingProgress['stage'],
    ) &&
    typeof value.message === 'string' &&
    (value.elapsedTime === undefined ||
      typeof value.elapsedTime === 'number') &&
    (value.estimatedRemainingTime === undefined ||
      typeof value.estimatedRemainingTime === 'number')
  );
}

export class NativeVideoProcessingEngine
  implements VideoProcessingAdapter
{
  private readonly nativeModule: Booth360NativeModule;

  private readonly eventEmitter: NativeEventEmitter;

  private readonly activeJobs = new Set<string>();

  private readonly subscriptions = new Map<
    string,
    EmitterSubscription
  >();

  constructor() {
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
      throw new NativeVideoProcessingError(
        'El procesamiento nativo solo está disponible en Android e iOS.',
      );
    }

    const nativeModule = NativeModules[
      NATIVE_MODULE_NAME
    ] as Booth360NativeModule | undefined;

    if (!nativeModule) {
      throw new NativeVideoProcessingError(
        `No se encontró el módulo nativo "${NATIVE_MODULE_NAME}". ` +
          'Debes instalarlo en una Development Build.',
      );
    }

    this.nativeModule = nativeModule;

    this.eventEmitter = new NativeEventEmitter(
      nativeModule as never,
    );
  }

  /**
   * Comprueba si el módulo nativo está disponible.
   */
  static isAvailable(): boolean {
    if (Platform.OS !== 'android' && Platform.OS !== 'ios') {
      return false;
    }

    const nativeModule = NativeModules[NATIVE_MODULE_NAME];

    return Boolean(
      nativeModule &&
        typeof nativeModule.processVideo === 'function' &&
        typeof nativeModule.cancelVideo === 'function',
    );
  }

  /**
   * Procesa un archivo de video.
   */
  async process(
    ...args: Parameters<VideoProcessingAdapter['process']>
  ): Promise<void> {
    const [inputUri, outputUri, options, onProgress] = args;

    if (!inputUri?.trim()) {
      throw new NativeVideoProcessingError(
        'La ruta del video de entrada es obligatoria.',
      );
    }

    if (!outputUri?.trim()) {
      throw new NativeVideoProcessingError(
        'La ruta del video de salida es obligatoria.',
      );
    }

    if (inputUri === outputUri) {
      throw new NativeVideoProcessingError(
        'El archivo original y el archivo de salida deben ser diferentes.',
      );
    }

    const jobId = this.createJobId();

    this.activeJobs.add(jobId);

    let subscription: EmitterSubscription | undefined;

    try {
      subscription = this.eventEmitter.addListener(
        PROGRESS_EVENT,
        (event: unknown) => {
          if (!isNativeProcessingProgressEvent(event)) {
            return;
          }

          if (event.jobId !== jobId) {
            return;
          }

          // El adaptador espera un número, no un objeto.
          const progress = Math.max(
            0,
            Math.min(100, event.progress),
          );

          onProgress(progress);
        },
      );

      this.subscriptions.set(jobId, subscription);

      await this.nativeModule.processVideo(
        inputUri,
        outputUri,
        options,
        jobId,
      );
    } catch (error) {
      throw new NativeVideoProcessingError(
        error instanceof Error
          ? error.message
          : 'Ocurrió un error durante el procesamiento nativo.',
      );
    } finally {
      subscription?.remove();

      this.subscriptions.delete(jobId);
      this.activeJobs.delete(jobId);
    }
  }

  /**
   * Cancela una tarea de procesamiento.
   */
  async cancel(jobId: string): Promise<void> {
    if (this.activeJobs.size === 0) {
      return;
    }

    const targetJobId = this.activeJobs.has(jobId)
      ? jobId
      : this.activeJobs.size === 1
        ? this.activeJobs.values().next().value
        : undefined;

    if (!targetJobId) {
      throw new NativeVideoProcessingError(
        'No se pudo identificar la tarea que debe cancelarse.',
      );
    }

    try {
      await this.nativeModule.cancelVideo(targetJobId);
    } catch (error) {
      throw new NativeVideoProcessingError(
        error instanceof Error
          ? error.message
          : 'No se pudo cancelar el procesamiento.',
      );
    }
  }

  /**
   * Indica si hay tareas activas.
   */
  isProcessing(): boolean {
    return this.activeJobs.size > 0;
  }

  /**
   * Devuelve los identificadores internos de tareas activas.
   */
  getActiveJobs(): string[] {
    return Array.from(this.activeJobs);
  }

  /**
   * Genera un identificador interno para cada procesamiento.
   */
  private createJobId(): string {
    return [
      'booth360',
      Date.now().toString(36),
      Math.random().toString(36).slice(2, 10),
    ].join('-');
  }
}

/**
 * Crea e instala el motor nativo en el adaptador.
 */
export function registerNativeVideoProcessingEngine(): NativeVideoProcessingEngine {
  const engine = new NativeVideoProcessingEngine();

  registerVideoProcessingEngine(engine);

  return engine;
}

/**
 * Comprueba si el motor nativo puede utilizarse.
 */
export function isNativeVideoProcessingAvailable(): boolean {
  return NativeVideoProcessingEngine.isAvailable();
}
