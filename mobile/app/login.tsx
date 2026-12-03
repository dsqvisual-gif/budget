import React from 'react';
import { View, Pressable, Text, Linking, useWindowDimensions, Alert, Platform } from 'react-native';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth, AUTH_ERR } from '../src/firebase';
import { Redirect, router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Defs, RadialGradient, Stop, Ellipse } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { Icon, Logo, tap } from '../src/ui';
import { F, BRAND } from '../src/theme';

const SITE = 'https://dsqvisual-gif.github.io/budget/';

function Glow({ w, h }: { w: number; h: number }) {
  return <Svg width={w} height={h} style={{ position: 'absolute', top: 0, left: 0 }}>
    <Defs>
      <RadialGradient id="g1" cx="50%" cy="50%" r="50%"><Stop offset={0} stopColor={BRAND.lime} stopOpacity={0.9} /><Stop offset={1} stopColor={BRAND.lime} stopOpacity={0} /></RadialGradient>
      <RadialGradient id="g2" cx="50%" cy="50%" r="50%"><Stop offset={0} stopColor={BRAND.blue} stopOpacity={0.35} /><Stop offset={0.55} stopColor={BRAND.blue} stopOpacity={0.15} /><Stop offset={1} stopColor={BRAND.blue} stopOpacity={0} /></RadialGradient>
      <RadialGradient id="g3" cx="50%" cy="50%" r="50%"><Stop offset={0} stopColor="#6f8cff" stopOpacity={0.25} /><Stop offset={1} stopColor="#6f8cff" stopOpacity={0} /></RadialGradient>
    </Defs>
    <Ellipse cx={w * .22} cy={h * .26} rx={w * .62} ry={h * .22} fill="url(#g1)" />
    <Ellipse cx={w * .72} cy={h * .36} rx={w * .78} ry={h * .26} fill="url(#g2)" />
    <Ellipse cx={w * .5} cy={h * .12} rx={w * .45} ry={h * .14} fill="url(#g3)" />
  </Svg>;
}

function GoogleG() {
  // цветная «G» Google
  const { SvgXml } = require('react-native-svg');
  return <SvgXml width={20} height={20} xml={`<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`} />;
}

// Вход через Google: открываем страницу входа на сайте, она вернёт нас в приложение по ссылке koiiielek://auth
// Веб-клиент Google проекта Firebase «koiiielek» — его idToken принимает Firebase
const WEB_CLIENT_ID = '452680515273-hqgmhatu1t46h1slvrvac5o5s6f0dv23.apps.googleusercontent.com';
let busy = false;
async function googleSignIn() {
  if (Platform.OS !== 'web') {
    // системное окно выбора аккаунта Google прямо в приложении
    if (busy) return; busy = true; tap();
    try {
      const { GoogleSignin } = require('@react-native-google-signin/google-signin');
      GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      try { await GoogleSignin.signOut() } catch {}
      const res = await GoogleSignin.signIn();
      const idToken = res?.data?.idToken ?? res?.idToken;
      if (res?.type === 'cancelled' || !idToken) return;
      await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
      await AsyncStorage.setItem('budget.lastAuth', 'google');
      router.replace('/');
    } catch (e: any) {
      if (e?.code === 'SIGN_IN_CANCELLED' || e?.code === '12501') return;
      Alert.alert('Не удалось войти через Google', (AUTH_ERR[e?.code] || e?.message || String(e)) + (e?.code ? '\n\nКод: ' + e.code : ''));
    } finally { busy = false }
    return;
  }
  tap(); const state = Math.random().toString(36).slice(2) + Date.now().toString(36);
  await AsyncStorage.setItem('budget.authState', state);
  try {
    // окно входа открывается поверх приложения и само закрывается после выбора аккаунта
    const r = await WebBrowser.openAuthSessionAsync(SITE + 'app-auth.html?state=' + state, 'koiiielek://auth');
    if (r.type === 'success' && r.url) {
      const params: Record<string, string> = {};
      (r.url.split('?')[1] || '').split('&').forEach(kv => { const i = kv.indexOf('='); if (i > 0) params[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')) });
      router.replace({ pathname: '/auth', params });
    }
  } catch { Alert.alert('Не удалось открыть окно входа', 'Попробуйте ещё раз.') }
}

export default function Login() {
  const { S, startLocal, hasLocal, needsChoice } = useStore(); const { width, height } = useWindowDimensions(); const ins = useSafeAreaInsets();
  if (needsChoice) return <Redirect href="/choose" />;
  if (S) return <Redirect href="/" />;
  // самая длинная строка — «КОНТРОЛЕМ» (9 букв); Unbounded широкий, поэтому размер считаем от ширины экрана
  const HS = Math.min(50, Math.floor((width - 40) / 9.4));
  const btn = (bg: string, fg: string, border?: string) => ({ minHeight: 58, borderRadius: 18, backgroundColor: bg, borderWidth: border ? 1 : 0, borderColor: border, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'center' as const, gap: 10 });
  const txt = (c: string) => ({ fontFamily: F.s, fontSize: 16, color: c });
  return <View style={{ flex: 1, backgroundColor: '#F7F7F7' }}>
    <Glow w={width} h={height} />
    <View style={{ position: 'absolute', top: ins.top + 14, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Logo small /><Text style={{ fontFamily: F.r, fontSize: 13, color: '#6b6b6b' }}>Учёт финансов</Text>
    </View>
    <View style={{ position: 'absolute', top: height * .27, left: 20, right: 20 }}>
      {['#Деньги', 'под', 'контролем'].map(l => <Text key={l} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={.5} style={{ fontFamily: F.hx, fontSize: HS, lineHeight: HS * 1.04, letterSpacing: -HS * .04, color: BRAND.black, textTransform: 'uppercase' }}>{l}</Text>)}
    </View>
    <View style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 20, paddingBottom: ins.bottom + 20, gap: 12 }}>
      <Pressable style={({ pressed }) => [btn(BRAND.black, '#fff'), pressed && { opacity: .85 }]} onPress={googleSignIn}>
        <View style={{ backgroundColor: '#fff', borderRadius: 12, padding: 3 }}><GoogleG /></View><Text style={txt('#fff')}>Продолжить с Google</Text></Pressable>
      <Pressable style={({ pressed }) => [btn('#fff', BRAND.black, '#e2e2e2'), pressed && { opacity: .85 }]} onPress={() => { tap(); router.push('/email') }}>
        <Icon name="mail" color={BRAND.black} /><Text style={txt(BRAND.black)}>Продолжить с почтой</Text></Pressable>
      {hasLocal ? <Pressable style={btn('#fff', BRAND.black, '#e2e2e2')} onPress={() => { tap(); startLocal('continue') }}><Text style={txt(BRAND.black)}>Продолжить без аккаунта</Text></Pressable> : null}
      <Pressable style={{ minHeight: 46, alignItems: 'center', justifyContent: 'center' }} onPress={() => { tap(); startLocal('demo') }}><Text style={txt(BRAND.blue)}>{hasLocal ? 'Открыть пример данных' : 'Попробовать без регистрации'}</Text></Pressable>
      <Text style={{ textAlign: 'center', fontFamily: F.r, fontSize: 12.5, lineHeight: 18, color: '#8a8a8a' }}>
        Продолжая, вы принимаете <Text style={{ color: '#555', textDecorationLine: 'underline' }} onPress={() => Linking.openURL(SITE + '#terms')}>Условия использования</Text> и <Text style={{ color: '#555', textDecorationLine: 'underline' }} onPress={() => Linking.openURL(SITE + '#privacy')}>Политику конфиденциальности</Text>
      </Text>
    </View>
  </View>;
}
