// Модель данных и расчёты — один в один с сайтом KOIIIELEK.
// Данные хранятся в том же формате (документ users/{uid}, поле data = JSON),
// поэтому сайт и приложение видят одни и те же счета и операции.

export type Kind = 'expense' | 'income';
export interface Sub { id: string; name: string }
export interface Category { id: string; kind: Kind; name: string; icon: string; color: string; limit: number; subs: Sub[] }
export interface Wallet { id: string; name: string; type: string; currency: string; initial: number; color: string; archived?: boolean; excluded?: boolean }
export interface Tx {
  id: string; ts?: number; type: 'expense' | 'income' | 'transfer' | 'goal' | 'debt'; date: string; amount: number; wallet: string;
  cat?: string | null; sub?: string | null; note?: string; base?: number; to?: string; toAmount?: number; fee?: number;
  ref?: string; dir?: number; inst?: string;
}
export interface PlanPay { n: number; date: string; amount: number; txId: string | null }
export interface Plan { id: string; name: string; total: number; months: number; monthly: number; start: string; currency: string; wallet: string | null; cat?: string; payments: PlanPay[]; closed: boolean }
export interface Goal { id: string; name: string; target: number; currency: string; start: number; deadline: string; color: string; wallet: string | null; log: { id: string; date: string; amount: number; txId: string | null }[] }
export interface Debt { id: string; kind: 'lent' | 'borrowed'; person: string; amount: number; currency: string; date: string; due: string; note: string; payments: { id: string; date: string; amount: number; wallet: string | null; txId: string | null }[]; closed: boolean; txId: string | null }
export interface Settings { themeSet?: boolean; base: string; theme: 'system' | 'light' | 'dark'; rates: Record<string, number>; ratesAt: string; ratesSrc: string; curs: string[] }
export interface State { v: number; updated: number; settings: Settings; wallets: Wallet[]; categories: Category[]; txs: Tx[]; goals: Goal[]; debts: Debt[]; plans: Plan[] }

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const today = () => iso(new Date());
export const parseD = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) };
export const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
export const MONTHS_G = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export const MSHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
export const WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
export const CUR: Record<string, string> = { KZT: '₸', RUB: '₽', USD: '$', EUR: '€', UZS: 'сум', KGS: 'сом', TRY: '₺', CNY: '¥', GBP: '£', AED: 'AED', GEL: '₾', BYN: 'Br', UAH: '₴', AMD: '֏', AZN: '₼', TJS: 'смн', THB: '฿', JPY: '¥', KRW: '₩', CHF: 'CHF', PLN: 'zł' };
export const CURN: Record<string, string> = { KZT: 'Тенге', RUB: 'Рубль', USD: 'Доллар США', EUR: 'Евро', UZS: 'Сум', KGS: 'Сом', TRY: 'Лира', CNY: 'Юань', GBP: 'Фунт', AED: 'Дирхам', GEL: 'Лари', BYN: 'Бел. рубль', UAH: 'Гривна', AMD: 'Драм', AZN: 'Манат', TJS: 'Сомони', THB: 'Бат', JPY: 'Иена', KRW: 'Вона', CHF: 'Франк', PLN: 'Злотый' };
export const DEF_RATES: Record<string, number> = { USD: 1, KZT: 515, RUB: 80, EUR: .86, UZS: 12100, KGS: 87.4, TRY: 42.5, CNY: 7.1, GBP: .75, AED: 3.6725, GEL: 2.7, BYN: 2.95, UAH: 42, AMD: 385, AZN: 1.7, TJS: 9.4, THB: 32.5, JPY: 150, KRW: 1400, CHF: .8, PLN: 3.65 };
export const COLORS = ['#c8371e', '#e07b29', '#d9a521', '#5d9c3b', '#2b8a6e', '#1f8fb0', '#2f6fc0', '#5a55c4', '#9b4fb8', '#c8467f', '#7a6a58', '#56606b'];
export const WTYPES: Record<string, [string, string]> = { card: ['Карта', 'card'], cash: ['Наличные', 'cash'], bank: ['Вклад', 'bank'], save: ['Копилка', 'piggy'], other: ['Другое', 'coins'] };
export const sym = (c: string) => CUR[c] || c;

