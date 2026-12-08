
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';

import type { Video } from '../types/video.types';

import {
    VideoProcessingError,
    videoProcessingService,
    type VideoProcessingOptions,
    type VideoProcessingProgress,
    type VideoProcessingResult,
} from '../services/video-processing.service';

import {
    VideoExportError,
    videoExportService,
    type VideoExportOptions,
    type VideoExportResult,
} from '../services/video-export.service';

export interface UseVideoEditorOptions {
  video: Video;
  initialSettings?: Partial<VideoProcessingOptions>;
  autoInitialize?: boolean;
}

export interface UseVideoEditorState {
  settings: VideoProcessingOptions;
  progress: VideoProcessingProgress | null;
  processingResult: VideoProcessingResult | null;
  exportResult: VideoExportResult | null;
  isInitializing: boolean;
  isProcessing: boolean;
  isExporting: boolean;
  isCancelling: boolean;
  error: string | null;
}

export interface UseVideoEditorReturn extends UseVideoEditorState {
  updateSettings: (
    settings: Partial<VideoProcessingOptions>,
  ) => void;

  updateSetting: <K extends keyof VideoProcessingOptions>(
    key: K,
    value: VideoProcessingOptions[K],
  ) => void;

  resetSettings: () => void;
  processVideo: () => Promise<VideoProcessingResult | null>;
  exportVideo: (
    options?: VideoExportOptions,
  ) => Promise<VideoExportResult | null>;

  processAndExport: (
    options?: VideoExportOptions,
  ) => Promise<VideoExportResult | null>;

  cancelProcessing: () => Promise<boolean>;
  clearError: () => void;
  clearResults: () => void;
  resetEditor: () => void;
}

const INITIAL_PROGRESS: VideoProcessingProgress = {
  jobId: '',
  progress: 0,
  stage: 'preparing',
  message: 'Preparando editor...',
};

const getErrorMessage = (error: unknown): string => {
  if (
    error instanceof VideoProcessingError ||
    error instanceof VideoExportError
  ) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Ocurrió un error inesperado al editar el video.';
};

