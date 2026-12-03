import React, { useMemo, useRef, useState } from 'react';
import { View, ScrollView, Pressable, Text, PanResponder, Animated, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../../src/store';
import { T, Icon, IcBox, Bar, tap } from '../../src/ui';
import { MonthNav, SecHead } from '../../src/parts';
import { fmt, mRange, plural, WTYPES, Category, Wallet } from '../../src/core';
import { F, BRAND } from '../../src/theme';

type Rect = { x: number; y: number; w: number; h: number };

export default function Overview() {
  const { c, S, ui, theme } = useStore(); const ins = useSafeAreaInsets(); const { width: W, height: H } = useWindowDimensions();
  const [gridH, setGridH] = useState(0); const small = H < 720;
  // ---- перетаскивание: удерживаем счёт → тянем на категорию (расход/доход) или на другой счёт (перевод)
  const [drag, setDrag] = useState<Wallet | null>(null); const [hover, setHover] = useState<string | null>(null);
  const dragId = useRef<string | null>(null); const hoverRef = useRef<string | null>(null); const moved = useRef(false);
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const refs = useRef(new Map<string, any>()); const rects = useRef<Record<string, Rect>>({});
  const reg = (k: string) => (r: any) => { if (r) refs.current.set(k, r); else refs.current.delete(k) };
  const measureAll = () => { rects.current = {}; refs.current.forEach((r, k) => r?.measureInWindow?.((x: number, y: number, w: number, h: number) => { rects.current[k] = { x, y, w, h } })) };
  const hit = (x: number, y: number) => { for (const k in rects.current) { const r = rects.current[k]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return k } return null };
  const finish = (drop: boolean) => {
    const id = dragId.current, k = hoverRef.current; dragId.current = null; hoverRef.current = null; moved.current = false; setDrag(null); setHover(null);
    if (!drop || !id || !k || !S) return; const [kind, tid] = k.split(':');
    if (kind === 'c') { const ca = S.categories.find(x => x.id === tid); if (ca) router.push({ pathname: '/tx', params: { type: ca.kind, wallet: id, cat: tid } }) }
    else if (tid !== id) router.push({ pathname: '/tx', params: { type: 'transfer', wallet: id, to: tid } });
  };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: () => !!dragId.current,
    onMoveShouldSetPanResponder: () => !!dragId.current,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { moved.current = true },
    onPanResponderMove: (_e, g) => {
      pos.setValue({ x: g.moveX - 70, y: g.moveY - 34 });
      let k = hit(g.moveX, g.moveY); if (k === 'w:' + dragId.current) k = null;
      if (k !== hoverRef.current) { hoverRef.current = k; setHover(k); if (k) tap() }
    },
    onPanResponderRelease: () => finish(true),
    onPanResponderTerminate: () => finish(false),
  }), [S]);
  const startDrag = (w: Wallet, e: any) => {
    const { pageX, pageY } = e.nativeEvent; dragId.current = w.id; moved.current = false; pos.setValue({ x: pageX - 70, y: pageY - 34 });
    measureAll(); setDrag(w); tap();
  };
  const pressOut = () => setTimeout(() => { if (dragId.current && !moved.current) finish(false) }, 60);

  if (!c || !S) return null;
  const r = mRange(ui.y, ui.m), st = c.stats(r), bal = c.balances(), tot = c.totalBal(bal);
  const ex = c.byCat(r, 'expense'), inc = c.byCat(r, 'income'); const ws = c.activeW(); const nWal = ws.filter(w => !w.excluded).length;
  const exp = S.categories.filter(x => x.kind === 'expense');
  // расходы как на сайте: два ряда компактных плиток, листаются вбок (видно ~4 колонки)
  const GAP = 6; const rows = 2; const tw = (W - 32 - 18) / 4.3; const th = gridH ? Math.max(48, Math.min(86, (gridH - GAP) / 2)) : 80;
  const tmode = th >= 74 ? 'big' : th >= 60 ? 'mid' : 'mini';
  const cols: Category[][] = []; for (let i = 0; i < exp.length; i += rows) cols.push(exp.slice(i, i + rows));
  const newTx = (p: any) => { tap(); router.push({ pathname: '/tx', params: p }) };
  const hl = (k: string) => hover === k ? { borderWidth: 2, borderColor: theme.acc, transform: [{ scale: 1.05 }] } : null;
  const scroll = !drag;

  return <View style={{ flex: 1, backgroundColor: theme.bg }} {...responder.panHandlers}>
    <View style={{ flex: 1, paddingTop: ins.top + 6, paddingHorizontal: 16, paddingBottom: 24 }}>
      <MonthNav />
      {/* синяя карточка баланса */}
      <View style={{ marginTop: 8, backgroundColor: BRAND.blue, borderRadius: 22, padding: 14, paddingBottom: 10, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -34, top: -34, width: 100, height: 100, borderRadius: 50, backgroundColor: BRAND.lime }} />
        <Text style={{ fontFamily: F.r, fontSize: 13, color: '#ffffffc0' }}>Всего на счетах · {nWal} {plural(nWal, 'счёт', 'счёта', 'счетов')}</Text>
        <Text style={{ fontFamily: F.h, fontSize: small ? 24 : 27, color: '#fff', letterSpacing: -0.6, marginTop: 2 }} numberOfLines={1} adjustsFontSizeToFit>{fmt(tot, c.B)}</Text>
        <View style={{ flexDirection: 'row', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: '#ffffff38', gap: 8 }}>
          {[['Доходы', fmt(st.inc, c.B, true), BRAND.lime], ['Расходы', fmt(-st.exp, c.B), '#fff'], ['Итог', fmt(st.net, c.B, true), '#fff']].map(([l, v, col]) =>
            <View key={l} style={{ flex: 1 }}><Text style={{ fontFamily: F.r, fontSize: 12, color: '#ffffffb8' }}>{l}</Text><Text style={{ fontFamily: F.b, fontSize: 14, color: col }} numberOfLines={1} adjustsFontSizeToFit>{v}</Text></View>)}
        </View>
      </View>

      <SecHead title="Счета" onEdit={() => router.push('/wallets')} />
      <T v="tiny" n={1} style={{ marginTop: -6, marginBottom: 6 }} adjustsFontSizeToFit>Удерживайте счёт и тяните на категорию или счёт</T>
      <ScrollView horizontal scrollEnabled={scroll} showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
        {ws.map(w => <Pressable key={w.id} ref={reg('w:' + w.id)} collapsable={false} onPress={() => newTx({ wallet: w.id })} onLongPress={e => startDrag(w, e)} delayLongPress={280} onPressOut={pressOut}
          style={({ pressed }) => [{ width: 146, backgroundColor: theme.panel, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: 3, borderTopColor: w.color, opacity: drag?.id === w.id ? .35 : pressed ? .85 : 1 }, hl('w:' + w.id)]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name={WTYPES[w.type]?.[1] || 'card'} size={16} color={w.color} /><T v="label" c={theme.mute} n={1} style={{ fontSize: 13, flex: 1 }}>{w.name}</T></View>
          <T v="b" n={1} style={{ fontSize: 17, marginTop: 4 }} adjustsFontSizeToFit>{fmt(bal[w.id], w.currency)}</T>
        </Pressable>)}
        <Pressable onPress={() => router.push('/wallet')} style={{ width: 58, borderRadius: 18, borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.line, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" color={theme.mute} /></Pressable>
      </ScrollView>

      <SecHead title="Доходы" onEdit={() => router.push({ pathname: '/cats', params: { kind: 'income' } })} />
      <ScrollView horizontal scrollEnabled={scroll} showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
        {S.categories.filter(x => x.kind === 'income').map(ca => <Pressable key={ca.id} ref={reg('c:' + ca.id)} collapsable={false} onPress={() => newTx({ type: 'income', cat: ca.id })}
          style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.panel, borderRadius: 16, paddingVertical: 7, paddingLeft: 9, paddingRight: 14, opacity: pressed ? .85 : 1 }, hl('c:' + ca.id)]}>
          <IcBox name={ca.icon} color={ca.color} size={28} />
          <View><T v="label" c={theme.mute} style={{ fontSize: 12.5 }}>{ca.name}</T><T v="b" style={{ fontSize: 14 }}>{fmt(inc[ca.id]?.v || 0, c.B)}</T></View>
        </Pressable>)}
      </ScrollView>

      <SecHead title="Расходы" onEdit={() => router.push({ pathname: '/cats', params: { kind: 'expense' } })} />
      <View style={{ flex: 1 }} onLayout={e => setGridH(e.nativeEvent.layout.height)}>
        <ScrollView horizontal scrollEnabled={scroll} showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: GAP }}>
          {cols.map((col, i) => <View key={i} style={{ gap: GAP }}>
            {col.map(ca => { const v = ex[ca.id]?.v || 0; const over = ca.limit > 0 && v > ca.limit;
              return <Pressable key={ca.id} ref={reg('c:' + ca.id)} collapsable={false} onPress={() => newTx({ type: 'expense', cat: ca.id })}
                style={({ pressed }) => [{ width: tw, height: th, backgroundColor: theme.panel, borderRadius: 14, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed ? .85 : 1 }, hl('c:' + ca.id)]}>
                {tmode !== 'mini' ? <IcBox name={ca.icon} color={ca.color} size={tmode === 'big' ? 30 : 22} /> : null}
                <T v="label" c={theme.mute} n={1} style={{ fontSize: 11.5 }} adjustsFontSizeToFit minimumFontScale={.8}>{ca.name}</T>
                <T v="b" c={over ? theme.bad : theme.ink} n={1} style={{ fontSize: 12.5 }} adjustsFontSizeToFit>{fmt(v, c.B)}</T>
                {ca.limit && tmode === 'big' ? <Bar p={v / ca.limit * 100} color={over ? theme.bad : ca.color} h={3} style={{ width: '80%' }} /> : null}
              </Pressable> })}
          </View>)}
          <Pressable onPress={() => router.push({ pathname: '/cat', params: { kind: 'expense' } })} style={({ pressed }) => ({ width: tw, height: th, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.line, alignItems: 'center', justifyContent: 'center', gap: 4, opacity: pressed ? .7 : 1 })}>
            <Icon name="plus" color={theme.mute} /><T v="tiny" c={theme.mute}>Категория</T>
          </Pressable>
        </ScrollView>
      </View>
    </View>

    {/* «призрак» перетаскиваемого счёта */}
    {drag ? <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, transform: [{ translateX: pos.x }, { translateY: pos.y }, { rotate: '-3deg' }], width: 146, backgroundColor: theme.panel, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 3, borderTopColor: drag.color, shadowColor: '#000', shadowOpacity: .25, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 12 }}>
      <T v="label" c={theme.mute} n={1} style={{ fontSize: 13 }}>{drag.name}</T>
      <T v="b" n={1} style={{ fontSize: 17, marginTop: 4 }}>{fmt(bal[drag.id], drag.currency)}</T>
    </Animated.View> : null}
    {drag ? <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 14, backgroundColor: theme.ink, borderRadius: 14, padding: 12 }}>
      <Text style={{ fontFamily: F.m, fontSize: 14, color: theme.bg, textAlign: 'center' }}>{hover ? (hover.startsWith('c:') ? 'Отпустите — запишем операцию' : 'Отпустите — сделаем перевод') : 'Тяните на категорию или другой счёт'}</Text>
    </View> : null}
  </View>;
}
