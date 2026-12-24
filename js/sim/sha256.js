// SHA-256 (vrai calcul, en quelques lignes) : l'empreinte d'un texte.
export function sha256(t) {
  const K = [], H = []; const pr = (n) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }; const fr = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
  for (let n = 2; K.length < 64; n++) if (pr(n)) { if (H.length < 8) H.push(fr(Math.sqrt(n))); K.push(fr(Math.cbrt(n))); }
  const b = [...new TextEncoder().encode(t)], l = b.length * 8; b.push(128); while (b.length % 64 !== 56) b.push(0); for (let i = 7; i >= 0; i--) b.push(Math.floor(l / 2 ** (8 * i)) & 255);
  const R = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < b.length; o += 64) {
    const w = []; for (let i = 0; i < 64; i++) w[i] = i < 16 ? (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3] : ((R(w[i - 2], 17) ^ R(w[i - 2], 19) ^ (w[i - 2] >>> 10)) + w[i - 7] + (R(w[i - 15], 7) ^ R(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 16]) | 0;
    let [a, B, c, d, e, f, g, h] = H; for (let i = 0; i < 64; i++) { const x = (h + (R(e, 6) ^ R(e, 11) ^ R(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, y = ((R(a, 2) ^ R(a, 13) ^ R(a, 22)) + ((a & B) ^ (a & c) ^ (B & c))) | 0; h = g; g = f; f = e; e = (d + x) | 0; d = c; c = B; B = a; a = (x + y) | 0; }
    [a, B, c, d, e, f, g, h].forEach((x, i) => { H[i] = (H[i] + x) | 0; });
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
