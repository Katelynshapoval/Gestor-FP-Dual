-- 032_deshacer.sql
-- Phase F (reversibility): three mistakes that until now could only be fixed
-- by hand in the database.
--
-- 1. Undo a confirmation. A CONFIRMADA reservation could only be cancelled
--    (trg_dr_bu_reglas). Now staff can take it back to PENDIENTE through
--    sp_desconfirmar_reserva, and only through it: the procedure sets
--    @dual_desconfirmar to the reservation id for its own UPDATE and the
--    trigger allows CONFIRMADA → PENDIENTE only for that row. The other
--    attempts that the confirmation cancelled stay cancelled (D2: a cancelled
--    reservation is final); the student can book them again as new attempts.
--    The contract type stays; the backend records the reason as a RESERVA
--    DESCONFIRMAR event (dual_reservas.motivo is only for cancellations).
--
-- 2. Withdraw one's own signature. Signing stamps the image into the PDF and
--    overwrites dual_documentos.archivo, so the file before signing is lost.
--    dual_documento_firmas now keeps it for the latest signature only:
--      archivo_antes / posiciones_antes  the PDF and signature marks before it
--      sha256_despues                    the PDF it produced
--    The signer may withdraw while the document's current file is still that
--    PDF (sha256 equal: nobody signed or uploaded since) and it is not
--    validated. The backend clears archivo_antes when the next person signs or
--    a new file is uploaded, so at most one copy per document is kept.
--
-- 3. Emails, editable like the others (022):
--      solicitud_empresa_a_revision  the company: its application is back
--                                    under review (a validation was withdrawn)
--      reserva_desconfirmada_alumno  the student and the company: the
--      reserva_desconfirmada_empresa confirmation was taken back
--
-- Idempotent: CREATE OR REPLACE-style drops, IF NOT EXISTS columns through
-- information_schema, upserts that never overwrite an administrator's edit.
--
-- Deploy together with the backend that calls sp_desconfirmar_reserva and
-- writes the new columns; the previous backend ignores both.
-- Rollback: db/rollback/032_deshacer.down.sql.

-- ── 1. Undo a confirmation ──────────────────────────────────────────────────

DROP TRIGGER IF EXISTS `trg_dr_bu_reglas`;
DELIMITER $$
CREATE TRIGGER `trg_dr_bu_reglas` BEFORE UPDATE ON `dual_reservas` FOR EACH ROW BEGIN
  DECLARE v_pendiente TINYINT UNSIGNED;
  DECLARE v_confirmada TINYINT UNSIGNED;
  DECLARE v_cancelada TINYINT UNSIGNED;

  SET v_pendiente = fn_id_estado_reserva('PENDIENTE');
  SET v_confirmada = fn_id_estado_reserva('CONFIRMADA');
  SET v_cancelada = fn_id_estado_reserva('CANCELADA');

  -- D2: a cancelled attempt is history. Nothing in it changes; a new booking is a new row.
  IF OLD.id_estado_reserva = v_cancelada
     AND NOT (NEW.id_estado_reserva <=> OLD.id_estado_reserva
              AND NEW.id_tipo_contrato <=> OLD.id_tipo_contrato
              AND NEW.id_empresa_tutor <=> OLD.id_empresa_tutor
              AND NEW.motivo <=> OLD.motivo) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Una reserva cancelada es definitiva y no se puede modificar. Crea una reserva nueva.';
  END IF;

  IF NEW.id_solicitud_alumno <> OLD.id_solicitud_alumno
     OR NEW.id_solicitud_empresa_especialidad <> OLD.id_solicitud_empresa_especialidad THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'No se puede cambiar el alumno ni la especialidad de una reserva existente.';
  END IF;

  IF NOT (NEW.id_reserva_origen <=> OLD.id_reserva_origen) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'No se puede cambiar la reserva de origen.';
  END IF;

  -- 032: CONFIRMADA → PENDIENTE only from sp_desconfirmar_reserva, for its row.
  IF OLD.id_estado_reserva = v_confirmada AND NEW.id_estado_reserva = v_pendiente
     AND NOT (@dual_desconfirmar <=> OLD.id_reserva) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Una reserva confirmada solo puede cancelarse de forma administrativa o volver a pendiente con sp_desconfirmar_reserva.';
  END IF;

  IF OLD.id_estado_reserva = v_confirmada AND NEW.id_estado_reserva NOT IN (v_pendiente, v_confirmada, v_cancelada) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Una reserva confirmada solo puede cancelarse de forma administrativa.';
  END IF;

  -- Staying CONFIRMADA (2→2) is allowed for column updates such as the tutor.
  IF NEW.id_estado_reserva = v_confirmada AND OLD.id_estado_reserva NOT IN (v_pendiente, v_confirmada) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo una reserva PENDIENTE puede pasar a CONFIRMADA.';
  END IF;

  IF NEW.id_estado_reserva = v_confirmada AND NEW.id_tipo_contrato IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Una reserva confirmada requiere tipo de contrato.';
  END IF;

  IF NEW.id_estado_reserva = v_cancelada AND (NEW.motivo IS NULL OR CHAR_LENGTH(TRIM(NEW.motivo)) = 0) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Una reserva cancelada requiere motivo.';
  END IF;

  IF NEW.id_estado_reserva <> v_cancelada AND NEW.motivo IS NOT NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El motivo solo se guarda cuando una reserva es cancelada.';
  END IF;
