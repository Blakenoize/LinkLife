/**
 * LifeCoins — architecture for a future, entirely local reward economy.
 *
 * STATUS: disabled. There is no shop, no purchase, no payment provider, no
 * paid random draw and no UI. This module only defines the contracts so a
 * future update can add earnable coins and cosmetic items without touching
 * creatures or links:
 *
 *  - The balance lives in its own local ledger (IndexedDB meta key
 *    "lifecoins"), never inside a creature, link or .linklife creature file.
 *  - Coins can only be earned by real game actions (Reward rules).
 *  - Items are cosmetic and never change genetics or rarity.
 */
export const LIFECOINS_ENABLED = false;

export type RewardSource = 'care' | 'evolution' | 'hatch' | 'journey' | 'achievement';

export interface RewardRule {
  source: RewardSource;
  amount: number;
  /** Maximum awards of this rule per local day, to keep it fair and non-grindy. */
  dailyCap: number;
}

export interface CosmeticItem {
  id: string;
  kind: 'habitat-prop' | 'frame' | 'card-style';
  price: number;
}

export interface LedgerEntry {
  /** Unix seconds (device clock). */
  at: number;
  delta: number;
  source: RewardSource | 'spend';
  ref: string;
}

export interface Ledger {
  version: 1;
  entries: LedgerEntry[];
}

export const EMPTY_LEDGER: Ledger = { version: 1, entries: [] };

export function balance(ledger: Ledger): number {
  return ledger.entries.reduce((s, e) => s + e.delta, 0);
}

function dayOf(at: number): number {
  return Math.floor(at / 86400);
}

/** Applies a reward if the rule's daily cap allows it. Pure. */
export function award(ledger: Ledger, rule: RewardRule, at: number, ref: string): Ledger {
  if (!LIFECOINS_ENABLED) return ledger;
  const today = ledger.entries.filter((e) => e.source === rule.source && dayOf(e.at) === dayOf(at)).length;
  if (today >= rule.dailyCap || rule.amount <= 0) return ledger;
  return { ...ledger, entries: [...ledger.entries, { at, delta: Math.floor(rule.amount), source: rule.source, ref }] };
}

/** Spends coins on an item if the balance suffices. Pure. */
export function spend(ledger: Ledger, item: CosmeticItem, at: number): Ledger | null {
  if (!LIFECOINS_ENABLED) return null;
  if (balance(ledger) < item.price) return null;
  return { ...ledger, entries: [...ledger.entries, { at, delta: -item.price, source: 'spend', ref: item.id }] };
}

/** Same algorithm with the feature flag forced on — for tests of the future rules only. */
export const __testing = {
  award(ledger: Ledger, rule: RewardRule, at: number, ref: string): Ledger {
    const today = ledger.entries.filter((e) => e.source === rule.source && dayOf(e.at) === dayOf(at)).length;
    if (today >= rule.dailyCap || rule.amount <= 0) return ledger;
    return { ...ledger, entries: [...ledger.entries, { at, delta: Math.floor(rule.amount), source: rule.source, ref }] };
  },
};
