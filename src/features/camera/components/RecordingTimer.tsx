
import { useEffect, useMemo, useRef, useState } from 'react';

import {
    Animated,
    StyleSheet,
    Text,
    View,
} from 'react-native';

interface RecordingTimerProps {
  duration: number;
  isRecording: boolean;
  isPaused?: boolean;
  showMilliseconds?: boolean;
  showLabel?: boolean;
  compact?: boolean;
  className?: string;
}

function formatTime(
  duration: number,
  showMilliseconds: boolean,
): string {
  const safeDuration = Math.max(0, duration);

  const totalSeconds = Math.floor(safeDuration / 1000);
  const milliseconds = Math.floor(
    (safeDuration % 1000) / 10,
  );

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const formattedHours = String(hours).padStart(2, '0');
  const formattedMinutes = String(minutes).padStart(2, '0');
  const formattedSeconds = String(seconds).padStart(2, '0');
  const formattedMilliseconds = String(milliseconds).padStart(2, '0');

  const time = hours > 0
    ? `${formattedHours}:${formattedMinutes}:${formattedSeconds}`
    : `${formattedMinutes}:${formattedSeconds}`;

  return showMilliseconds
    ? `${time}.${formattedMilliseconds}`
    : time;
}

function RecordingTimer({
  duration,
  isRecording,
  isPaused = false,
  showMilliseconds = false,
  showLabel = true,
  compact = false,
}: RecordingTimerProps) {
  const pulseAnimation = useRef(new Animated.Value(1)).current;

  const [visible, setVisible] = useState(true);

  const formattedTime = useMemo(
    () => formatTime(duration, showMilliseconds),
    [duration, showMilliseconds],
  );

  useEffect(() => {
    if (!isRecording || isPaused) {
      pulseAnimation.stopAnimation();
      pulseAnimation.setValue(1);
      setVisible(true);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 0.35,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, [isRecording, isPaused, pulseAnimation]);

  useEffect(() => {
    if (!isRecording) {
      setVisible(true);
      return;
    }

    if (isPaused) {
      setVisible(true);
      return;
    }

    const interval = setInterval(() => {
      setVisible((previous) => !previous);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording, isPaused]);

  const statusLabel = isPaused
    ? 'PAUSADO'
    : isRecording
      ? 'GRABANDO'
      : 'LISTO';

  const statusColor = isPaused
    ? '#F2C75C'
    : isRecording
      ? '#F05252'
      : '#B2E85A';

  return (
    <View
      style={[
        styles.container,
        compact && styles.containerCompact,
      ]}
    >
      <View style={styles.timerContent}>
        <Animated.View
          style={[
            styles.indicator,
            {
              backgroundColor: statusColor,
              opacity: isRecording && !isPaused
                ? pulseAnimation
                : 1,
            },
          ]}
        />

        <Text
          style={[
            styles.timerText,
            compact && styles.timerTextCompact,
            !isRecording && styles.timerTextIdle,
            isPaused && styles.timerTextPaused,
          ]}
          accessibilityLabel={`Tiempo de grabación ${formattedTime}`}
        >
          {formattedTime}
        </Text>
      </View>

      {showLabel && (
        <Text
          style={[
            styles.statusLabel,
            { color: statusColor },
            compact && styles.statusLabelCompact,
          ]}
        >
          {visible || !isRecording || isPaused
            ? statusLabel
            : ' '}
        </Text>
      )}
    </View>
  );
}

export default RecordingTimer;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    minWidth: 130,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(23, 26, 21, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    gap: 5,
  },

  containerCompact: {
    minWidth: 105,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    gap: 3,
  },

  timerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },

  indicator: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },

  timerText: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    letterSpacing: 1.5,
  },

  timerTextCompact: {
    fontSize: 19,
    letterSpacing: 1,
  },

  timerTextIdle: {
    color: '#E3E7DE',
  },

  timerTextPaused: {
    color: '#F2C75C',
  },

  statusLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2,
  },

  statusLabelCompact: {
    fontSize: 8,
    letterSpacing: 1.5,
  },
});