END$$
DELIMITER ;

-- Same lock order as sp_confirmar_reserva: student application → the
-- reservation's offer → the student's reservations. The place stays taken
-- (PENDIENTE is active too), so no quota check is needed.
DROP PROCEDURE IF EXISTS `sp_desconfirmar_reserva`;
DELIMITER $$
CREATE PROCEDURE `sp_desconfirmar_reserva`(
  IN p_id_reserva INT
)
BEGIN
  DECLARE v_solicitud_alumno INT DEFAULT NULL;
  DECLARE v_oferta INT DEFAULT NULL;
  DECLARE v_estado_reserva TINYINT DEFAULT NULL;
  DECLARE v_lock INT DEFAULT NULL;
  DECLARE v_no_data INT DEFAULT 0;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_no_data = 1;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    SET @dual_desconfirmar = NULL;
    RESIGNAL;
  END;

  IF @@autocommit = 1 THEN
    SIGNAL SQLSTATE '45001'
      SET MESSAGE_TEXT = 'sp_desconfirmar_reserva debe ejecutarse dentro de una transacción (autocommit = 0).';
  END IF;

  SET v_no_data = 0;
  SELECT id_solicitud_alumno, id_solicitud_empresa_especialidad
    INTO v_solicitud_alumno, v_oferta
    FROM dual_reservas
   WHERE id_reserva = p_id_reserva;
  IF v_no_data = 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La reserva indicada no existe.';
  END IF;

  SELECT id_solicitud_alumno INTO v_lock
    FROM dual_solicitudes_alumno
   WHERE id_solicitud_alumno = v_solicitud_alumno
   FOR UPDATE;

  SELECT id_solicitud_empresa_especialidad INTO v_lock
    FROM dual_solicitud_empresa_especialidades
   WHERE id_solicitud_empresa_especialidad = v_oferta
   FOR UPDATE;

  SELECT COUNT(*) INTO v_lock
    FROM dual_reservas FORCE INDEX (ix_dr_solicitud_alumno)
   WHERE id_solicitud_alumno = v_solicitud_alumno
   FOR UPDATE;

  SELECT id_estado_reserva INTO v_estado_reserva
    FROM dual_reservas
   WHERE id_reserva = p_id_reserva;

  IF v_estado_reserva <> fn_id_estado_reserva('CONFIRMADA') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo se puede deshacer la confirmación de una reserva CONFIRMADA.';
  END IF;

  SET @dual_desconfirmar = p_id_reserva;
  UPDATE dual_reservas
     SET id_estado_reserva = fn_id_estado_reserva('PENDIENTE')
   WHERE id_reserva = p_id_reserva;
  SET @dual_desconfirmar = NULL;
END$$
DELIMITER ;

-- ── 2. Keep the file before the latest signature ───────────────────────────

DROP PROCEDURE IF EXISTS `sp_032_columnas`;
DELIMITER $$
CREATE PROCEDURE `sp_032_columnas`()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS
                  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dual_documento_firmas'
                    AND COLUMN_NAME = 'archivo_antes') THEN
    ALTER TABLE `dual_documento_firmas`
      ADD COLUMN `archivo_antes` longblob DEFAULT NULL
        COMMENT '032: the PDF before this signature, kept until someone signs or uploads after it',
      ADD COLUMN `posiciones_antes` json DEFAULT NULL
        COMMENT '032: dual_documentos.firma_posiciones before this signature',
      ADD COLUMN `sha256_despues` char(64) DEFAULT NULL
        COMMENT '032: sha256 of the PDF this signature produced';
  END IF;
