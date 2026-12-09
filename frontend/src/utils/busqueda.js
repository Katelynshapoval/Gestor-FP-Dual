// Accent- and case-insensitive search used by every list ("garcia" finds
// "García", "x1234567l" finds "X1234567L").
export function normalizar(texto) {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

const PIEZAS = /[^a-z0-9]+/;
const piezas = (texto) => normalizar(texto).split(PIEZAS).filter(Boolean);
const compacto = (texto) => normalizar(texto).replace(/[^a-z0-9]/g, "");

// True when every word of the query is found:
//   · in `campos` (names, titles, text) at the START of a word: «d» finds
//     «Díaz» or «de la Fuente», not «Lasierra»;
//   · or anywhere inside one of `codigos` (DNI/NIE, CIF, email), ignoring
//     spaces, dots and dashes: «5623» finds «65623205L».
// Only fields the user can see in the row belong here: a match on a hidden
// field looks like a bug.
export function coincide(query, campos, codigos = []) {
  const buscadas = piezas(query);
  if (!buscadas.length) return true;
  const palabras = campos.flatMap(piezas);
  const codigosLimpios = codigos.map(compacto).filter(Boolean);
  return buscadas.every(
    (p) => palabras.some((w) => w.startsWith(p)) || codigosLimpios.some((c) => c.includes(p)),
  );
}

// Splits `texto` into [{ texto, marcado }] so the parts that match the query
// can be highlighted: word starts for text, anywhere for a code (`esCodigo`).
export function trozosResaltados(texto, query, { esCodigo = false } = {}) {
  const original = String(texto ?? "");
  const buscadas = piezas(query);
  if (!original || !buscadas.length) return [{ texto: original, marcado: false }];
  // Same length as the original: accents removed letter by letter.
  const plano = [...original].map((ch) => normalizar(ch).charAt(0) || ch.toLowerCase()).join("");
  const marcas = new Array(original.length).fill(false);
  for (const p of buscadas) {
    let desde = 0;
    for (;;) {
      const i = plano.indexOf(p, desde);
      if (i < 0) break;
      const inicioDePalabra = i === 0 || !/[a-z0-9]/.test(plano[i - 1]);
      if (esCodigo || inicioDePalabra) marcas.fill(true, i, i + p.length);
      desde = i + 1;
    }
  }
  const out = [];
  for (let i = 0; i < original.length; i += 1) {
    const ultimo = out[out.length - 1];
    if (ultimo && ultimo.marcado === marcas[i]) ultimo.texto += original[i];
    else out.push({ texto: original[i], marcado: marcas[i] });
  }
  return out;
}
