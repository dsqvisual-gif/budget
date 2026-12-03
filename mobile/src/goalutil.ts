import { Goal } from './core';
export const monthsTo = (dl: string) => { if (!dl) return 0; const a = new Date(), [y, m] = dl.split('-').map(Number); return Math.max(1, (y - a.getFullYear()) * 12 + (m - 1) - a.getMonth()) };
export function goalSaved(S: any, c: any, g: Goal) { if (g.wallet && c.W(g.wallet)) { const w = c.W(g.wallet); return c.conv(c.balances()[w.id] || 0, w.currency, g.currency) } return (+g.start || 0) + g.log.reduce((s: number, x: any) => s + x.amount, 0) }

