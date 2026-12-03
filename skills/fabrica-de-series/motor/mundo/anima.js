const mix = (a, b, u) => a + (b - a) * u;
export const limita = (u) => Math.min(1, Math.max(0, u));
export const suave = (u) => { u = limita(u); return u * u * (3 - 2 * u); };

// Resposta livre de uma mola subamortecida. Frequência em rad/s.
export function mola(t, deslocamento = 1, velocidade = 0, amortecimento = 5, frequencia = 12) {
  if (t <= 0) return deslocamento;
  return Math.exp(-amortecimento * t) * (deslocamento * Math.cos(frequencia * t) +
    (velocidade + amortecimento * deslocamento) / frequencia * Math.sin(frequencia * t));
}

export function overshoot(u, intensidade = 0.7) {
  const x = limita(u) - 1;
  return 1 + x * x * ((intensidade + 1) * x + intensidade);
}

function hash(x, y, semente) {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(semente, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 2147483648 - 1;
}

export function ruido2D(x, y, semente = 1) {
  const i = Math.floor(x), j = Math.floor(y);
  const u = suave(x - i), v = suave(y - j);
  return mix(mix(hash(i, j, semente), hash(i + 1, j, semente), u),
    mix(hash(i, j + 1, semente), hash(i + 1, j + 1, semente), u), v);
}

export const ruido1D = (x, semente = 1) => ruido2D(x, 0, semente);

// Amostra histórica ponderada. Aceita saltos no tempo e render fora de ordem.
export function segueComAtraso(trajetoria, t, atraso = 0.15) {
  return (trajetoria(t - atraso * 0.5) + 2 * trajetoria(t - atraso) +
    trajetoria(t - atraso * 1.5)) / 4;
}