// форматирование чисел без Intl (одинаково на iOS, Android и web)
function group(n: number) {
  const neg = n < 0; n = Math.abs(n);
  const r = Math.round(n * 100) / 100; const int = Math.floor(r); const frac = Math.round((r - int) * 100);
  const s = String(int).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return (neg ? '-' : '') + s + (frac ? ',' + String(frac).padStart(2, '0').replace(/0$/, '') : '');
}
export function fmt(a: number, cur: string, sign?: boolean) {
  const v = Math.round((+a || 0) * 100) / 100; const p = v < 0 ? '−' : (sign && v > 0 ? '+' : '');
  return p + group(Math.abs(v)) + ' ' + sym(cur);
}
export function fmtNum(a: number) { return group(a) }
export function calc(str: string): number {
  const s = String(str ?? '').replace(/[\s ]/g, '').replace(/,/g, '.'); if (!s) return 0;
  if (!/^[\d.+\-*/]+$/.test(s)) return NaN; const terms = s.match(/[+\-]?[^+\-]+/g); if (!terms) return NaN; let sum = 0;
  for (const term of terms) { const parts = term.replace(/^[+\-]/, '').split(/([*/])/); let v = parseFloat(parts[0]); for (let i = 1; i < parts.length; i += 2) { const n = parseFloat(parts[i + 1]); v = parts[i] === '*' ? v * n : v / n } if (term[0] === '-') v = -v; sum += v }
  return isFinite(sum) ? Math.round(sum * 100) / 100 : NaN;
}
export const plural = (n: number, a: string, b: string, c: string) => { n = Math.abs(n) % 100; const n1 = n % 10; return n > 10 && n < 20 ? c : n1 > 1 && n1 < 5 ? b : n1 === 1 ? a : c };
export const convR = (a: number, f: string, t: string, R: Record<string, number>) => f === t ? a : a / (R[f] || 1) * (R[t] || 1);
export const mRange = (y: number, m: number): [string, string] => [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
export const inR = (t: { date: string }, r: [string, string]) => t.date >= r[0] && t.date <= r[1];
export const sortTx = (a: Tx, b: Tx) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0);
export const addMonths = (d: string, i: number) => { const x = parseD(d); const y = x.getFullYear(), m = x.getMonth() + i; const last = new Date(y, m + 1, 0).getDate(); return iso(new Date(y, m, Math.min(x.getDate(), last))) };
export function dayLabel(d: string) { const t = today(), y = iso(new Date(Date.now() - 864e5)); if (d === t) return 'Сегодня'; if (d === y) return 'Вчера'; const x = parseD(d); return `${x.getDate()} ${MONTHS_G[x.getMonth()]}${x.getFullYear() !== new Date().getFullYear() ? ' ' + x.getFullYear() : ''}, ${WD[x.getDay()]}` }
export const dShort = (d: string) => { if (!d) return ''; const x = parseD(d); return `${x.getDate()} ${MONTHS_G[x.getMonth()]} ${x.getFullYear()}` };
export const dShortNoY = (d: string) => { const x = parseD(d); return `${x.getDate()} ${MONTHS_G[x.getMonth()]}${x.getFullYear() !== new Date().getFullYear() ? ' ' + x.getFullYear() : ''}` };

