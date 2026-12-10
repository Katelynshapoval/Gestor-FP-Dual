import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getJSON } from "../../utils/api.js";
import { SeccionIntro } from "../Configuracion/Configuracion.jsx";
import StatusBadge from "../../components/ui/StatusBadge.jsx";
import InlineNotice from "../../components/ui/InlineNotice.jsx";
import { SkeletonCards } from "../../components/ui/Loading.jsx";
import { AMBITOS, firmantesTexto } from "./tiposDocumentoTextos.js";

const PLANTILLAS = "/documentos?vista=plantillas";

// One row: name, what it needs and its template. Every document is tied to a
// step of the process, so here they are only read; their template changes in
// Documentos › Plantillas.
function FilaTipo({ tipo }) {
  const familia = tipo.familia_contrato === "beca" ? "Solo beca" : tipo.familia_contrato === "contrato" ? "Solo contrato" : null;
  return (
    <li className="flex flex-col gap-1 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <p className="m-0 break-words font-semibold text-charcoal-900">{tipo.nombre}</p>
        {tipo.requerido && <StatusBadge variant="brand">Obligatorio</StatusBadge>}
        {familia && <StatusBadge variant="neutral">{familia}</StatusBadge>}
      </div>
      <p className="m-0 text-sm text-muted">
        {tipo.generado
          ? firmantesTexto(tipo)
          : firmantesTexto(tipo) === "Sin firmas"
            ? "Se sube, no se genera"
            : `Se sube, no se genera · ${firmantesTexto(tipo)}`}
        {tipo.generado && (
          <>
            {" · "}
            {tipo.plantilla ? (
              <span>Plantilla versión {tipo.plantilla.version}</span>
            ) : (
              <Link to={PLANTILLAS} className="font-medium text-amber-800 underline decoration-amber-300 underline-offset-2 hover:text-amber-900">
                Falta la plantilla
              </Link>
            )}
          </>
        )}
      </p>
    </li>
  );
}

export default function TiposDocumento() {
  const [tipos, setTipos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const cargar = useCallback(async () => {
    try {
      setLoadError("");
      const data = await getJSON("/tipos-documento");
      setTipos(Array.isArray(data?.tipos) ? data.tipos.filter((t) => t.activo) : []);
    } catch (err) {
      setLoadError(err.message || "No se han podido cargar los documentos.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const sinPlantilla = tipos.filter((t) => t.generado && !t.plantilla);

  return (
    <div>
      <SeccionIntro>
        Los documentos que se piden en cada solicitud y reserva, quién los firma y con qué plantilla se generan.
        Cada uno forma parte de un paso del proceso; lo que se puede cambiar es su plantilla, en{" "}
        <Link to={PLANTILLAS} className="font-medium text-charcoal-950 underline underline-offset-2">
          Documentos › Plantillas
        </Link>
        .
      </SeccionIntro>

      {sinPlantilla.length > 0 && (
        <InlineNotice tone="warning" className="mb-5">
          {sinPlantilla.length === 1
            ? `«${sinPlantilla[0].nombre}» no tiene plantilla: no se puede generar hasta que se suba.`
            : `${sinPlantilla.length} documentos no tienen plantilla: no se pueden generar hasta que se suba.`}{" "}
          <Link to={PLANTILLAS} className="font-semibold underline underline-offset-2">
            Subir plantilla
          </Link>
        </InlineNotice>
      )}

      {loading ? (
        <SkeletonCards count={4} label="Cargando documentos…" />
      ) : loadError ? (
        <div className="rounded-lg border border-surface-200 bg-white px-6 py-6 shadow-card">
          <InlineNotice tone="error">{loadError}</InlineNotice>
          <button type="button" className="btn btn-secondary btn-sm mt-3" onClick={cargar}>
            Reintentar
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {Object.entries(AMBITOS).map(([ambito, a]) => {
            const lista = tipos.filter((t) => t.ambito === ambito);
            return (
              <section
                key={ambito}
                aria-labelledby={`tipos-${ambito}`}
                className="overflow-hidden rounded-lg border border-surface-200 bg-white shadow-card"
              >
                <header className="border-b border-surface-200 px-5 py-4 sm:px-6">
                  <h2 id={`tipos-${ambito}`} className="form-section-title mb-0">
                    {a.titulo}
                  </h2>
                  <p className="m-0 mt-1 text-sm text-muted">{a.cada}</p>
                </header>
                {lista.length === 0 ? (
                  <p className="m-0 px-6 py-5 text-sm text-muted">Ningún documento.</p>
                ) : (
                  <ul className="m-0 list-none divide-y divide-surface-200 p-0">
                    {lista.map((t) => (
                      <FilaTipo key={t.clave} tipo={t} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
