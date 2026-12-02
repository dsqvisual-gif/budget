import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp, getApps } from 'firebase/app';
import * as FA from 'firebase/auth';
import { initializeFirestore, getFirestore, doc } from 'firebase/firestore';

// Тот же проект Firebase, что и у сайта: один аккаунт и одни данные
export const firebaseConfig = {
  apiKey: 'AIzaSyBqweFU-AL7MzabQhHwXzbs6-FthkghHlI',
  authDomain: 'koiiielek.firebaseapp.com',
  projectId: 'koiiielek',
  storageBucket: 'koiiielek.firebasestorage.app',
  messagingSenderId: '452680515273',
  appId: '1:452680515273:web:689681ecf401d99655d718',
};

const first = getApps().length === 0;
export const app = first ? initializeApp(firebaseConfig) : getApps()[0];

function makeAuth(): FA.Auth {
  if (Platform.OS === 'web') return FA.getAuth(app);
  // в сборке firebase для React Native есть getReactNativePersistence — вход сохраняется между запусками
  const gp = (FA as any).getReactNativePersistence;
  try { return gp ? FA.initializeAuth(app, { persistence: gp(AsyncStorage) }) : FA.getAuth(app) } catch { return FA.getAuth(app) }
}
export const auth = makeAuth();
export const db = (() => { try { return initializeFirestore(app, { experimentalAutoDetectLongPolling: true }) } catch { return getFirestore(app) } })();
export const userDoc = (uid: string) => doc(db, 'users', uid);

export const AUTH_ERR: Record<string, string> = {
  'auth/invalid-email': 'Проверьте адрес почты', 'auth/user-not-found': 'Неверная почта или пароль', 'auth/wrong-password': 'Неверная почта или пароль',
  'auth/invalid-credential': 'Неверная почта или пароль', 'auth/invalid-login-credentials': 'Неверная почта или пароль',
  'auth/email-already-in-use': 'Аккаунт с этой почтой уже есть — войдите', 'auth/weak-password': 'Пароль слишком простой: минимум 6 символов',
  'auth/too-many-requests': 'Слишком много попыток. Попробуйте через несколько минут', 'auth/operation-not-allowed': 'Вход по почте не включён в Firebase',
  'auth/network-request-failed': 'Нет соединения с интернетом', 'auth/missing-password': 'Введите пароль', 'auth/requires-recent-login': 'Войдите заново и повторите',
};
