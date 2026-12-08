
/**
 * Booth360
 *
 * useRecording Hook
 *
 * Hook para administrar las grabaciones de vídeo.
 *
 * Responsabilidades:
 * - Iniciar grabaciones.
 * - Detener grabaciones.
 * - Controlar la duración.
 * - Aplicar límites de duración y tamaño.
 * - Generar metadatos del vídeo grabado.
 * - Administrar errores.
 * - Notificar cuando una grabación finaliza.
 *
 * La referencia CameraView se comparte con useCamera.
 */

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type RefObject,
} from 'react';

import { CameraView } from 'expo-camera';

import type {
    CameraError,
    RecordingResult,
    RecordingState,
} from '../types/camera.types';

import CameraService from '../services/camera.service';

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface UseRecordingOptions {
  /**
   * Indicates whether CameraView has initialized.
   */
  isCameraReady: boolean;

  /**
   * Maximum recording duration in seconds.
   */
  maxDuration?: number;

  /**
   * Maximum recording file size in bytes.
   */
  maxFileSize?: number;

  /**
   * Callback executed when recording completes.
   */
  onRecordingComplete?: (result: RecordingResult) => void;

  /**
   * Callback executed when recording fails.
   */
  onError?: (error: CameraError) => void;
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const INITIAL_RECORDING_STATE: RecordingState = {
  status: 'idle',
  isRecording: false,
  isPaused: false,
  duration: 0,
  startedAt: null,
  stoppedAt: null,
  error: null,
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Extracts the filename from a local video URI.
 */
const getFilenameFromUri = (uri: string): string => {
  const cleanUri = uri.split('?')[0];

  const filename = cleanUri.substring(
    cleanUri.lastIndexOf('/') + 1
  );

  return filename || `booth360-${Date.now()}.mp4`;
};

/**
 * Determines the MIME type from the generated video URI.
 */
const getMimeType = (
  uri: string
): RecordingResult['mimeType'] => {
  const normalizedUri = uri.toLowerCase().split('?')[0];

  if (normalizedUri.endsWith('.mov')) {
    return 'video/quicktime';
  }

  return 'video/mp4';
};

/**
 * Calculates the elapsed recording time in seconds.
 */
const calculateDuration = (startedAt: number): number => {
  return Math.max(
    0,
    Math.floor((Date.now() - startedAt) / 1000)
  );
};

/* -------------------------------------------------------------------------- */
/* Hook                                                                       */
/* -------------------------------------------------------------------------- */

export const useRecording = (
  cameraRef: RefObject<CameraView | null>,
  options: UseRecordingOptions
) => {
  /* ------------------------------------------------------------------------ */
  /* Options                                                                  */
  /* ------------------------------------------------------------------------ */

  const {
    isCameraReady,
    maxDuration,
    maxFileSize,
    onRecordingComplete,
    onError,
  } = options;

  /* ------------------------------------------------------------------------ */
  /* References                                                               */
  /* ------------------------------------------------------------------------ */

  const recordingRef = useRef(false);

  const startedAtRef = useRef<number | null>(null);

  const mountedRef = useRef(true);

  /* ------------------------------------------------------------------------ */
  /* State                                                                    */
  /* ------------------------------------------------------------------------ */

  const [recordingState, setRecordingState] =
    useState<RecordingState>(INITIAL_RECORDING_STATE);

  /* ------------------------------------------------------------------------ */
  /* State helpers                                                            */
  /* ------------------------------------------------------------------------ */

  const updateRecordingState = useCallback(
    (updates: Partial<RecordingState>) => {
      if (!mountedRef.current) {
        return;
      }

      setRecordingState((current) => ({
        ...current,
        ...updates,
      }));
    },
    []
  );

  const createRecordingError = useCallback(
    (
      code: CameraError['code'],
      message: string,
      cause?: unknown
    ): CameraError => {
      return CameraService.createCameraError(
        code,
        message,
        cause
      );
    },
    []
  );

  /* ------------------------------------------------------------------------ */
  /* Recording timer                                                          */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (
      recordingState.status !== 'recording' ||
      startedAtRef.current === null
    ) {
      return;
    }

    const interval = setInterval(() => {
      if (startedAtRef.current === null) {
        return;
      }

      const duration = calculateDuration(
        startedAtRef.current
      );

      updateRecordingState({
        duration,
      });
    }, 250);

    return () => {
      clearInterval(interval);
    };
  }, [recordingState.status, updateRecordingState]);

  /* ------------------------------------------------------------------------ */
  /* Start recording                                                          */
  /* ------------------------------------------------------------------------ */

  const startRecording = useCallback(async (): Promise<
    RecordingResult | null
  > => {
    if (recordingRef.current) {
      return null;
    }

    if (!isCameraReady || !cameraRef.current) {
      const error = createRecordingError(
        'CAMERA_NOT_READY',
        'La cámara todavía no está preparada para grabar.'
      );

      updateRecordingState({
        status: 'failed',
        isRecording: false,
        error,
      });

      onError?.(error);

      return null;
    }

    try {
      recordingRef.current = true;

      const startedAt = Date.now();

      startedAtRef.current = startedAt;

      updateRecordingState({
        status: 'recording',
        isRecording: true,
        isPaused: false,
        duration: 0,
        startedAt,
        stoppedAt: null,
        error: null,
      });

      console.log('[Booth360][Recording] Iniciando grabación');

      const recordingOptions = {
        ...(maxDuration !== undefined && {
          maxDuration,
        }),
        ...(maxFileSize !== undefined && {
          maxFileSize,
        }),
      };

      const result = await cameraRef.current.recordAsync(
        recordingOptions
      );

      if (!result?.uri) {
        throw new Error(
          'La cámara no generó una URI válida para el vídeo.'
        );
      }

      const stoppedAt = Date.now();

      const duration = calculateDuration(startedAt);

      const recording: RecordingResult = {
        uri: result.uri,
        filename: getFilenameFromUri(result.uri),
        duration,
        mimeType: getMimeType(result.uri),
        orientation: 'portrait',
        createdAt: new Date(startedAt).toISOString(),
      };

      console.log(
        '[Booth360][Recording] Grabación completada:',
        recording
      );

      updateRecordingState({
        status: 'completed',
        isRecording: false,
        isPaused: false,
        duration,
        stoppedAt,
        error: null,
      });

      if (mountedRef.current) {
        onRecordingComplete?.(recording);
      }

      return recording;
    } catch (cause) {
      const error = createRecordingError(
        'RECORDING_FAILED',
        'No fue posible completar la grabación del vídeo.',
        cause
      );

      console.error(
        '[Booth360][Recording] Error:',
        error
      );

      updateRecordingState({
        status: 'failed',
        isRecording: false,
        isPaused: false,
        stoppedAt: Date.now(),
        error,
      });

      if (mountedRef.current) {
        onError?.(error);
      }

      return null;
    } finally {
      recordingRef.current = false;
      startedAtRef.current = null;
    }
  }, [
    cameraRef,
    isCameraReady,
    maxDuration,
    maxFileSize,
    createRecordingError,
    updateRecordingState,
    onRecordingComplete,
    onError,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Stop recording                                                           */
  /* ------------------------------------------------------------------------ */

  const stopRecording = useCallback((): void => {
    if (!recordingRef.current) {
      return;
    }

    if (!cameraRef.current) {
      return;
    }

    try {
      updateRecordingState({
        status: 'stopping',
      });

      console.log('[Booth360][Recording] Deteniendo grabación');

      cameraRef.current.stopRecording();
    } catch (cause) {
      const error = createRecordingError(
        'RECORDING_FAILED',
        'No fue posible detener la grabación.',
        cause
      );

      updateRecordingState({
        status: 'failed',
        isRecording: false,
        stoppedAt: Date.now(),
        error,
      });

      onError?.(error);
    }
  }, [
    cameraRef,
    createRecordingError,
    updateRecordingState,
    onError,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Reset recording                                                          */
  /* ------------------------------------------------------------------------ */

  /**
   * Resets the recording state.
   *
   * Does not delete previously generated video files.
   */
  const resetRecording = useCallback(() => {
    if (recordingRef.current) {
      return;
    }

    startedAtRef.current = null;

    updateRecordingState({
      ...INITIAL_RECORDING_STATE,
    });
  }, [updateRecordingState]);

  /* ------------------------------------------------------------------------ */
  /* Recording status                                                         */
  /* ------------------------------------------------------------------------ */

  const isRecording =
    recordingState.status === 'recording' ||
    recordingState.status === 'stopping';

  const isPreparing =
    recordingState.status === 'preparing';

  const hasRecording =
    recordingState.status === 'completed';

  const hasError =
    recordingState.status === 'failed';

  /* ------------------------------------------------------------------------ */
  /* Cleanup                                                                  */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (recordingRef.current && cameraRef.current) {
        try {
          cameraRef.current.stopRecording();
        } catch (error) {
          console.warn(
            '[Booth360][Recording] No se pudo detener la grabación al desmontar:',
            error
          );
        }
      }
    };
  }, [cameraRef]);

  /* ------------------------------------------------------------------------ */
  /* Return                                                                   */
  /* ------------------------------------------------------------------------ */

  return {
    // Recording state
    recordingState,

    // Status
    status: recordingState.status,
    isRecording,
    isPreparing,
    isPaused: false,
    hasRecording,
    hasError,

    // Timer
    duration: recordingState.duration,
    startedAt: recordingState.startedAt,
    stoppedAt: recordingState.stoppedAt,

    // Error
    error: recordingState.error,

    // Actions
    startRecording,
    stopRecording,
    resetRecording,
  };
};

export default useRecording;