export function useVideoEditor({
  video,
  initialSettings,
  autoInitialize = true,
}: UseVideoEditorOptions): UseVideoEditorReturn {
  const [settings, setSettings] =
    useState<VideoProcessingOptions>(() => {
      return videoProcessingService.normalizeOptions(
        initialSettings ?? {},
      );
    });

  const [progress, setProgress] =
    useState<VideoProcessingProgress | null>(null);

  const [processingResult, setProcessingResult] =
    useState<VideoProcessingResult | null>(null);

  const [exportResult, setExportResult] =
    useState<VideoExportResult | null>(null);

  const [isInitializing, setIsInitializing] =
    useState(false);

  const [isProcessing, setIsProcessing] =
    useState(false);

  const [isExporting, setIsExporting] =
    useState(false);

  const [isCancelling, setIsCancelling] =
    useState(false);

  const [error, setError] = useState<string | null>(null);

  const activeJobIdRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  /**
   * Comprueba si el componente continúa montado.
   */
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  /**
   * Inicializa el almacenamiento del editor.
   */
  const initialize = useCallback(async (): Promise<void> => {
    setIsInitializing(true);
    setError(null);

    try {
      await videoExportService.initialize();
    } catch (initializationError) {
      if (mountedRef.current) {
        setError(getErrorMessage(initializationError));
      }

      throw initializationError;
    } finally {
      if (mountedRef.current) {
        setIsInitializing(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!autoInitialize) return;

    void initialize().catch(() => {
      // El error ya se refleja en el estado del hook.
    });
  }, [autoInitialize, initialize]);

  /**
   * Actualiza varias opciones de edición.
   */
  const updateSettings = useCallback(
    (newSettings: Partial<VideoProcessingOptions>): void => {
      setSettings((currentSettings) => {
        try {
          return videoProcessingService.normalizeOptions({
            ...currentSettings,
            ...newSettings,
          });
        } catch (settingsError) {
          setError(getErrorMessage(settingsError));
          return currentSettings;
        }
      });

      setProcessingResult(null);
      setExportResult(null);
      setProgress(null);
    },
    [],
  );

  /**
   * Actualiza una opción individual.
   */
  const updateSetting = useCallback(
    <K extends keyof VideoProcessingOptions>(
      key: K,
      value: VideoProcessingOptions[K],
    ): void => {
      updateSettings({
        [key]: value,
      } as Partial<VideoProcessingOptions>);
    },
    [updateSettings],
  );

  /**
   * Restablece los ajustes del editor.
   */
  const resetSettings = useCallback((): void => {
    setSettings(videoProcessingService.getDefaultOptions());
    setProcessingResult(null);
    setExportResult(null);
    setProgress(null);
    setError(null);
  }, []);

  /**
   * Procesa el video con los ajustes actuales.
   */
  const processVideo = useCallback(
    async (): Promise<VideoProcessingResult | null> => {
      if (isProcessing || isExporting) {
        return null;
      }

      setError(null);
      setProcessingResult(null);
      setExportResult(null);
      setProgress(INITIAL_PROGRESS);
      setIsProcessing(true);

      try {
        const normalizedSettings =
          videoProcessingService.normalizeOptions(settings);

        const result = await videoProcessingService.process(
          {
            video,
            options: normalizedSettings,
          },
          (nextProgress) => {
            if (!mountedRef.current) return;

            activeJobIdRef.current = nextProgress.jobId;
            setProgress(nextProgress);
          },
        );

        if (mountedRef.current) {
          setProcessingResult(result);
          setProgress({
            jobId: result.jobId,
            progress: 100,
            stage: 'completed',
            message: 'Video procesado correctamente.',
          });
        }

        return result;
      } catch (processingError) {
        if (mountedRef.current) {
          setError(getErrorMessage(processingError));
        }

        return null;
      } finally {
        activeJobIdRef.current = null;

        if (mountedRef.current) {
          setIsProcessing(false);
          setIsCancelling(false);
        }
      }
    },
    [video, settings, isProcessing, isExporting],
  );

  /**
   * Exporta el último video procesado.
   */
  const exportVideo = useCallback(
    async (
      options: VideoExportOptions = {},
    ): Promise<VideoExportResult | null> => {
      if (!processingResult || isProcessing || isExporting) {
        return null;
      }

      setError(null);
      setIsExporting(true);

      try {
        const result = await videoExportService.exportVideo(
          processingResult,
          options,
        );

        if (mountedRef.current) {
          setExportResult(result);
        }

        return result;
      } catch (exportError) {
        if (mountedRef.current) {
          setError(getErrorMessage(exportError));
        }

        return null;
      } finally {
        if (mountedRef.current) {
          setIsExporting(false);
        }
      }
    },
    [processingResult, isProcessing, isExporting],
  );

  /**
   * Ejecuta procesamiento y exportación consecutivamente.
   */
  const processAndExport = useCallback(
    async (
      options: VideoExportOptions = {},
    ): Promise<VideoExportResult | null> => {
      const processedVideo = await processVideo();

      if (!processedVideo) {
        return null;
      }

      if (!mountedRef.current) {
        return null;
      }

      return exportVideo(options);
    },
    [processVideo, exportVideo],
  );

  /**
   * Cancela el procesamiento actual.
   */
  const cancelProcessing = useCallback(async (): Promise<boolean> => {
    const jobId = activeJobIdRef.current;

    if (!jobId || !isProcessing) {
      return false;
    }

    setIsCancelling(true);

    try {
      return await videoProcessingService.cancel(jobId);
    } catch (cancelError) {
      if (mountedRef.current) {
        setError(getErrorMessage(cancelError));
        setIsCancelling(false);
      }

      return false;
    }
  }, [isProcessing]);

  /**
   * Limpia el mensaje de error.
   */
  const clearError = useCallback((): void => {
    setError(null);
  }, []);

  /**
   * Limpia los resultados del procesamiento.
   */
  const clearResults = useCallback((): void => {
    if (isProcessing || isExporting) return;

    setProcessingResult(null);
    setExportResult(null);
    setProgress(null);
  }, [isProcessing, isExporting]);

  /**
   * Restablece el editor completo.
   */
  const resetEditor = useCallback((): void => {
    if (isProcessing || isExporting) return;

    setSettings(videoProcessingService.getDefaultOptions());
    setProcessingResult(null);
    setExportResult(null);
    setProgress(null);
    setError(null);
    setIsCancelling(false);
  }, [isProcessing, isExporting]);

  return {
    settings,
    progress,
    processingResult,
    exportResult,
    isInitializing,
    isProcessing,
    isExporting,
    isCancelling,
    error,

    updateSettings,
    updateSetting,
    resetSettings,

    processVideo,
    exportVideo,
    processAndExport,
    cancelProcessing,

    clearError,
    clearResults,
    resetEditor,
  };
}

export default useVideoEditor;
