import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { auth, AUTH_ERR } from '../src/firebase';
import { useStore } from '../src/store';
import { T, Btn } from '../src/ui';

const handled = new Set<string>(); // ссылка может прийти дважды (окно входа + системная ссылка) — обрабатываем один раз

// Сюда возвращает страница входа через Google: koiiielek://auth?state=…&id_token=…
export default function AuthReturn() {
  const p = useLocalSearchParams<{ state?: string; id_token?: string; access_token?: string; cancel?: string }>();
  const { theme } = useStore(); const [err, setErr] = useState('');
  useEffect(() => {
    (async () => {
      if (p.cancel || !p.id_token) { router.replace('/login'); return }
      if (handled.has(String(p.id_token))) { setTimeout(() => router.replace('/'), 1200); return } handled.add(String(p.id_token));
      const want = await AsyncStorage.getItem('budget.authState');
      if (!want || want !== p.state) { setErr('Запрос входа устарел. Нажмите «Продолжить с Google» ещё раз.'); return }
      await AsyncStorage.removeItem('budget.authState');
      try { await signInWithCredential(auth, GoogleAuthProvider.credential(String(p.id_token), p.access_token ? String(p.access_token) : undefined)); await AsyncStorage.setItem('budget.lastAuth', 'google'); router.replace('/') }
      catch (e: any) { setErr(AUTH_ERR[e.code] || e.message) }
    })();
  }, [p.id_token, p.state, p.cancel]);
  return <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 }}>
    {err ? <><T v="b" style={{ textAlign: 'center' }}>{err}</T><Btn kind="pri" title="На экран входа" onPress={() => router.replace('/login')} /></> : <><ActivityIndicator color={theme.ink} /><T v="small">Входим через Google…</T></>}
  </View>;
}
