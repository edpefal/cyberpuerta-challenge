import { useColorScheme } from 'react-native';

export const light = {
  bg: '#F4F6F8',
  surface: '#FFFFFF',
  text: '#101828',
  muted: '#475467',
  primary: '#0B57D0',
  onPrimary: '#FFFFFF',
  success: '#067647',
  warning: '#93370D',
  warningBg: '#FFFAEB',
  danger: '#B42318',
  dangerBg: '#FEF3F2',
  divider: '#E4E7EC',
  control: '#667085',
  disabled: '#E4E7EC',
  onDisabled: '#475467',
  skeleton: '#E4E7EC',
  imageWell: '#FFFFFF',
};

export type Theme = typeof light;

export const dark: Theme = {
  bg: '#0E1116',
  surface: '#171B22',
  text: '#F2F4F7',
  muted: '#A8B1BF',
  primary: '#8AB4FF',
  onPrimary: '#0B1220',
  success: '#5FD39A',
  warning: '#F5B94D',
  warningBg: '#2B210F',
  danger: '#FF9A92',
  dangerBg: '#2E1816',
  divider: '#2A303B',
  control: '#78839A',
  disabled: '#2A303B',
  onDisabled: '#A8B1BF',
  skeleton: '#2A303B',
  imageWell: '#FFFFFF',
};

/** Follows the system setting; anything other than "dark" is treated as light. */
export function useTheme(): { isDark: boolean; colors: Theme } {
  const isDark = useColorScheme() === 'dark';
  return { isDark, colors: isDark ? dark : light };
}
