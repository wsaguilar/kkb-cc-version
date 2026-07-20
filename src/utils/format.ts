export function fmt(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function percentOptions(): number[] {
  const opts: number[] = [];
  for (let v = 0; v <= 100; v += 10) opts.push(v);
  return opts;
}
