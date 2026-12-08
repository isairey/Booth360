
import type { ReactNode } from 'react';
import {
    ScrollView,
    StyleSheet,
    View,
    type ScrollViewProps,
    type StyleProp,
    type ViewStyle,
} from 'react-native';
import {
    SafeAreaView,
    type Edge,
} from 'react-native-safe-area-context';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

export type ScreenPadding = 'none' | 'small' | 'medium' | 'large';

interface ScreenContainerProps {
  children: ReactNode;

  /**
   * Enable vertical scrolling.
   */
  scrollable?: boolean;

  /**
   * Safe area edges to apply.
   */
  edges?: Edge[];

  /**
   * Screen background color.
   */
  backgroundColor?: string;

  /**
   * Horizontal screen padding.
   */
  paddingHorizontal?: ScreenPadding;

  /**
   * Vertical screen padding.
   */
  paddingVertical?: ScreenPadding;

  /**
   * Center content vertically and horizontally.
   */
  centered?: boolean;

  /**
   * Hide the vertical scroll indicator.
   */
  showsVerticalScrollIndicator?: boolean;

  /**
   * Hide the horizontal scroll indicator.
   */
  showsHorizontalScrollIndicator?: boolean;

  /**
   * Allow the content to grow and fill available space.
   */
  fill?: boolean;

  /**
   * Additional styles for the main container.
   */
  style?: StyleProp<ViewStyle>;

  /**
   * Additional styles for the content container.
   */
  contentContainerStyle?: StyleProp<ViewStyle>;

  /**
   * Additional ScrollView props.
   */
  scrollViewProps?: Omit<
    ScrollViewProps,
    | 'children'
    | 'style'
    | 'contentContainerStyle'
    | 'showsVerticalScrollIndicator'
    | 'showsHorizontalScrollIndicator'
  >;
}

// ─────────────────────────────────────────────
// Colors
// ─────────────────────────────────────────────

const COLORS = {
  background: '#101210',
};

// ─────────────────────────────────────────────
// Spacing
// ─────────────────────────────────────────────

const PADDINGS: Record<ScreenPadding, number> = {
  none: 0,
  small: 12,
  medium: 20,
  large: 28,
};

// ─────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────

export default function ScreenContainer({
  children,
  scrollable = false,
  edges = ['top', 'right', 'bottom', 'left'],
  backgroundColor = COLORS.background,
  paddingHorizontal = 'medium',
  paddingVertical = 'medium',
  centered = false,
  showsVerticalScrollIndicator = false,
  showsHorizontalScrollIndicator = false,
  fill = true,
  style,
  contentContainerStyle,
  scrollViewProps,
}: ScreenContainerProps) {
  const horizontalPadding = PADDINGS[paddingHorizontal];
  const verticalPadding = PADDINGS[paddingVertical];

  const containerStyles: ViewStyle = {
    backgroundColor,
    flex: fill ? 1 : undefined,
  };

  const contentStyles: ViewStyle = {
    paddingHorizontal: horizontalPadding,
    paddingVertical: verticalPadding,
    flexGrow: fill ? 1 : undefined,
    justifyContent: centered ? 'center' : undefined,
    alignItems: centered ? 'center' : undefined,
  };

  return (
    <SafeAreaView
      edges={edges}
      style={[
        styles.container,
        containerStyles,
        style,
      ]}
    >
      {scrollable ? (
        <ScrollView
          {...scrollViewProps}
          style={styles.scrollView}
          contentContainerStyle={[
            contentStyles,
            contentContainerStyle,
          ]}
          showsVerticalScrollIndicator={showsVerticalScrollIndicator}
          showsHorizontalScrollIndicator={showsHorizontalScrollIndicator}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View
          style={[
            styles.content,
            contentStyles,
            contentContainerStyle,
          ]}
        >
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    alignSelf: 'stretch',
    backgroundColor: '#101210',
  },

  content: {
    flex: 1,
    width: '100%',
    alignSelf: 'stretch',
  },

  scrollView: {
    flex: 1,
    width: '100%',
  },
});
