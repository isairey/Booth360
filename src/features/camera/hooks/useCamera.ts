
/**
 * Booth360
 *
 * useCamera Hook
 *
 * Hook principal del módulo de cámara.
 *
 * Responsabilidades:
 * - Administrar CameraView.
 * - Solicitar y consultar permisos.
 * - Cambiar entre cámara frontal y trasera.
 * - Controlar flash y antorcha.
 * - Configurar orientación y modo de captura.
 * - Integrar useRecording.
 * - Compartir la referencia de cámara con el sistema de grabación.
 */

import {
    useCallback,
    useMemo,
    useRef,
    useState,
} from 'react';

import {
    CameraView,
    useCameraPermissions,
    useMicrophonePermissions,
} from 'expo-camera';

import type {
    CameraConfiguration,
    CameraError,
    CameraFacing,
    CameraFlashMode,
    CameraMode,
    CameraOrientation,
    CameraState,
    CameraTorchMode,
    RecordingResult,
} from '../types/camera.types';

import CameraService, {
    DEFAULT_CAMERA_CONFIGURATION,
} from '../services/camera.service';

import {
    useRecording,
    type UseRecordingOptions,
} from './useRecording';

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export interface UseCameraOptions
  extends Omit<UseRecordingOptions, 'isCameraReady'> {
  initialConfiguration?: Partial<CameraConfiguration>;
}

/* -------------------------------------------------------------------------- */
/* Hook                                                                       */
/* -------------------------------------------------------------------------- */

