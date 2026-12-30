// The ledger stores 1 unit per yen. Show a conservative balance, but never lose change.
export const points = units => (Math.trunc(units/100)/10).toFixed(1);
export const delta = units => (units/1000).toFixed(units%100===0 ? 1 : units%10===0 ? 2 : 3);