END$$
DELIMITER ;
CALL `sp_032_columnas`();
DROP PROCEDURE `sp_032_columnas`;

-- ── 3. Emails ───────────────────────────────────────────────────────────────

INSERT INTO `dual_correo_plantillas`
  (`clave`, `grupo`, `nombre`, `destinatario`, `cuando`, `orden`, `asunto`, `cuerpo`, `activa`, `lleva_adjuntos`, `desactivable`)
VALUES
  ('solicitud_empresa_a_revision', 'SOLICITUD_EMPRESA', 'Solicitud de nuevo en revisión', 'Empresa (coordinador)',
   'Cuando el centro retira la validación del documento que había validado la solicitud de la empresa.', 112,
   'Vuestra solicitud de FP Dual vuelve a revisión',
   'Estimado/a {{coordinador}}:\n\nEl centro ha vuelto a poner en revisión **{{documento}}** de **{{empresa}}** (convocatoria {{convocatoria}}), así que vuestra solicitud vuelve a estar pendiente de validación.\n\nNo tenéis que hacer nada por ahora: os avisaremos cuando se valide de nuevo o si hace falta cambiar algo.\n\nPuedes consultarlo en el portal FP Dual{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}.',
   1, 0, 1),
  ('reserva_desconfirmada_alumno', 'RESERVAS', 'Confirmación deshecha', 'Alumno',
   'Cuando el centro deshace la confirmación de la reserva del alumno.', 212,
   'Tu plaza de FP Dual vuelve a estar pendiente',
   'Hola {{alumno}}:\n\nEl centro ha deshecho la confirmación de tu plaza en **{{empresa}}** para **{{ciclo}}** (convocatoria {{convocatoria}}): la reserva sigue activa, pero vuelve a estar pendiente.\n\nMotivo: {{motivo}}\n\nTe avisaremos cuando se confirme de nuevo. Puedes consultarlo en el portal FP Dual{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}.',
   1, 0, 1),
  ('reserva_desconfirmada_empresa', 'RESERVAS', 'Confirmación deshecha', 'Empresa (coordinador)',
   'Cuando el centro deshace la confirmación de una reserva de la empresa.', 214,
   'Reserva de nuevo pendiente',
   'Estimado/a {{coordinador}}:\n\nEl centro ha deshecho la confirmación de la plaza de **{{alumno}}** en {{empresa}} para {{ciclo}}: la reserva sigue activa, pero vuelve a estar pendiente.\n\nMotivo: {{motivo}}\n\nPuedes consultarlo en el portal FP Dual{{#enlace_portal}}: {{enlace_portal}}{{/enlace_portal}}.',
   1, 0, 1)
AS nueva ON DUPLICATE KEY UPDATE `clave` = nueva.`clave`;

INSERT INTO `dual_correo_plantillas_historial`
  (`clave_plantilla`, `version`, `asunto`, `cuerpo`, `activa`, `lleva_adjuntos`, `adjuntos`)
SELECT p.`clave`, 1, p.`asunto`, p.`cuerpo`, p.`activa`, p.`lleva_adjuntos`, NULL
  FROM `dual_correo_plantillas` p
 WHERE p.`clave` IN ('solicitud_empresa_a_revision', 'reserva_desconfirmada_alumno', 'reserva_desconfirmada_empresa')
   AND NOT EXISTS (SELECT 1 FROM `dual_correo_plantillas_historial` h
                    WHERE h.`clave_plantilla` = p.`clave` AND h.`version` = 1);

INSERT INTO `dual_correo_variables`
  (`clave_plantilla`, `variable`, `tipo`, `etiqueta`, `descripcion`, `ejemplo`, `fragmento`, `opcional`, `obligatoria`, `orden`)
