-- 033_correo_revision_y_contenido.sql
-- Two email gaps found in the review of 2026-12-12.
--
-- 1. «Retirar validación» was silent unless it put a company application back
--    to pending (solicitud_empresa_a_revision, 032). Now whoever uploaded the
--    document hears that it is back under review, with three emails editable
--    like the others (022):
--      documento_a_revision_alumno   the student (their CV, Anexo DGA…)
--      documento_a_revision_empresa  the company (its convenio or documents)
--      documento_a_revision_reserva  the company (Anexo II/III, calendario)
--
-- 2. Configuración › Envíos can show each email as it went out. The new column
--    dual_correo_envios.contenido keeps { asunto, html, adjuntos } of the
--    composed email. Never stored for emails that are not kept for retries
--    (reenviable = 0: the password reset link), the same rule as `valores`.
--    Old rows have none: the page composes them again from `valores` with the
--    current text and says so.
--
-- Idempotent: the column through information_schema, upserts that never
-- overwrite an administrator's edit.
-- Deploy together with the backend that sends these emails and fills the
-- column; the previous backend ignores both.
-- Rollback: db/rollback/033_correo_revision_y_contenido.down.sql.

-- ── 1. Emails ───────────────────────────────────────────────────────────────

INSERT INTO `dual_correo_plantillas`
  (`clave`, `grupo`, `nombre`, `destinatario`, `cuando`, `orden`, `asunto`, `cuerpo`, `activa`, `lleva_adjuntos`, `desactivable`)
VALUES
  ('documento_a_revision_alumno', 'DOCUMENTOS', 'Documento de nuevo en revisión (solicitud de alumno)', 'Alumno',
   'Cuando el centro retira la validación de un documento de la solicitud del alumno.', 135,
   'Tu documento {{documento}} vuelve a revisión',
   'Hola {{alumno}}:\n\nEl centro ha vuelto a poner en revisión el documento **{{documento}}** de tu solicitud ({{convocatoria}}).\n\nNo tienes que hacer nada por ahora: te avisaremos si hace falta cambiar algo.\n\nPuedes consultarlo en el portal FP Dual{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}.',
   1, 0, 1),
  ('documento_a_revision_empresa', 'DOCUMENTOS', 'Documento de nuevo en revisión (solicitud de empresa)', 'Empresa (coordinador)',
   'Cuando el centro retira la validación de un documento de la empresa y la solicitud sigue validada.', 145,
   'Documento de nuevo en revisión: {{documento}}',
   'Estimado/a {{coordinador}}:\n\nEl centro ha vuelto a poner en revisión el documento **{{documento}}** de **{{empresa}}** (convocatoria {{convocatoria}}).\n\nNo tenéis que hacer nada por ahora: os avisaremos si hace falta cambiar algo.\n\nPuedes consultarlo en el portal FP Dual{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}.',
   1, 0, 1),
  ('documento_a_revision_reserva', 'DOCUMENTOS', 'Documento de nuevo en revisión (reserva)', 'Empresa (coordinador)',
   'Cuando el centro retira la validación de un documento de una reserva (Anexo II/III, calendario).', 155,
   'Documento de nuevo en revisión: {{documento}}',
   'Estimado/a {{coordinador}}:\n\nEl centro ha vuelto a poner en revisión el documento **{{documento}}** de la reserva de {{alumno}} ({{ciclo}}).\n\nNo tenéis que hacer nada por ahora: os avisaremos si hace falta cambiar algo.\n\nPuedes consultarlo en el portal FP Dual{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}.',
   1, 0, 1)
AS nueva ON DUPLICATE KEY UPDATE `clave` = nueva.`clave`;

INSERT INTO `dual_correo_plantillas_historial`
  (`clave_plantilla`, `version`, `asunto`, `cuerpo`, `activa`, `lleva_adjuntos`, `adjuntos`)
SELECT p.`clave`, 1, p.`asunto`, p.`cuerpo`, p.`activa`, p.`lleva_adjuntos`, NULL
  FROM `dual_correo_plantillas` p
 WHERE p.`clave` IN ('documento_a_revision_alumno', 'documento_a_revision_empresa', 'documento_a_revision_reserva')
   AND NOT EXISTS (SELECT 1 FROM `dual_correo_plantillas_historial` h
                    WHERE h.`clave_plantilla` = p.`clave` AND h.`version` = 1);

INSERT INTO `dual_correo_variables`
  (`clave_plantilla`, `variable`, `tipo`, `etiqueta`, `descripcion`, `ejemplo`, `fragmento`, `opcional`, `obligatoria`, `orden`)
