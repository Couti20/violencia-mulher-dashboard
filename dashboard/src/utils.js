const fmt = (n) => {
  if (n == null) return '—';
  if (typeof n === 'string') return n;
  return n.toLocaleString('pt-BR');
};

const pct = (n, total) => {
  if (!total) return '0%';
  return ((n / total) * 100).toFixed(1) + '%';
};

export { fmt, pct };
