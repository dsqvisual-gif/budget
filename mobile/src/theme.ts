import { useColorScheme } from 'react-native';
export const BRAND = { blue: '#1C46F5', lime: '#D2FF52', black: '#131313', white: '#F7F7F7' };
const dark = { dark: true, bg: '#131313', panel: '#1c1c1c', soft: '#262626', ink: '#F7F7F7', mute: '#9a9a9a', line: '#2c2c2c', acc: '#D2FF52', accInk: '#131313', inc: '#D2FF52', bad: '#FF6B5E', expC: '#5b7dff', pri: '#F7F7F7', priInk: '#131313' };
const light = { dark: false, bg: '#F7F7F7', panel: '#ffffff', soft: '#efefef', ink: '#131313', mute: '#6b6b6b', line: '#e4e4e4', acc: '#1C46F5', accInk: '#ffffff', inc: '#1C46F5', bad: '#E5484D', expC: '#131313', pri: '#131313', priInk: '#F7F7F7' };
export type Theme = typeof dark;
export function pickTheme(pref: string | undefined, system: string | null | undefined): Theme {
  const t = pref === 'light' || pref === 'dark' ? pref : (system === 'light' ? 'light' : 'dark');
  return t === 'light' ? light : dark;
}
export function useSystemScheme() { return useColorScheme() }
export const F = {
  h: 'Unbounded_700Bold', hx: 'Unbounded_800ExtraBold',
  r: 'Onest_400Regular', m: 'Onest_500Medium', s: 'Onest_600SemiBold', b: 'Onest_700Bold',
};
