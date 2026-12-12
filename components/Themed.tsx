
import type { ComponentProps } from 'react';

import {
  Text as DefaultText,
  View as DefaultView,
} from 'react-native';

import Colors from '../constants/Colors';
import { useColorScheme } from './useColorScheme';

/* -------------------------------------------------------------------------- */
/*                                    TYPES                                   */
/* -------------------------------------------------------------------------- */

type ThemeProps = {
  lightColor?: string;
  darkColor?: string;
};

export type TextProps = ThemeProps &
  ComponentProps<typeof DefaultText>;

export type ViewProps = ThemeProps &
  ComponentProps<typeof DefaultView>;

type ThemeColorName = keyof typeof Colors.light;

/* -------------------------------------------------------------------------- */
/*                              THEME COLOR HOOK                              */
/* -------------------------------------------------------------------------- */

export function useThemeColor(
  props: {
    light?: string;
    dark?: string;
  },
  colorName: ThemeColorName,
): string {
  const theme = useColorScheme();

  const colorFromProps = props[theme];

  if (colorFromProps) {
    return colorFromProps;
  }

  return Colors[theme][colorName];
}

/* -------------------------------------------------------------------------- */
/*                                THEMED TEXT                                 */
/* -------------------------------------------------------------------------- */

export function ThemedText(props: TextProps) {
  const {
    style,
    lightColor,
    darkColor,
    ...otherProps
  } = props;

  const color = useThemeColor(
    {
      light: lightColor,
      dark: darkColor,
    },
    'text',
  );

  return (
    <DefaultText
      style={[
        {
          color,
        },
        style,
      ]}
      {...otherProps}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                                THEMED VIEW                                 */
/* -------------------------------------------------------------------------- */

export function ThemedView(props: ViewProps) {
  const {
    style,
    lightColor,
    darkColor,
    ...otherProps
  } = props;

  const backgroundColor = useThemeColor(
    {
      light: lightColor,
      dark: darkColor,
    },
    'background',
  );

  return (
    <DefaultView
      style={[
        {
          backgroundColor,
        },
        style,
      ]}
      {...otherProps}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                            BACKWARD COMPATIBILITY                          */
/* -------------------------------------------------------------------------- */

export {
  ThemedText as Text,
  ThemedView as View
};