export function blankCats(): Category[] {
  const C = (kind: Kind, name: string, icon: string, color: string, subs: string[] = [], limit = 0): Category => ({ id: uid(), kind, name, icon, color, limit, subs: subs.map(n => ({ id: uid(), name: n })) });
  return [
    C('expense', 'Продукты', 'cart', '#e07b29', ['Супермаркет', 'Рынок', 'Доставка']), C('expense', 'Кафе и рестораны', 'coffee', '#c8467f', ['Кофе', 'Обеды', 'Рестораны']),
    C('expense', 'Транспорт', 'bus', '#2f6fc0', ['Такси', 'Общественный', 'Бензин']), C('expense', 'Дом и ЖКУ', 'home', '#7a6a58', ['Аренда', 'Коммунальные', 'Интернет']),
    C('expense', 'Здоровье', 'health', '#c8371e', ['Аптека', 'Врачи', 'Спорт']), C('expense', 'Одежда', 'clothes', '#9b4fb8'),
    C('expense', 'Развлечения', 'ticket', '#5a55c4', ['Кино', 'Подписки', 'Хобби']), C('expense', 'Связь', 'phone', '#2b8a6e'), C('expense', 'Подарки', 'gift', '#d9a521'),
    C('expense', 'Образование', 'book', '#56606b'), C('expense', 'Путешествия', 'plane', '#1f8fb0'), C('expense', 'Питомцы', 'paw', '#a0522d'), C('expense', 'Прочее', 'dots', '#7d776f'),
    C('income', 'Зарплата', 'salary', '#2b7549'), C('income', 'Подработка', 'coins', '#5d9c3b'), C('income', 'Проценты', 'bank', '#2b8a6e'), C('income', 'Подарки', 'gift', '#d9a521'), C('income', 'Прочее', 'dots', '#7d776f')];
}
export function blankState(): State {
  return {
    v: 1, updated: Date.now(), settings: { base: 'KZT', theme: 'light', themeSet: true, rates: { ...DEF_RATES }, ratesAt: '', ratesSrc: 'примерные значения', curs: ['KZT', 'USD', 'EUR', 'RUB'] },
    wallets: [{ id: uid(), name: 'Карта', type: 'card', currency: 'KZT', initial: 0, color: '#2f6fc0' }, { id: uid(), name: 'Наличные', type: 'cash', currency: 'KZT', initial: 0, color: '#5d9c3b' }],
    categories: blankCats(), txs: [], goals: [], debts: [], plans: []
  };
}
export function migrate(o: any): State {
  o = o && typeof o === 'object' ? o : {}; const b = blankState();
  const hadSet = !!(o.settings && o.settings.themeSet); o.settings = { ...b.settings, ...(o.settings || {}) }; if (!hadSet) { o.settings.theme = 'light'; o.settings.themeSet = true } o.settings.rates = { ...DEF_RATES, ...(o.settings.rates || {}) };
  for (const k of ['wallets', 'categories', 'txs', 'goals', 'debts', 'plans']) if (!Array.isArray(o[k])) o[k] = k === 'categories' ? b.categories : [];
  o.categories.forEach((c: any) => { c.subs = Array.isArray(c.subs) ? c.subs : []; c.limit = +c.limit || 0 });
  o.goals.forEach((g: any) => g.log = Array.isArray(g.log) ? g.log : []); o.debts.forEach((d: any) => d.payments = Array.isArray(d.payments) ? d.payments : []);
  o.plans.forEach((p: any) => { p.payments = Array.isArray(p.payments) ? p.payments : []; p.months = +p.months || 1; p.monthly = +p.monthly || 0; p.total = +p.total || p.monthly * p.months });
  o.txs = o.txs.filter((t: any) => t && t.id && t.date && isFinite(+t.amount)); o.updated = o.updated || Date.now(); delete o._u; return o as State;
}
export function recalcBase(s: State) { for (const t of s.txs) if (t.type === 'income' || t.type === 'expense') { const w = s.wallets.find(x => x.id === t.wallet); t.base = convR(t.amount, w ? w.currency : s.settings.base, s.settings.base, s.settings.rates) } }

