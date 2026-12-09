import { trozosResaltados } from "../../utils/busqueda.js";

// The parts of `texto` that match the search, marked: shows why a row is in
// the results. `codigo` for DNI/NIE, CIF and emails (matched anywhere).
export default function Resaltado({ texto, query, codigo = false }) {
  if (!query?.trim()) return texto ?? null;
  return trozosResaltados(texto, query, { esCodigo: codigo }).map((t, i) =>
    t.marcado ? (
      <mark key={i} className="rounded-[3px] bg-amber-100 px-px text-inherit">
        {t.texto}
      </mark>
    ) : (
      t.texto
    ),
  );
}
