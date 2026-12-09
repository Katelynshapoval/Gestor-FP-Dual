// The email text as a tree, for the visual editor. The stored format does not
// change (the backend renders it, src/mail/plantilla.js):
//   {{x}}                      a value                     → { t: "var", name }
//   {{#x}}…{{/x}}{{^x}}…{{/x}} text only if there is (or there is not) a value
//                                                          → { t: "si", name, si: [...] | null, sino: [...] | null }
//   anything else                                          → { t: "text", s }
// serializar(parsear(texto)) gives the same text back, so opening an email and
// saving it unchanged writes nothing new.

const ETIQUETA = /\{\{\s*([#^/]?)\s*([a-z][a-z0-9_]*)\s*\}\}/g;

function tokens(fuente) {
  const out = [];
  let ultimo = 0;
  for (const m of fuente.matchAll(ETIQUETA)) {
    if (m.index > ultimo) out.push({ k: "text", s: fuente.slice(ultimo, m.index) });
    out.push({ k: m[1] || "var", name: m[2], raw: m[0] });
    ultimo = m.index + m[0].length;
  }
  if (ultimo < fuente.length) out.push({ k: "text", s: fuente.slice(ultimo) });
  return out;
}

class Malformado extends Error {}

export function parsear(texto) {
  const lista = tokens(String(texto ?? ""));
  let i = 0;
  const leer = (cierre) => {
    const nodos = [];
    while (i < lista.length) {
      const tk = lista[i];
      i += 1;
      if (tk.k === "text") nodos.push({ t: "text", s: tk.s });
      else if (tk.k === "var") nodos.push({ t: "var", name: tk.name });
      else if (tk.k === "/") {
        if (tk.name !== cierre) throw new Malformado();
        return nodos;
      } else if (tk.k === "#") {
        const si = leer(tk.name);
        let sino = null;
        if (lista[i]?.k === "^" && lista[i].name === tk.name) {
          i += 1;
          sino = leer(tk.name);
        }
        nodos.push({ t: "si", name: tk.name, si, sino });
      } else {
        nodos.push({ t: "si", name: tk.name, si: null, sino: leer(tk.name) });
      }
    }
    if (cierre) throw new Malformado();
    return nodos;
  };
  try {
    return { ok: true, nodos: leer(null) };
  } catch (err) {
    if (err instanceof Malformado) return { ok: false, nodos: [] };
    throw err;
  }
}

export function tokenVar(n) {
  return `{{${n.name}}}`;
}

export function serializar(nodos) {
  return nodos
    .map((n) => {
      if (n.t === "text") return n.s;
      if (n.t === "var") return tokenVar(n);
      return (
        (n.si ? `{{#${n.name}}}${serializar(n.si)}{{/${n.name}}}` : "") +
        (n.sino ? `{{^${n.name}}}${serializar(n.sino)}{{/${n.name}}}` : "")
      );
    })
    .join("");
}

// Drops the «si hay» around values that are always there (`siempre(name)`),
// keeping the text inside: «portal{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}»
// → «portal: {{enlace_portal}}». The «si no hay» part of such a value never
// shows, so it goes. Text the editor cannot draw comes back unchanged.
export function simplificar(texto, siempre) {
  const r = parsear(texto);
  if (!r.ok) return String(texto ?? "");
  const limpiar = (nodos) =>
    nodos.flatMap((n) => {
      if (n.t !== "si") return [n];
      if (!siempre(n.name)) return [{ ...n, si: n.si && limpiar(n.si), sino: n.sino && limpiar(n.sino) }];
      return n.si ? limpiar(n.si) : [];
    });
  return serializar(limpiar(r.nodos));
}
