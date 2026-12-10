// One layout for every "something is not right" page (404, no access, a
// crash): a large quiet code, a clear title, one sentence, a main and a
// second action, and, when there is one, a reference to quote to the centre.
// Plain <a>/<button> props so it also works outside the router (root crash).

export function referenciaError(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  const azar = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}-${azar}`;
}

export default function EstadoPagina({ codigo, titulo, children, acciones, referencia, role }) {
  return (
    <div className="estado-pagina" role={role}>
      {codigo && (
        <p className="estado-pagina-codigo" aria-hidden="true">
          {codigo}
        </p>
      )}
      <h1 className="estado-pagina-titulo">{titulo}</h1>
      <div className="estado-pagina-texto">{children}</div>
      {acciones && <div className="estado-pagina-acciones">{acciones}</div>}
      {referencia && (
        <p className="estado-pagina-ref">
          Referencia del error: <span className="font-mono text-charcoal-800">{referencia}</span>
        </p>
      )}
    </div>
  );
}