export function demoState(): State {
  const s = blankState(); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const R = (a: number, b: number) => Math.round((a + rnd() * (b - a)) / 100) * 100;
  const now0 = new Date();
  const W = (name: string, type: string, currency: string, initial: number, color: string): Wallet => ({ id: uid(), name, type, currency, initial, color });
  const card = W('Основная карта', 'card', 'KZT', 140000, '#2f6fc0'), cash = W('Наличные', 'cash', 'KZT', 18000, '#5d9c3b'), dep = W('Депозит', 'bank', 'KZT', 850000, '#7a6a58'), usd = W('Доллары', 'cash', 'USD', 900, '#2b8a6e');
  s.wallets = [card, cash, dep, usd];
  const cat = (k: Kind, n: string) => s.categories.find(c => c.kind === k && c.name === n);
  const lim: Record<string, number> = { 'Продукты': 160000, 'Кафе и рестораны': 45000, 'Транспорт': 35000, 'Развлечения': 30000, 'Одежда': 40000 };
  s.categories.forEach(c => { if (lim[c.name] && c.kind === 'expense') c.limit = lim[c.name] });
  const td = today(); let ts = 1;
  const add = (type: Kind, date: string, amount: number, w: Wallet, cn: string, sn?: string | null, note?: string) => { if (date > td) return; const c = cat(type, cn); const sb = c && sn ? c.subs.find(x => x.name === sn) : null; s.txs.push({ id: uid(), ts: ts++, type, date, amount, wallet: w.id, cat: c?.id || null, sub: sb?.id || null, note: note || '' }) };
  const tr = (date: string, from: Wallet, to: Wallet, amount: number, toAmount?: number) => { if (date > td) return; s.txs.push({ id: uid(), ts: ts++, type: 'transfer', date, amount, wallet: from.id, to: to.id, toAmount: toAmount ?? amount, fee: 0, note: '' }) };
  for (let k = 3; k >= 0; k--) {
    const base = new Date(now0.getFullYear(), now0.getMonth() - k, 1); const y = base.getFullYear(), m = base.getMonth(); const span = k === 0 ? Math.max(1, now0.getDate()) : 28; const rd = () => 1 + Math.floor(rnd() * span); const d = (n: number) => iso(new Date(y, m, n));
    add('income', d(1), 650000, card, 'Зарплата', null, 'Оклад'); add('income', d(18), R(40000, 120000), card, 'Подработка', null, 'Фриланс-проект');
    add('expense', d(2), 180000, card, 'Дом и ЖКУ', 'Аренда'); add('expense', d(10), R(18000, 32000), card, 'Дом и ЖКУ', 'Коммунальные'); add('expense', d(12), 6990, card, 'Дом и ЖКУ', 'Интернет'); add('expense', d(7), 5500, card, 'Связь');
    for (let i = 0; i < 11; i++) add('expense', d(rd()), R(2500, 19000), rnd() < .8 ? card : cash, 'Продукты', ['Супермаркет', 'Рынок', 'Доставка'][Math.floor(rnd() * 3)]);
    for (let i = 0; i < 6; i++) add('expense', d(rd()), R(1500, 9000), rnd() < .6 ? card : cash, 'Кафе и рестораны', ['Кофе', 'Обеды', 'Рестораны'][Math.floor(rnd() * 3)]);
    for (let i = 0; i < 8; i++) add('expense', d(rd()), R(900, 3800), card, 'Транспорт', rnd() < .7 ? 'Такси' : 'Общественный');
    add('expense', d(14), 3990, card, 'Развлечения', 'Подписки', 'Музыка и кино'); add('expense', d(rd()), R(4000, 15000), card, 'Развлечения', 'Кино');
    if (rnd() < .7) add('expense', d(rd()), R(6000, 22000), card, 'Здоровье', 'Аптека'); if (rnd() < .6) add('expense', d(rd()), R(12000, 45000), card, 'Одежда'); if (rnd() < .5) add('expense', d(rd()), R(8000, 25000), card, 'Подарки');
    add('income', d(28), R(5500, 7000), dep, 'Проценты'); tr(d(1), card, cash, 60000); tr(d(3), card, dep, 100000);
    if (k === 1) tr(d(20), usd, card, 200, Math.round(200 * DEF_RATES.KZT * .99));
  }
  const mAhead = (n: number) => iso(new Date(now0.getFullYear(), now0.getMonth() + n, 1));
  s.goals = [{ id: uid(), name: 'Отпуск летом', target: 900000, currency: 'KZT', start: 260000, deadline: mAhead(7), color: '#1f8fb0', wallet: null, log: [] },
  { id: uid(), name: 'Подушка безопасности', target: 2400000, currency: 'KZT', start: 0, deadline: mAhead(14), color: '#7a6a58', wallet: dep.id, log: [] }];
  s.debts = [{ id: uid(), kind: 'lent', person: 'Айгерим', amount: 50000, currency: 'KZT', date: iso(new Date(now0.getFullYear(), now0.getMonth() - 1, 12)), due: mAhead(1), note: 'до зарплаты', payments: [{ id: uid(), date: iso(new Date(now0.getFullYear(), now0.getMonth(), 1)), amount: 20000, wallet: null, txId: null }], closed: false, txId: null },
  { id: uid(), kind: 'borrowed', person: 'Брат', amount: 300, currency: 'USD', date: iso(new Date(now0.getFullYear(), now0.getMonth() - 2, 3)), due: '', note: 'на ремонт ноутбука', payments: [], closed: false, txId: null }];
  const pc: Category = { id: uid(), kind: 'expense', name: 'Рассрочки', icon: 'cal', color: '#1C46F5', limit: 0, subs: [] }; s.categories.splice(4, 0, pc);
  const mk = (name: string, total: number, months: number, ago: number, day: number, paid: number): Plan => {
    const st = iso(new Date(now0.getFullYear(), now0.getMonth() - ago, day)); const p: Plan = { id: uid(), name, total, months, monthly: Math.ceil(total / months), start: st, currency: 'KZT', wallet: card.id, cat: pc.id, payments: [], closed: false };
    for (let i = 0; i < paid; i++) { const d = iso(new Date(now0.getFullYear(), now0.getMonth() - ago + i, day)); if (d > td) break; const t: Tx = { id: uid(), ts: ts++, type: 'expense', date: d, amount: p.monthly, wallet: card.id, cat: pc.id, sub: null, note: `${name} · платёж ${i + 1}/${months}`, inst: p.id }; s.txs.push(t); p.payments.push({ n: i, date: d, amount: p.monthly, txId: t.id }) }
    return p;
  };
  s.plans = [mk('iPhone 16 · Kaspi Red', 540000, 12, 3, 10, 4), mk('Диван · Halyk Market', 240000, 6, 2, 1, 1)];
  recalcBase(s); return s;
}

