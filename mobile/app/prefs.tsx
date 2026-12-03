import React from 'react';
import { View, ScrollView, Alert, Linking } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../src/store';
import { T, Card, Btn, Seg, IconBtn } from '../src/ui';
import { SyncBadge } from '../src/parts';
import { demoState } from '../src/core';

const SITE = 'https://dsqvisual-gif.github.io/budget/';
export default function Prefs() {
  const { S, theme, commit, mode, user, signOut, deleteEverything, toast } = useStore(); const ins = useSafeAreaInsets(); if (!S) return null;
  const out = () => mode === 'local' ? signOut() : Alert.alert('Выйти из аккаунта?', 'Данные останутся в облаке и будут доступны после входа.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Выйти', onPress: () => signOut() }]);
  const del = () => Alert.alert(mode === 'cloud' ? 'Удалить аккаунт навсегда?' : 'Удалить данные с телефона?', mode === 'cloud' ? 'Аккаунт, все счета, операции, рассрочки, цели и долги будут удалены с сервера без возможности восстановления.' : 'Все данные будут удалены с этого телефона без возможности восстановления.',
    [{ text: 'Отмена', style: 'cancel' }, { text: 'Удалить', style: 'destructive', onPress: async () => { const m = await deleteEverything(); toast(m || 'Данные удалены') } }]);
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>
    <View style={{ paddingTop: ins.top + 6, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' }}><IconBtn name="left" color={theme.ink} onPress={() => router.back()} /><T v="h1">Настройки</T></View>
    <ScrollView contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: ins.bottom + 24 }}>
      <Card style={{ gap: 10 }}><T v="h2">Аккаунт</T>
        {mode === 'cloud' ? <><T v="b">{user?.displayName || user?.email}</T><T v="small">Данные синхронизируются с сайтом и всеми устройствами, где вы вошли этим аккаунтом.</T></> : <T v="small">Сейчас данные хранятся только на этом телефоне. Войдите, чтобы они синхронизировались с сайтом и другими устройствами.</T>}
        <SyncBadge />
        <Btn icon="out" title={mode === 'cloud' ? 'Выйти' : 'На стартовый экран'} onPress={out} />
      </Card>
      <Card style={{ gap: 10 }}><T v="h2">Тема</T><Seg full items={[['system', 'Системная'], ['light', 'Светлая'], ['dark', 'Тёмная']]} value={S.settings.theme} onChange={v => commit(s => { s.settings.theme = v as any; s.settings.themeSet = true })} /></Card>
      <Card style={{ gap: 10 }}><T v="h2">Данные</T>
        <Btn title="Заполнить примером данных" onPress={() => Alert.alert('Заполнить примером?', 'Текущие данные будут заменены примером.', [{ text: 'Отмена', style: 'cancel' }, { text: 'Заменить', style: 'destructive', onPress: () => commit(s => { const d = demoState(); Object.assign(s, d, { settings: { ...d.settings, theme: s.settings.theme, themeSet: true } }) }, { undo: true, toast: 'Загружен пример данных' }) }])} />
        <T v="tiny">{S.txs.length} операций · {S.wallets.length} счетов · {S.categories.length} категорий · {S.plans.length} рассрочек</T>
      </Card>
      <Card style={{ gap: 10 }}><T v="h2">Конфиденциальность</T>
        <Btn title="Политика конфиденциальности" onPress={() => Linking.openURL(SITE + '#privacy')} /><Btn title="Условия использования" onPress={() => Linking.openURL(SITE + '#terms')} />
        <Btn kind="danger" icon="trash" title={mode === 'cloud' ? 'Удалить аккаунт и все данные' : 'Удалить все данные с телефона'} onPress={del} />
      </Card>
    </ScrollView>
  </View>;
}
