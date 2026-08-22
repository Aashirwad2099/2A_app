/**
 * Quick unit checks for prize split helper.
 * Run: npx tsx scripts/verify-settlement.ts
 */
import { splitPrize } from '../src/modules/contests/settlement.service.js';

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`OK: ${msg}`);
}

assert(JSON.stringify(splitPrize(100, 1)) === JSON.stringify([100]), 'single winner 100');
assert(JSON.stringify(splitPrize(10, 2)) === JSON.stringify([5, 5]), 'tie split 10');
{
  const s = splitPrize(10, 3);
  assert(s.length === 3, '3-way length');
  assert(Math.abs(s.reduce((a, b) => a + b, 0) - 10) < 0.001, '3-way sums to 10');
  assert(s[0] >= s[1], 'remainder to first');
}

console.log('\nSettlement helpers OK');