// ---------- расчёты над состоянием ----------
export class Calc {
  constructor(public S: State) { }
  get B() { return this.S.settings.base }
  conv = (a: number, f: string, t: string) => convR(a, f, t, this.S.settings.rates);
  W = (id?: string | null) => this.S.wallets.find(w => w.id === id);
  Cat = (id?: string | null) => this.S.categories.find(c => c.id === id);
  Sub = (c: Category | undefined, id?: string | null) => c ? c.subs.find(x => x.id === id) : undefined;
  activeW = () => this.S.wallets.filter(w => !w.archived);
  balances() {
    const b: Record<string, number> = {}; for (const w of this.S.wallets) b[w.id] = +w.initial || 0; const add = (id: string | undefined, v: number) => { if (id && id in b) b[id] += v };
    for (const t of this.S.txs) {
      switch (t.type) {
        case 'income': add(t.wallet, t.amount); break; case 'expense': add(t.wallet, -t.amount); break;
        case 'transfer': add(t.wallet, -(t.amount + (+(t.fee || 0)))); add(t.to, +(t.toAmount || 0)); break;
        default: add(t.wallet, (t.dir || 0) * t.amount);
      }
    } return b;
  }
  totalBal(b: Record<string, number>) { return this.S.wallets.filter(w => !w.archived && !w.excluded).reduce((s, w) => s + this.conv(b[w.id] || 0, w.currency, this.B), 0) }
  stats(r: [string, string]) { let inc = 0, exp = 0; for (const t of this.S.txs) if (inR(t, r)) { if (t.type === 'income') inc += t.base || 0; else if (t.type === 'expense') exp += t.base || 0 } return { inc, exp, net: inc - exp } }
  byCat(r: [string, string], kind: Kind) { const m: Record<string, { v: number; subs: Record<string, number> }> = {}; for (const t of this.S.txs) if (t.type === kind && inR(t, r)) { const k = t.cat && this.Cat(t.cat) ? t.cat : '_'; (m[k] = m[k] || { v: 0, subs: {} }).v += t.base || 0; const sk = t.sub || '_'; m[k].subs[sk] = (m[k].subs[sk] || 0) + (t.base || 0) } return m }
  schedule(p: Plan) { const out: { n: number; due: string; amount: number; pay?: PlanPay; state: 'paid' | 'late' | 'wait' }[] = []; const n = Math.max(1, p.months | 0); for (let i = 0; i < n; i++) { const amt = i < n - 1 ? p.monthly : (Math.max(0, Math.round((p.total - p.monthly * (n - 1)) * 100) / 100) || p.monthly); const pay = p.payments.find(x => x.n === i); const due = addMonths(p.start, i); out.push({ n: i, due, amount: amt, pay, state: pay ? 'paid' : due < today() ? 'late' : 'wait' }) } return out }
  planPaid = (p: Plan) => p.payments.reduce((s, x) => s + x.amount, 0);
  planNext = (p: Plan) => this.schedule(p).find(x => !x.pay);
  lateCount = () => this.S.plans.filter(p => !p.closed).reduce((s, p) => s + this.schedule(p).filter(x => x.state === 'late').length, 0);
}

// ---------- изменения состояния (мутируют переданную копию) ----------
export function removeTx(S: State, id: string) {
  const t = S.txs.find(x => x.id === id); S.txs = S.txs.filter(x => x.id !== id); if (!t) return;
  if (t.inst) { const p = S.plans.find(x => x.id === t.inst); if (p) { p.payments = p.payments.filter(x => x.txId !== id); p.closed = p.payments.length >= p.months } }
  if (t.type === 'goal') { const g = S.goals.find(x => x.id === t.ref); if (g) g.log = g.log.filter(l => l.txId !== id) }
  if (t.type === 'debt') { const d = S.debts.find(x => x.id === t.ref); if (d) { d.payments = d.payments.filter(p => p.txId !== id); if (d.txId === id) d.txId = null } }
}
export function planCat(S: State) { let c = S.categories.find(x => x.kind === 'expense' && x.name === 'Рассрочки'); if (!c) { c = { id: uid(), kind: 'expense', name: 'Рассрочки', icon: 'cal', color: '#1C46F5', limit: 0, subs: [] }; S.categories.push(c) } return c.id }
export function annuity(P: number, n: number, rate: number) { const r = rate / 1200; return r > 0 ? P * r / (1 - Math.pow(1 + r, -n)) : P / n }

export const debtLeft = (d: Debt) => Math.max(0, d.amount - d.payments.reduce((s, p) => s + p.amount, 0));
