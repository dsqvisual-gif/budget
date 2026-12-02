import React from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { useStore } from '../src/store';
import { T, Btn } from '../src/ui';

export default function Choose() {
  const { needsChoice, chooseFirst, hasLocal, theme } = useStore();
  if (!needsChoice) return <Redirect href="/" />;
  return <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 12, backgroundColor: theme.panel }}>
    <T v="h1">Добро пожаловать!</T>
    <T v="small" style={{ marginBottom: 12 }}>В облаке пока нет ваших данных. С чего начнём?</T>
    {hasLocal ? <Btn kind="pri" title="Перенести данные с этого телефона" onPress={() => chooseFirst('local')} /> : null}
    <Btn kind={hasLocal ? 'line' : 'pri'} title="Начать с примером данных" onPress={() => chooseFirst('demo')} />
    <Btn title="Начать с чистого листа" onPress={() => chooseFirst('blank')} />
  </View>;
}