VALUES
  ('solicitud_empresa_a_revision', 'coordinador', 'TEXTO', 'Coordinador de la empresa', 'Nombre del coordinador de la empresa. Si no consta, «coordinador/a».', 'Luis Martín Gil', NULL, 0, 0, 1),
  ('solicitud_empresa_a_revision', 'empresa', 'TEXTO', 'Empresa', 'Nombre de la empresa.', 'Talleres Ebro S.L.', NULL, 0, 0, 2),
  ('solicitud_empresa_a_revision', 'convocatoria', 'TEXTO', 'Convocatoria', 'Nombre de la convocatoria.', '2026/2027', NULL, 0, 0, 3),
  ('solicitud_empresa_a_revision', 'documento', 'TEXTO', 'Documento', 'Documento cuya validación se ha retirado.', 'el convenio', NULL, 0, 0, 4),
  ('solicitud_empresa_a_revision', 'enlace_portal', 'ENLACE', 'Enlace al portal', 'Dirección de acceso al portal (APP_URL). Vacía si no está configurada: úsala dentro de un bloque opcional.', 'https://fpdual.ejemplo.es/login', '{{#enlace_portal}}{{enlace_portal}}{{/enlace_portal}}', 1, 0, 5),
  ('reserva_desconfirmada_alumno', 'alumno', 'TEXTO', 'Nombre del alumno', 'Nombre y apellidos del alumno.', 'Ana García López', NULL, 0, 0, 1),
  ('reserva_desconfirmada_alumno', 'empresa', 'TEXTO', 'Empresa', 'Nombre de la empresa.', 'Talleres Ebro S.L.', NULL, 0, 0, 2),
  ('reserva_desconfirmada_alumno', 'ciclo', 'TEXTO', 'Ciclo', 'Ciclo formativo (especialidad).', 'Mecatrónica Industrial', NULL, 0, 0, 3),
  ('reserva_desconfirmada_alumno', 'convocatoria', 'TEXTO', 'Convocatoria', 'Nombre de la convocatoria.', '2026/2027', NULL, 0, 0, 4),
  ('reserva_desconfirmada_alumno', 'coordinador', 'TEXTO', 'Coordinador de la empresa', 'Nombre del coordinador de la empresa. Si no consta, «coordinador/a».', 'Luis Martín Gil', NULL, 0, 0, 5),
  ('reserva_desconfirmada_alumno', 'motivo', 'TEXTO', 'Motivo', 'Por qué se deshace la confirmación, tal como lo escribió el centro.', 'El anexo validado no era el definitivo.', NULL, 0, 0, 6),
  ('reserva_desconfirmada_alumno', 'enlace_portal', 'ENLACE', 'Enlace al portal', 'Dirección de acceso al portal (APP_URL). Vacía si no está configurada: úsala dentro de un bloque opcional.', 'https://fpdual.ejemplo.es/login', '{{#enlace_portal}}{{enlace_portal}}{{/enlace_portal}}', 1, 0, 7),
  ('reserva_desconfirmada_empresa', 'coordinador', 'TEXTO', 'Coordinador de la empresa', 'Nombre del coordinador de la empresa. Si no consta, «coordinador/a».', 'Luis Martín Gil', NULL, 0, 0, 1),
  ('reserva_desconfirmada_empresa', 'empresa', 'TEXTO', 'Empresa', 'Nombre de la empresa.', 'Talleres Ebro S.L.', NULL, 0, 0, 2),
  ('reserva_desconfirmada_empresa', 'alumno', 'TEXTO', 'Nombre del alumno', 'Nombre y apellidos del alumno.', 'Ana García López', NULL, 0, 0, 3),
  ('reserva_desconfirmada_empresa', 'ciclo', 'TEXTO', 'Ciclo', 'Ciclo formativo (especialidad).', 'Mecatrónica Industrial', NULL, 0, 0, 4),
  ('reserva_desconfirmada_empresa', 'convocatoria', 'TEXTO', 'Convocatoria', 'Nombre de la convocatoria.', '2026/2027', NULL, 0, 0, 5),
  ('reserva_desconfirmada_empresa', 'motivo', 'TEXTO', 'Motivo', 'Por qué se deshace la confirmación, tal como lo escribió el centro.', 'El anexo validado no era el definitivo.', NULL, 0, 0, 6),
  ('reserva_desconfirmada_empresa', 'enlace_portal', 'ENLACE', 'Enlace al portal', 'Dirección de acceso al portal (APP_URL). Vacía si no está configurada: úsala dentro de un bloque opcional.', 'https://fpdual.ejemplo.es/login', '{{#enlace_portal}}{{enlace_portal}}{{/enlace_portal}}', 1, 0, 7)
AS nueva ON DUPLICATE KEY UPDATE `variable` = nueva.`variable`;

-- Check:
--   SHOW CREATE TRIGGER trg_dr_bu_reglas;
--   SHOW CREATE PROCEDURE sp_desconfirmar_reserva;
--   SHOW COLUMNS FROM dual_documento_firmas LIKE '%antes%';
--   SELECT clave, version FROM dual_correo_plantillas
--    WHERE clave IN ('solicitud_empresa_a_revision', 'reserva_desconfirmada_alumno', 'reserva_desconfirmada_empresa');
