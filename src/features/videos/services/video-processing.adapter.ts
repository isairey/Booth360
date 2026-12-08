
import {
    videoProcessingService,
} from './video-processing.service';

import type {
    VideoProcessingAdapter,
} from './video-processing.service';

/**
 * Booth360 - Video Processing Adapter
 *
 * Responsabilidades:
 * - Conectar el servicio de procesamiento con el motor nativo.
 * - Delegar el procesamiento de videos.
 * - Delegar la cancelación de tareas.
 * - Mantener independiente la lógica de procesamiento.
 *
 * Este adaptador no procesa archivos por sí mismo.
 * Necesita recibir una implementación real del motor nativo.
 */

export interface NativeVideoProcessingEngine {
  process: VideoProcessingAdapter['process'];

  cancel?: NonNullable<
    VideoProcessingAdapter['cancel']
  >;
}

/**
 * Adaptador entre videoProcessingService y el motor nativo.
 */
export class Booth360VideoProcessingAdapter
  implements VideoProcessingAdapter
{
  private readonly engine: NativeVideoProcessingEngine;

  constructor(engine: NativeVideoProcessingEngine) {
    this.engine = engine;
  }

  /**
   * Procesa el video utilizando el motor nativo.
   */
  async process(
    ...args: Parameters<VideoProcessingAdapter['process']>
  ): Promise<void> {
    try {
      await this.engine.process(...args);
    } catch (error) {
      throw new Error(
        `Booth360: error al procesar el video. ${
          error instanceof Error
            ? error.message
            : 'Error desconocido.'
        }`,
      );
    }
  }

  /**
   * Cancela un procesamiento activo.
   */
  async cancel(jobId: string): Promise<void> {
    if (!this.engine.cancel) {
      throw new Error(
        'El motor de procesamiento no permite cancelar tareas.',
      );
    }

    try {
      await this.engine.cancel(jobId);
    } catch (error) {
      throw new Error(
        `Booth360: no se pudo cancelar el procesamiento. ${
          error instanceof Error
            ? error.message
            : 'Error desconocido.'
        }`,
      );
    }
  }
}

/**
 * Crea una instancia del adaptador.
 */
export function createVideoProcessingAdapter(
  engine: NativeVideoProcessingEngine,
): Booth360VideoProcessingAdapter {
  return new Booth360VideoProcessingAdapter(engine);
}

/**
 * Registra el motor nativo en el servicio de procesamiento.
 */
export function registerVideoProcessingEngine(
  engine: NativeVideoProcessingEngine,
): Booth360VideoProcessingAdapter {
  const adapter = createVideoProcessingAdapter(engine);

  videoProcessingService.setAdapter(adapter);

  return adapter;
}