export const useCamera = (
  options: UseCameraOptions = {}
) => {
  const {
    initialConfiguration = {},
    maxDuration,
    maxFileSize,
    onRecordingComplete,
    onError,
  } = options;

  /* ------------------------------------------------------------------------ */
  /* Camera reference                                                         */
  /* ------------------------------------------------------------------------ */

  const cameraRef = useRef<CameraView | null>(null);

  /* ------------------------------------------------------------------------ */
  /* Permissions                                                              */
  /* ------------------------------------------------------------------------ */

  const [
    cameraPermission,
    requestCameraPermission,
    getCameraPermission,
  ] = useCameraPermissions();

  const [
    microphonePermission,
    requestMicrophonePermission,
    getMicrophonePermission,
  ] = useMicrophonePermissions();

  /* ------------------------------------------------------------------------ */
  /* Configuration                                                            */
  /* ------------------------------------------------------------------------ */

  const [configuration, setConfigurationState] =
    useState<CameraConfiguration>(() =>
      CameraService.createCameraConfiguration({
        ...DEFAULT_CAMERA_CONFIGURATION,
        ...initialConfiguration,
      })
    );

  /* ------------------------------------------------------------------------ */
  /* Camera state                                                             */
  /* ------------------------------------------------------------------------ */

  const [cameraState, setCameraState] = useState<CameraState>({
    status: 'idle',
    isReady: false,
    isRecording: false,
    isPaused: false,
    isLoading: true,
    facing: configuration.facing,
    mode: configuration.mode,
    orientation: configuration.orientation,
    error: null,
  });

  /* ------------------------------------------------------------------------ */
  /* Recording integration                                                    */
  /* ------------------------------------------------------------------------ */

  const recording = useRecording(cameraRef, {
    isCameraReady: cameraState.isReady,
    maxDuration,
    maxFileSize,
    onRecordingComplete,
    onError,
  });

  /* ------------------------------------------------------------------------ */
  /* Permission status                                                        */
  /* ------------------------------------------------------------------------ */

  const hasCameraPermission =
    cameraPermission?.granted === true;

  const hasMicrophonePermission =
    microphonePermission?.granted === true;

  const isPermissionLoading =
    cameraPermission === null ||
    microphonePermission === null;

  const canUseCamera = hasCameraPermission;

  const canRecordWithAudio =
    hasCameraPermission && hasMicrophonePermission;

  const canRecord =
    hasCameraPermission &&
    cameraState.isReady &&
    !recording.isRecording &&
    !recording.isPreparing;

  /* ------------------------------------------------------------------------ */
  /* Internal state helpers                                                   */
  /* ------------------------------------------------------------------------ */

  const updateCameraState = useCallback(
    (updates: Partial<CameraState>) => {
      setCameraState((current) => ({
        ...current,
        ...updates,
      }));
    },
    []
  );

  const setCameraError = useCallback(
    (error: CameraError) => {
      updateCameraState({
        status: 'error',
        isReady: false,
        isLoading: false,
        error,
      });
    },
    [updateCameraState]
  );

  /* ------------------------------------------------------------------------ */
  /* Permissions                                                              */
  /* ------------------------------------------------------------------------ */

  /**
   * Requests camera and microphone permissions.
   */
  const requestPermissions = useCallback(async () => {
    try {
      const cameraResult =
        await requestCameraPermission();

      if (!cameraResult.granted) {
        updateCameraState({
          status: 'idle',
          isReady: false,
          isLoading: false,
        });

        return {
          cameraGranted: false,
          microphoneGranted: false,
        };
      }

      const microphoneResult =
        await requestMicrophonePermission();

      return {
        cameraGranted: cameraResult.granted,
        microphoneGranted: microphoneResult.granted,
      };
    } catch (error) {
      const cameraError = CameraService.createCameraError(
        'CAMERA_PERMISSION_DENIED',
        'No fue posible solicitar los permisos de la cámara.',
        error
      );

      setCameraError(cameraError);

      return {
        cameraGranted: false,
        microphoneGranted: false,
      };
    }
  }, [
    requestCameraPermission,
    requestMicrophonePermission,
    updateCameraState,
    setCameraError,
  ]);

  /**
   * Refreshes permission information.
   */
  const refreshPermissions = useCallback(async () => {
    try {
      const [cameraResult, microphoneResult] =
        await Promise.all([
          getCameraPermission(),
          getMicrophonePermission(),
        ]);

      return {
        cameraGranted: cameraResult.granted,
        microphoneGranted: microphoneResult.granted,
      };
    } catch (error) {
      const cameraError = CameraService.createCameraError(
        'CAMERA_PERMISSION_DENIED',
        'No fue posible actualizar los permisos.',
        error
      );

      setCameraError(cameraError);

      return {
        cameraGranted: false,
        microphoneGranted: false,
      };
    }
  }, [
    getCameraPermission,
    getMicrophonePermission,
    setCameraError,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Camera lifecycle                                                         */
  /* ------------------------------------------------------------------------ */

  /**
   * Called when CameraView is ready.
   */
  const handleCameraReady = useCallback(() => {
    updateCameraState({
      status: 'ready',
      isReady: true,
      isLoading: false,
      isRecording: false,
      isPaused: false,
      facing: configuration.facing,
      mode: configuration.mode,
      orientation: configuration.orientation,
      error: null,
    });
  }, [
    configuration.facing,
    configuration.mode,
    configuration.orientation,
    updateCameraState,
  ]);

  /**
   * Handles CameraView mount errors.
   */
  const handleCameraMountError = useCallback(
    (event: { message: string }) => {
      const error = CameraService.createCameraError(
        'CAMERA_INITIALIZATION_FAILED',
        event.message || 'No fue posible iniciar la cámara.'
      );

      setCameraError(error);
    },
    [setCameraError]
  );

  /**
   * Resets camera initialization errors.
   */
  const resetCameraError = useCallback(() => {
    updateCameraState({
      status: 'idle',
      isReady: false,
      isLoading: false,
      error: null,
    });
  }, [updateCameraState]);

  /* ------------------------------------------------------------------------ */
  /* Camera facing                                                            */
  /* ------------------------------------------------------------------------ */

  const setFacing = useCallback(
    (facing: CameraFacing) => {
      if (recording.isRecording) {
        return;
      }

      if (configuration.facing === facing) {
        return;
      }

      setConfigurationState((current) => ({
        ...current,
        facing,
      }));

      updateCameraState({
        facing,
        isReady: false,
        status: 'initializing',
        isLoading: true,
      });
    },
    [
      recording.isRecording,
      configuration.facing,
      updateCameraState,
    ]
  );

  const switchCamera = useCallback(() => {
    const nextFacing =
      CameraService.getOppositeCameraFacing(
        configuration.facing
      );

    setFacing(nextFacing);
  }, [configuration.facing, setFacing]);

  /* ------------------------------------------------------------------------ */
  /* Flash                                                                    */
  /* ------------------------------------------------------------------------ */

  const setFlashMode = useCallback(
    (flashMode: CameraFlashMode) => {
      setConfigurationState((current) => ({
        ...current,
        flashMode,
      }));
    },
    []
  );

  const toggleFlash = useCallback(() => {
    setConfigurationState((current) => ({
      ...current,
      flashMode:
        current.flashMode === 'off' ? 'on' : 'off',
    }));
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Torch                                                                    */
  /* ------------------------------------------------------------------------ */

  const setTorchMode = useCallback(
    (torchMode: CameraTorchMode) => {
      setConfigurationState((current) => ({
        ...current,
        torchMode,
      }));
    },
    []
  );

  const toggleTorch = useCallback(() => {
    setConfigurationState((current) => ({
      ...current,
      torchMode:
        current.torchMode === 'off' ? 'on' : 'off',
    }));
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Camera mode                                                              */
  /* ------------------------------------------------------------------------ */

  const setMode = useCallback(
    (mode: CameraMode) => {
      if (recording.isRecording) {
        return;
      }

      setConfigurationState((current) => ({
        ...current,
        mode,
      }));

      updateCameraState({
        mode,
      });
    },
    [recording.isRecording, updateCameraState]
  );

  /* ------------------------------------------------------------------------ */
  /* Orientation                                                              */
  /* ------------------------------------------------------------------------ */

  const setOrientation = useCallback(
    (orientation: CameraOrientation) => {
      setConfigurationState((current) => ({
        ...current,
        orientation,
      }));

      updateCameraState({
        orientation,
      });
    },
    [updateCameraState]
  );

  /* ------------------------------------------------------------------------ */
  /* Mute                                                                     */
  /* ------------------------------------------------------------------------ */

  const setMute = useCallback((mute: boolean) => {
    setConfigurationState((current) => ({
      ...current,
      mute,
    }));
  }, []);

  const toggleMute = useCallback(() => {
    setConfigurationState((current) => ({
      ...current,
      mute: !current.mute,
    }));
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Full configuration                                                       */
  /* ------------------------------------------------------------------------ */

  const setConfiguration = useCallback(
    (updates: Partial<CameraConfiguration>) => {
      if (
        recording.isRecording &&
        (
          updates.facing !== undefined ||
          updates.mode !== undefined
        )
      ) {
        return;
      }

      const nextConfiguration =
        CameraService.createCameraConfiguration({
          ...configuration,
          ...updates,
        });

      setConfigurationState(nextConfiguration);

      const cameraNeedsReinitialization =
        updates.facing !== undefined ||
        updates.mode !== undefined;

      updateCameraState({
        facing: nextConfiguration.facing,
        mode: nextConfiguration.mode,
        orientation: nextConfiguration.orientation,
        ...(cameraNeedsReinitialization && {
          isReady: false,
          status: 'initializing',
          isLoading: true,
        }),
      });
    },
    [
      configuration,
      recording.isRecording,
      updateCameraState,
    ]
  );

  /* ------------------------------------------------------------------------ */
  /* CameraView props                                                         */
  /* ------------------------------------------------------------------------ */

  const cameraViewProps = useMemo(
    () => ({
      facing: configuration.facing,
      mode: configuration.mode,
      mute: configuration.mute,
      flash: configuration.flashMode,
      enableTorch: configuration.torchMode === 'on',
      onCameraReady: handleCameraReady,
      onMountError: handleCameraMountError,
    }),
    [
      configuration.facing,
      configuration.mode,
      configuration.mute,
      configuration.flashMode,
      configuration.torchMode,
      handleCameraReady,
      handleCameraMountError,
    ]
  );

  /* ------------------------------------------------------------------------ */
  /* Recording actions                                                        */
  /* ------------------------------------------------------------------------ */

  const startRecording = useCallback(async () => {
    if (!canRecord) {
      return null;
    }

    if (configuration.mode !== 'video') {
      const error = CameraService.createCameraError(
        'UNKNOWN_ERROR',
        'La cámara debe estar en modo vídeo para grabar.'
      );

      setCameraError(error);

      return null;
    }

    if (!hasMicrophonePermission && !configuration.mute) {
      const permissions = await requestPermissions();

      if (!permissions.cameraGranted) {
        return null;
      }

      if (!permissions.microphoneGranted) {
        const error = CameraService.createCameraError(
          'MICROPHONE_PERMISSION_DENIED',
          'Se necesita permiso de micrófono para grabar con audio.'
        );

        setCameraError(error);

        return null;
      }
    }

    updateCameraState({
      status: 'recording',
      isRecording: true,
    });

    const result: RecordingResult | null =
      await recording.startRecording();

    updateCameraState({
      status: cameraState.isReady ? 'ready' : 'idle',
      isRecording: false,
      isPaused: false,
    });

    return result;
  }, [
    canRecord,
    configuration.mode,
    configuration.mute,
    cameraState.isReady,
    hasMicrophonePermission,
    requestPermissions,
    recording.startRecording,
    updateCameraState,
    setCameraError,
  ]);

  const stopRecording = useCallback(() => {
    if (!recording.isRecording) {
      return;
    }

    updateCameraState({
      status: 'stopping',
    });

    recording.stopRecording();
  }, [
    recording.isRecording,
    recording.stopRecording,
    updateCameraState,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Return                                                                   */
  /* ------------------------------------------------------------------------ */

  return {
    // Camera reference
    cameraRef,

    // Configuration
    configuration,
    setConfiguration,

    // Camera state
    cameraState,
    isReady: cameraState.isReady,
    isLoading: cameraState.isLoading,
    error: cameraState.error,

    // Permissions
    cameraPermission,
    microphonePermission,
    hasCameraPermission,
    hasMicrophonePermission,
    isPermissionLoading,
    canUseCamera,
    canRecordWithAudio,
    requestPermissions,
    refreshPermissions,

    // Camera lifecycle
    handleCameraReady,
    handleCameraMountError,
    resetCameraError,

    // Camera controls
    setFacing,
    switchCamera,
    setFlashMode,
    toggleFlash,
    setTorchMode,
    toggleTorch,
    setMode,
    setOrientation,
    setMute,
    toggleMute,

    // CameraView integration
    cameraViewProps,

    // Recording integration
    recording,
    recordingState: recording.recordingState,
    recordingStatus: recording.status,
    isRecording: recording.isRecording,
    recordingDuration: recording.duration,
    recordingError: recording.error,
    hasRecording: recording.hasRecording,
    canRecord,

    // Recording actions
    startRecording,
    stopRecording,
    resetRecording: recording.resetRecording,
  };
};

export default useCamera;

