import React, { useState } from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail } from 'firebase/auth';
import { auth, AUTH_ERR } from '../src/firebase';
import { useStore } from '../src/store';
import { T, Btn, Field, Seg, SheetHead } from '../src/ui';

export default function Email() {
  const { theme, toast } = useStore();
  const [mode, setMode] = useState('in'); const [e, setE] = useState(''); const [p, setP] = useState(''); const [p2, setP2] = useState('');
  const [err, setErr] = useState(''); const [ok, setOk] = useState(''); const [busy, setBusy] = useState(false);
  const valid = /^\S+@\S+\.\S+$/.test(e.trim());
  const go = async () => {
    setErr(''); setOk(''); if (!valid) return setErr('Проверьте адрес почты'); if (p.length < 6) return setErr('Пароль — минимум 6 символов'); if (mode === 'up' && p !== p2) return setErr('Пароли не совпадают');
    setBusy(true);
    try {
      if (mode === 'up') { const c = await createUserWithEmailAndPassword(auth, e.trim(), p); try { await sendEmailVerification(c.user) } catch { } toast('Аккаунт создан. Письмо для подтверждения отправлено на ' + e.trim()) }
      else await signInWithEmailAndPassword(auth, e.trim(), p);
      router.dismissAll(); router.replace('/');
    } catch (x: any) { setErr(AUTH_ERR[x.code] || x.message) } finally { setBusy(false) }
  };
  const reset = async () => { setErr(''); if (!valid) return setErr('Введите почту, на которую придёт ссылка'); try { await sendPasswordResetEmail(auth, e.trim()); setOk('Письмо со ссылкой для сброса пароля отправлено на ' + e.trim()) } catch (x: any) { setErr(AUTH_ERR[x.code] || x.message) } };
  return <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: theme.panel }}>
    <SheetHead title={mode === 'up' ? 'Регистрация' : 'Вход по почте'} />
    <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
      <Seg full items={[['in', 'Вход'], ['up', 'Регистрация']]} value={mode} onChange={v => { setMode(v); setErr('') }} />
      <Field label="Почта" value={e} onChangeText={setE} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" placeholder="you@mail.kz" autoFocus />
      <Field label="Пароль" value={p} onChangeText={setP} secureTextEntry autoComplete={mode === 'up' ? 'new-password' : 'current-password'} textContentType={mode === 'up' ? 'newPassword' : 'password'} placeholder={mode === 'up' ? 'Минимум 6 символов' : 'Ваш пароль'} onSubmitEditing={mode === 'in' ? go : undefined} />
      {mode === 'up' ? <Field label="Повторите пароль" value={p2} onChangeText={setP2} secureTextEntry textContentType="newPassword" onSubmitEditing={go} /> : <Btn small title="Забыли пароль?" onPress={reset} style={{ alignSelf: 'flex-start' }} />}
      {mode === 'in' ? <View style={{ backgroundColor: theme.soft, borderRadius: 12, padding: 12 }}><T v="small" c={theme.ink}>Входили на сайте через Google? Тогда пароля у вас нет — вернитесь назад и нажмите «Продолжить с Google».</T></View> : null}
      <T v="tiny">{mode === 'up' ? 'Создавая аккаунт' : 'Продолжая'}, вы принимаете Условия использования и Политику конфиденциальности.</T>
      {err ? <T v="b" c={theme.bad} style={{ fontSize: 14 }}>{err}</T> : null}
      {ok ? <T v="b" c={theme.inc} style={{ fontSize: 14 }}>{ok}</T> : null}
      <Btn kind="pri" title={busy ? 'Подождите…' : mode === 'up' ? 'Создать аккаунт' : 'Войти'} onPress={go} disabled={busy} />
    </ScrollView>
  </KeyboardAvoidingView>;
}
