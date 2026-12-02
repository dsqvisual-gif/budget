import React from 'react';
import { View, Text, Pressable, TextInput, StyleSheet, ViewStyle, TextStyle, StyleProp, Platform, TextInputProps } from 'react-native';
import { SvgXml } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IC } from './icons';
import { F, Theme, BRAND } from './theme';
import { useStore } from './store';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => { }) };

export function Icon({ name, size = 20, color, sw = 1.8 }: { name: string; size?: number; color: string; sw?: number }) {
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${IC[name] || IC.dots}</svg>`;
  return <SvgXml xml={xml} width={size} height={size} />;
}

type TV = 'h1' | 'h2' | 'big' | 'body' | 'b' | 'small' | 'tiny' | 'label';
export function T({ v = 'body', c, style, children, n, ...rest }: { v?: TV; c?: string; style?: StyleProp<TextStyle>; children?: React.ReactNode; n?: number } & any) {
  const { theme } = useStore();
  const base: Record<TV, TextStyle> = {
    h1: { fontFamily: F.h, fontSize: 26, lineHeight: 30, letterSpacing: -0.5 },
    h2: { fontFamily: F.h, fontSize: 16, lineHeight: 20, letterSpacing: -0.2 },
    big: { fontFamily: F.h, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
    body: { fontFamily: F.r, fontSize: 16, lineHeight: 22 },
    b: { fontFamily: F.s, fontSize: 16, lineHeight: 22 },
    small: { fontFamily: F.r, fontSize: 14, lineHeight: 19 },
    tiny: { fontFamily: F.r, fontSize: 12.5, lineHeight: 16 },
    label: { fontFamily: F.m, fontSize: 14, lineHeight: 18 },
  };
  const col = c ?? (v === 'small' || v === 'tiny' || v === 'label' ? theme.mute : theme.ink);
  return <Text numberOfLines={n} style={[base[v], { color: col }, style]} {...rest}>{children}</Text>;
}

export function Card({ style, children, onPress, onLongPress }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode; onPress?: () => void; onLongPress?: () => void }) {
  const { theme } = useStore();
  const st = [{ backgroundColor: theme.panel, borderRadius: 20, padding: 16 }, theme.dark ? null : sh.card, style];
  if (!onPress && !onLongPress) return <View style={st}>{children}</View>;
  return <Pressable onPress={() => { tap(); onPress?.() }} onLongPress={onLongPress} delayLongPress={350} style={({ pressed }) => [st, pressed && { opacity: .85, transform: [{ scale: .98 }] }]}>{children}</Pressable>;
}

type BK = 'pri' | 'acc' | 'ghost' | 'danger' | 'line' | 'warn';
export function Btn({ title, onPress, kind = 'line', icon, small, style, disabled, flex }: { title?: string; onPress?: () => void; kind?: BK; icon?: string; small?: boolean; style?: StyleProp<ViewStyle>; disabled?: boolean; flex?: boolean }) {
  const { theme } = useStore();
  const bg = kind === 'pri' ? theme.pri : kind === 'acc' ? BRAND.lime : kind === 'warn' ? theme.bad : kind === 'line' ? theme.panel : 'transparent';
  const fg = kind === 'pri' ? theme.priInk : kind === 'acc' ? BRAND.black : kind === 'warn' ? '#fff' : kind === 'danger' ? theme.bad : theme.ink;
  return (
    <Pressable disabled={disabled} onPress={() => { tap(); onPress?.() }} style={({ pressed }) => [{ minHeight: small ? 38 : 50, paddingHorizontal: small ? 12 : 18, borderRadius: small ? 11 : 14, backgroundColor: bg, borderWidth: kind === 'line' ? 1 : 0, borderColor: theme.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? .5 : pressed ? .8 : 1 }, flex && { flex: 1 }, style]}>
      {icon ? <Icon name={icon} size={small ? 16 : 18} color={fg} /> : null}
      {title ? <Text style={{ fontFamily: F.s, fontSize: small ? 14 : 16, color: fg }}>{title}</Text> : null}
    </Pressable>
  );
}

export function IconBtn({ name, onPress, size = 20, color, bg }: { name: string; onPress?: () => void; size?: number; color?: string; bg?: string }) {
  const { theme } = useStore();
  return <Pressable hitSlop={8} onPress={() => { tap(); onPress?.() }} style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: bg ?? (pressed ? theme.soft : 'transparent') })}><Icon name={name} size={size} color={color ?? theme.mute} /></Pressable>;
}

export function Seg({ items, value, onChange, full }: { items: [string, string][]; value: string; onChange: (v: string) => void; full?: boolean }) {
  const { theme } = useStore();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: theme.soft, borderRadius: 13, padding: 3, gap: 2, alignSelf: full ? 'stretch' : 'flex-start' }}>
      {items.map(([v, l]) => {
        const on = v === value;
        return <Pressable key={v} onPress={() => { tap(); onChange(v) }} style={[{ minHeight: 38, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' }, full && { flex: 1 }, on && { backgroundColor: theme.panel }]}>
          <Text style={{ fontFamily: F.s, fontSize: 14, color: on ? theme.ink : theme.mute }}>{l}</Text></Pressable>;
      })}
    </View>
  );
}

export function Chip({ title, on, onPress, color }: { title: string; on?: boolean; onPress?: () => void; color?: string }) {
  const { theme } = useStore();
  return <Pressable onPress={() => { tap(); onPress?.() }} style={{ borderWidth: 1, borderColor: on ? theme.ink : theme.line, backgroundColor: on ? theme.ink : theme.panel, borderRadius: 999, paddingHorizontal: 12, minHeight: 34, justifyContent: 'center' }}>
    <Text style={{ fontFamily: F.m, fontSize: 14, color: on ? theme.bg : (color ?? theme.ink) }}>{title}</Text></Pressable>;
}

export function Field({ label, style, inputStyle, ...p }: { label?: string; style?: StyleProp<ViewStyle>; inputStyle?: StyleProp<TextStyle> } & TextInputProps) {
  const { theme } = useStore();
  return <View style={[{ gap: 6 }, style]}>
    {label ? <T v="label">{label}</T> : null}
    <TextInput placeholderTextColor={theme.mute} style={[{ minWidth: 0, minHeight: 48, borderRadius: 13, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.soft, paddingHorizontal: 14, fontFamily: F.r, fontSize: 16, color: theme.ink }, inputStyle]} {...p} />
  </View>;
}

export function Bar({ p, color, h = 6, style }: { p: number; color: string; h?: number; style?: StyleProp<ViewStyle> }) {
  const { theme } = useStore();
  return <View style={[{ height: h, borderRadius: h, backgroundColor: theme.soft, overflow: 'hidden' }, style]}><View style={{ width: `${Math.max(0, Math.min(100, p))}%`, height: '100%', backgroundColor: color, borderRadius: h }} /></View>;
}

export function IcBox({ name, color, size = 38 }: { name: string; color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size * .3, backgroundColor: color + '29', alignItems: 'center', justifyContent: 'center' }}><Icon name={name} size={size * .52} color={color} /></View>;
}

export function KV({ k, v, bold, color }: { k: string; v: string; bold?: boolean; color?: string }) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><T v="small">{k}</T><T v={bold ? 'b' : 'small'} c={color} style={{ fontSize: 14 }}>{v}</T></View>;
}

// Шапка модального окна
export function SheetHead({ title, right }: { title: string; right?: React.ReactNode }) {
  const { theme } = useStore(); const ins = useSafeAreaInsets();
  return <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 16 : ins.top + 10, paddingBottom: 8, backgroundColor: theme.panel }}>
    <T v="h2" style={{ fontSize: 19 }}>{title}</T>
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>{right}<IconBtn name="x" onPress={() => router.back()} /></View>
  </View>;
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return <View style={{ alignItems: 'center', paddingVertical: 32, paddingHorizontal: 16, gap: 6 }}><T v="b" style={{ fontSize: 18, textAlign: 'center' }}>{title}</T>{text ? <T v="small" style={{ textAlign: 'center' }}>{text}</T> : null}{children ? <View style={{ marginTop: 12 }}>{children}</View> : null}</View>;
}

export function Toasts() {
  const { toasts, undo, theme } = useStore(); const ins = useSafeAreaInsets();
  if (!toasts.length) return null;
  return <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: ins.bottom + 92, alignItems: 'center', gap: 8 }}>
    {toasts.map(t => <View key={t.id} style={{ backgroundColor: theme.ink, borderRadius: 14, paddingVertical: 10, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 12, maxWidth: 520 }}>
      <Text style={{ fontFamily: F.m, fontSize: 15, color: theme.bg, flexShrink: 1 }}>{t.text}</Text>
      {t.undo ? <Pressable onPress={undo} hitSlop={8}><Text style={{ fontFamily: F.b, fontSize: 15, color: theme.bg, textDecorationLine: 'underline', padding: 4 }}>Отменить</Text></Pressable> : null}
    </View>)}
  </View>;
}

export const sh = StyleSheet.create({
  card: { shadowColor: '#131313', shadowOpacity: .08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 2 },
  row: { flexDirection: 'row', alignItems: 'center' },
});
