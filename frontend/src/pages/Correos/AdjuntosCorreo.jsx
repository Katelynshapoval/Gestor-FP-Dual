import { useRef, useState } from "react";
import { PiDownloadSimpleBold, PiFilePdfBold, PiLockSimpleBold, PiTrashBold, PiUploadSimpleBold } from "react-icons/pi";
import InlineNotice from "../../components/ui/InlineNotice";
import {
  useConfirm,
  useToast,
} from "../../components/feedback/ToastProvider.jsx";
import { getBlob, postForm, postJSON } from "../../utils/api";

function tamano(bytes) {
  if (bytes === null || bytes === undefined) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Attachments of one email, in two parts:
// - the documents that are part of what the email is for (the convenio of the
//   company's application): set by the application, always attached, read only;
// - extra PDFs the administrators upload (a guide, a calendar…): the same file
//   for everyone. Adding or removing one is saved at once, as a new version,
//   and hands the updated email to onCambio.
export default function AdjuntosCorreo({ correo, onCambio }) {
  const toast = useToast();
  const confirm = useConfirm();
  const inputRef = useRef(null);
  const [ocupado, setOcupado] = useState(null);
  const base = `/correos/${encodeURIComponent(correo.clave)}/adjuntos`;
  const fijos = correo.adjuntos_fijos || [];
  const archivos = correo.adjuntos.filter((a) => a.tipo === "ARCHIVO");
  const maxArchivos = correo.limites?.max_archivos ?? 5;
  const maxBytes = correo.limites?.max_bytes ?? 5 * 1024 * 1024;

  const ejecutar = async (id, fn, fallo) => {
    setOcupado(id);
    try {
      const res = await fn();
      onCambio(res.correo);
      toast.success(res.message);
    } catch (err) {
      toast.error(err.message || fallo);
      if (err.status === 409) onCambio(null, { conflicto: true });
    } finally {
      setOcupado(null);
    }
  };

  const subir = (file) => {
    if (!file) return;
    if (file.size > maxBytes) {
      toast.error(`El PDF no puede superar ${Math.round(maxBytes / (1024 * 1024))} MB.`);
      return;
    }
    const form = new FormData();
    form.append("archivo", file);
    form.append("version", String(correo.version));
    ejecutar("subir", () => postForm(`${base}/archivo`, form), "No se ha podido subir el PDF.");
  };

  const quitar = async (a) => {
    const ok = await confirm({
      title: "Quitar PDF",
      message: `«${a.nombre}» dejará de enviarse con este correo y se borrará el archivo subido.`,
      confirmLabel: "Quitar",
      tone: "danger",
    });
    if (!ok) return;
    ejecutar(
      `quitar-${a.id}`,
      () => postJSON(`${base}/${a.id}?version=${correo.version}`, {}, "DELETE"),
      "No se ha podido quitar el PDF.",
    );
  };

  const descargar = async (a) => {
    try {
      const blob = await getBlob(`${base}/${a.id}/archivo`);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = a.nombre || "adjunto.pdf";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    } catch (err) {
      toast.error(err.message || "No se ha podido descargar el PDF.");
    }
  };

  return (
    <section aria-labelledby="adjuntos-title" className="rounded-lg border border-surface-200">
      <header className="border-b border-surface-200 px-4 py-3">
        <h3 id="adjuntos-title" className="m-0 text-sm font-semibold text-charcoal-800">
          Adjuntos
        </h3>
        <p className="m-0 mt-0.5 text-xs text-muted">
          {fijos.length
            ? "Este correo siempre lleva su documento. Puedes añadir PDF propios."
            : "Puedes añadir PDF propios: se envían igual a todos."}
        </p>
      </header>

      <div className="space-y-3 px-4 py-3">
        {fijos.length > 0 && (
          <ul className="m-0 list-none divide-y divide-surface-200 rounded-md border border-surface-200 bg-surface-50 p-0">
            {fijos.map((d) => (
              <li key={d.documento} className="flex items-center gap-3 px-3 py-2.5">
                <PiLockSimpleBold aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-charcoal-500" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-charcoal-900">{d.nombre}</div>
                  <div className="text-xs text-muted">
                    Siempre se adjunta: el de cada destinatario, rellenado con sus datos.
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {fijos.some((d) => !d.plantilla_activa) && (
          <InlineNotice tone="warning">
            No hay ninguna plantilla activa de{" "}
            {fijos.filter((d) => !d.plantilla_activa).map((d) => `«${d.nombre}»`).join(", ")}: hasta que la
            subas en Documentos › Plantillas, el correo sale sin él.
          </InlineNotice>
        )}

        {archivos.length > 0 && (
          <ul className="m-0 list-none divide-y divide-surface-200 rounded-md border border-surface-200 p-0">
            {archivos.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-3 py-2.5">
                <PiFilePdfBold aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-red-700" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-charcoal-900">{a.nombre}</div>
                  <div className="text-xs text-muted">
                    PDF subido, el mismo para todos · {tamano(a.tamano)}
                    {a.subido_por ? ` · ${a.subido_por}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => descargar(a)}
                  title="Descargar el PDF"
                >
                  <PiDownloadSimpleBold aria-hidden="true" />
                  <span className="sr-only">Descargar {a.nombre}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm text-red-700"
                  onClick={() => quitar(a)}
                  disabled={Boolean(ocupado)}
                  title="Quitar este PDF"
                >
                  <PiTrashBold aria-hidden="true" />
                  <span className="sr-only">Quitar {a.nombre}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => inputRef.current?.click()}
            disabled={Boolean(ocupado) || archivos.length >= maxArchivos}
            title={archivos.length >= maxArchivos ? `Máximo ${maxArchivos} PDF por correo` : undefined}
          >
            <PiUploadSimpleBold aria-hidden="true" />
            {ocupado === "subir" ? "Subiendo…" : "Añadir un PDF"}
          </button>
          <span className="text-xs text-muted">
            Por ejemplo, una guía. Hasta {Math.round(maxBytes / (1024 * 1024))} MB, máximo {maxArchivos}. Se guarda al
            momento.
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(e) => {
              subir(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </section>
  );
}
