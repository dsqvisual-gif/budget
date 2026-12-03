import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged, signOut as fbSignOut, deleteUser, User } from 'firebase/auth';
import { onSnapshot, setDoc, deleteDoc } from 'firebase/firestore';
import { auth, userDoc } from './firebase';
import { State, migrate, demoState, blankState, Calc } from './core';
import { pickTheme, useSystemScheme, Theme } from './theme';

type Mode = 'local' | 'cloud' | null;
type Sync = 'local' | 'ok' | 'saving' | 'err';
interface Toast { id: number; text: string; undo?: boolean }

interface Store {
  ready: boolean; S: State | null; mode: Mode; user: User | null; sync: Sync; theme: Theme; c: Calc | null;
  commit: (fn: (s: State) => void, opts?: { undo?: boolean; toast?: string }) => void;
  undo: () => void; toast: (text: string, undo?: boolean) => void; toasts: Toast[];
  startLocal: (kind: 'demo' | 'blank' | 'continue') => Promise<void>;
  signOut: () => Promise<void>; deleteEverything: () => Promise<string | null>;
  needsChoice: boolean; chooseFirst: (v: 'local' | 'demo' | 'blank') => Promise<void>; hasLocal: boolean;
  ui: { y: number; m: number }; setMonth: (y: number, m: number) => void;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => useContext(Ctx)!;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
const K = { state: 'budget.state', mode: 'budget.mode' };

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [S, setS] = useState<State | null>(null);
  const [mode, setMode] = useState<Mode>(null);
  const [user, setUser] = useState<User | null>(null);
  const [sync, setSync] = useState<Sync>('local');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [needsChoice, setNeedsChoice] = useState(false);
  const [hasLocal, setHasLocal] = useState(false);
  const now = new Date();
  const [ui, setUi] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const Sref = useRef<State | null>(null); Sref.current = S;
  const modeRef = useRef<Mode>(null); modeRef.current = mode;
  const undoRef = useRef<string | null>(null);
  const saveT = useRef<any>(null);
  const unsub = useRef<null | (() => void)>(null);
  const userRef = useRef<User | null>(null);
  const sys = useSystemScheme();

  const toast = useCallback((text: string, undo?: boolean) => {
    const id = Date.now() + Math.random(); setToasts(t => [...t, { id, text, undo }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), undo ? 6000 : 4000);
  }, []);

  const persist = useCallback((s: State, m: Mode) => {
    if (m === 'local') { AsyncStorage.setItem(K.state, JSON.stringify(s)).catch(() => { }); return }
    if (m === 'cloud' && userRef.current) {
      setSync('saving'); clearTimeout(saveT.current); const data = JSON.stringify(s), up = s.updated, u = userRef.current;
      saveT.current = setTimeout(() => { setDoc(userDoc(u.uid), { data, updated: up, v: 1 }).then(() => setSync('ok')).catch(e => { setSync('err'); toast('Не удалось сохранить в облако: ' + e.message) }) }, 450);
    }
  }, [toast]);

  const commit = useCallback((fn: (s: State) => void, opts?: { undo?: boolean; toast?: string }) => {
    const cur = Sref.current; if (!cur) return; if (opts?.undo) undoRef.current = JSON.stringify(cur);
    const next = clone(cur); fn(next); next.updated = Date.now(); Sref.current = next; setS(next); persist(next, modeRef.current);
    if (opts?.toast) toast(opts.toast, !!opts.undo);
  }, [persist, toast]);

  const undo = useCallback(() => { if (!undoRef.current) return; const s = migrate(JSON.parse(undoRef.current)); undoRef.current = null; s.updated = Date.now(); Sref.current = s; setS(s); persist(s, modeRef.current); toast('Отменено') }, [persist, toast]);

