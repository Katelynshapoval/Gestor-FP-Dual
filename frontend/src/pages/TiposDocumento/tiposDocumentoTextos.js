// Wording of the document-types page.

export const AMBITOS = {
  solicitud_alumno: {
    titulo: "Solicitud del alumno",
    cada: "Uno por cada solicitud de alumno.",
  },
  solicitud_empresa: {
    titulo: "Solicitud de empresa",
    cada: "Uno por cada solicitud de empresa y convocatoria.",
  },
  reserva: {
    titulo: "Reserva",
    cada: "Uno por cada alumno reservado en una empresa.",
  },
};

export const FIRMANTES = [
  { campo: "firma_empresa", rol: "EMPRESA", label: "Empresa" },
  { campo: "firma_centro", rol: "CENTRO", label: "Centro" },
  { campo: "firma_alumno", rol: "ALUMNO", label: "Alumno" },
];

export function firmantesTexto(tipo) {
  const quienes = FIRMANTES.filter((f) => tipo[f.campo]).map((f) => f.label.toLowerCase());
  if (!quienes.length) return "Sin firmas";
  if (quienes.length === 1) return `Firma ${quienes[0]}`;
  const ultima = quienes.pop();
  return `Firman ${quienes.join(", ")} y ${ultima}`;
}