VALUES
  ('documento_a_revision_alumno', 'alumno', 'TEXTO', 'Nombre del alumno', 'Nombre y apellidos del alumno.', 'Ana García López', NULL, 0, 0, 1),
  ('documento_a_revision_alumno', 'documento', 'TEXTO', 'Documento', 'Documento que vuelve a revisión.', 'Currículum', NULL, 0, 0, 2),
  ('documento_a_revision_alumno', 'convocatoria', 'TEXTO', 'Convocatoria', 'Nombre de la convocatoria.', '2026/2027', NULL, 0, 0, 3),
  ('documento_a_revision_alumno', 'ciclo', 'TEXTO', 'Ciclo', 'Ciclo formativo (especialidad).', 'Mecatrónica Industrial', NULL, 0, 0, 4),
  ('documento_a_revision_alumno', 'enlace_portal', 'ENLACE', 'Enlace al portal', 'Dirección de acceso al portal (APP_URL). Vacía si no está configurada: úsala dentro de un bloque opcional.', 'https://fpdual.ejemplo.es/login', '{{#enlace_portal}}{{enlace_portal}}{{/enlace_portal}}', 1, 0, 5),
  ('documento_a_revision_empresa', 'coordinador', 'TEXTO', 'Coordinador de la empresa', 'Nombre del coordinador de la empresa. Si no consta, «coordinador/a».', 'Luis Martín Gil', NULL, 0, 0, 1),
  ('documento_a_revision_empresa', 'empresa', 'TEXTO', 'Empresa', 'Nombre de la empresa.', 'Talleres Ebro S.L.', NULL, 0, 0, 2),
  ('documento_a_revision_empresa', 'convocatoria', 'TEXTO', 'Convocatoria', 'Nombre de la convocatoria.', '2026/2027', NULL, 0, 0, 3),
  ('documento_a_revision_empresa', 'documento', 'TEXTO', 'Documento', 'Documento que vuelve a revisión.', 'Convenio', NULL, 0, 0, 4),
  ('documento_a_revision_empresa', 'enlace_portal', 'ENLACE', 'Enlace al portal', 'Dirección de acceso al portal (APP_URL). Vacía si no está configurada: úsala dentro de un bloque opcional.', 'https://fpdual.ejemplo.es/login', '{{#enlace_portal}}{{enlace_portal}}{{/enlace_portal}}', 1, 0, 5),
  ('documento_a_revision_reserva', 'coordinador', 'TEXTO', 'Coordinador de la empresa', 'Nombre del coordinador de la empresa. Si no consta, «coordinador/a».', 'Luis Martín Gil', NULL, 0, 0, 1),
  ('documento_a_revision_reserva', 'empresa', 'TEXTO', 'Empresa', 'Nombre de la empresa.', 'Talleres Ebro S.L.', NULL, 0, 0, 2),
  ('documento_a_revision_reserva', 'alumno', 'TEXTO', 'Nombre del alumno', 'Nombre y apellidos del alumno.', 'Ana García López', NULL, 0, 0, 3),
  ('documento_a_revision_reserva', 'ciclo', 'TEXTO', 'Ciclo', 'Ciclo formativo (especialidad).', 'Mecatrónica Industrial', NULL, 0, 0, 4),
  ('documento_a_revision_reserva', 'convocatoria', 'TEXTO', 'Convocatoria', 'Nombre de la convocatoria.', '2026/2027', NULL, 0, 0, 5),
  ('documento_a_revision_reserva', 'documento', 'TEXTO', 'Documento', 'Documento que vuelve a revisión.', 'Anexo II', NULL, 0, 0, 6),
  ('documento_a_revision_reserva', 'enlace_portal', 'ENLACE', 'Enlace al portal', 'Dirección de acceso al portal (APP_URL). Vacía si no está configurada: úsala dentro de un bloque opcional.', 'https://fpdual.ejemplo.es/login', '{{#enlace_portal}}{{enlace_portal}}{{/enlace_portal}}', 1, 0, 7)
AS nueva ON DUPLICATE KEY UPDATE `variable` = nueva.`variable`;

-- ── 2. What each email looked like ──────────────────────────────────────────

DROP PROCEDURE IF EXISTS `sp_033_columnas`;
DELIMITER $$
CREATE PROCEDURE `sp_033_columnas`()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS
                  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dual_correo_envios' AND COLUMN_NAME = 'contenido') THEN
    ALTER TABLE `dual_correo_envios`
      ADD COLUMN `contenido` json DEFAULT NULL
        COMMENT '033: { asunto, html, adjuntos } as composed; NULL when reenviable = 0'
        AFTER `documentos`;
  END IF;
END$$
DELIMITER ;
CALL `sp_033_columnas`();
DROP PROCEDURE `sp_033_columnas`;

-- Check:
--   SHOW COLUMNS FROM dual_correo_envios LIKE 'contenido';
--   SELECT clave, version FROM dual_correo_plantillas WHERE clave LIKE 'documento_a_revision_%';