  // запуск: локальные данные + подписка на вход Firebase
  useEffect(() => {
    let alive = true;
    (async () => {
      const [m, raw] = await Promise.all([AsyncStorage.getItem(K.mode), AsyncStorage.getItem(K.state)]);
      setHasLocal(!!raw);
      if (m === 'local' && raw) { try { const s = migrate(JSON.parse(raw)); if (alive) { setS(s); setMode('local') } } catch { } }
    })().finally(() => {
      const off = onAuthStateChanged(auth, u => {
        userRef.current = u; setUser(u); if (unsub.current) { unsub.current(); unsub.current = null }
        if (!u) { if (modeRef.current === 'cloud') { setS(null); setMode(null) } setReady(true); return }
        setSync('saving'); let first = true;
        unsub.current = onSnapshot(userDoc(u.uid), snap => {
          if (snap.metadata.hasPendingWrites) return;
          if (!snap.exists()) { if (first) { first = false; setNeedsChoice(true); setReady(true) } return }
          first = false; const d: any = snap.data(); const cur = Sref.current;
          if (cur && modeRef.current === 'cloud' && d.updated && cur.updated === d.updated) { setSync('ok'); setReady(true); return }
          try { const s = migrate(JSON.parse(d.data)); Sref.current = s; setS(s); setMode('cloud'); setSync('ok'); AsyncStorage.removeItem(K.mode) } catch { toast('Данные в облаке повреждены') }
          setReady(true);
        }, e => { setSync('err'); toast('Ошибка синхронизации: ' + e.message); setReady(true) });
      });
      unsubAuth.current = off;
    });
    return () => { alive = false; unsubAuth.current?.(); unsub.current?.() };
  }, []);
  const unsubAuth = useRef<null | (() => void)>(null);

  const chooseFirst = useCallback(async (v: 'local' | 'demo' | 'blank') => {
    let s: State | null = null;
    if (v === 'local') { const raw = await AsyncStorage.getItem(K.state); try { s = raw ? migrate(JSON.parse(raw)) : null } catch { } }
    s = s || (v === 'demo' ? demoState() : blankState()); s.updated = Date.now();
    setNeedsChoice(false); Sref.current = s; setS(s); setMode('cloud'); modeRef.current = 'cloud'; persist(s, 'cloud');
  }, [persist]);

  const startLocal = useCallback(async (kind: 'demo' | 'blank' | 'continue') => {
    let s: State;
    if (kind === 'continue') { const raw = await AsyncStorage.getItem(K.state); try { s = migrate(JSON.parse(raw || '')) } catch { s = blankState() } }
    else s = kind === 'demo' ? demoState() : blankState();
    await AsyncStorage.setItem(K.mode, 'local'); Sref.current = s; setS(s); setMode('local'); modeRef.current = 'local'; setHasLocal(true); persist(s, 'local');
  }, [persist]);

  const signOut = useCallback(async () => {
    if (modeRef.current === 'cloud') { await fbSignOut(auth); return }
    await AsyncStorage.removeItem(K.mode); setS(null); setMode(null);
  }, []);

  const deleteEverything = useCallback(async (): Promise<string | null> => {
    if (modeRef.current === 'cloud' && userRef.current) {
      const u = userRef.current; try { unsub.current?.(); unsub.current = null; await deleteDoc(userDoc(u.uid)); await deleteUser(u); return null }
      catch (e: any) { if (e.code === 'auth/requires-recent-login') { await fbSignOut(auth); return 'Данные удалены. Чтобы удалить сам аккаунт, войдите заново и повторите.' } return e.message }
    }
    await AsyncStorage.multiRemove([K.state, K.mode]); setS(null); setMode(null); setHasLocal(false); return null;
  }, []);

  const theme = pickTheme(S?.settings.theme ?? 'light', sys);
  const c = useMemo(() => S ? new Calc(S) : null, [S]);
  const value: Store = { ready, S, mode, user, sync, theme, c, commit, undo, toast, toasts, startLocal, signOut, deleteEverything, needsChoice, chooseFirst, hasLocal, ui, setMonth: (y, m) => setUi({ y, m }) };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
