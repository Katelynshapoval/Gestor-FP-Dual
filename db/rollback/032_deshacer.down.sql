-- 032_deshacer.down.sql — undoes 032_deshacer.sql
--
-- Guard: stops, changing nothing, while
--   · a reservation has been taken back to pending (a RESERVA DESCONFIRMAR
--     event exists): the previous backend does not know that history;
--   · a saved pre-signature file exists (dual_documento_firmas.archivo_antes):
--     dropping it would lose the only copy of that PDF;
--   · one of the three new emails has been edited (version > 1).
-- In any of those cases restore the backup taken before 032 instead.
--
-- Deploy the backend without phase F's undo (no sp_desconfirmar_reserva, no
-- signature withdrawal) first.
-- Afterwards: DELETE FROM schema_migrations WHERE version = '032';

DROP PROCEDURE IF EXISTS `sp_032_down_comprobar`;
DELIMITER $$
CREATE PROCEDURE `sp_032_down_comprobar`()
BEGIN
  IF EXISTS (SELECT 1 FROM dual_eventos WHERE entidad = 'RESERVA' AND accion = 'DESCONFIRMAR') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Se ha deshecho alguna confirmación: 032 no se puede deshacer (restaura la copia previa).';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.COLUMNS
              WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dual_documento_firmas' AND COLUMN_NAME = 'archivo_antes') THEN
    IF EXISTS (SELECT 1 FROM dual_documento_firmas WHERE archivo_antes IS NOT NULL) THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Hay PDF guardados antes de una firma: 032 no se puede deshacer (restaura la copia previa).';
    END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM dual_correo_plantillas
              WHERE clave IN ('solicitud_empresa_a_revision', 'reserva_desconfirmada_alumno', 'reserva_desconfirmada_empresa')
                AND version > 1) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Los correos de 032 se han editado: 032 no se puede deshacer (restaura la copia previa).';
  END IF;
END$$
DELIMITER ;
CALL `sp_032_down_comprobar`();
DROP PROCEDURE `sp_032_down_comprobar`;

-- 3. Emails (envíos already logged in dual_correo_envios keep their clave).
DELETE FROM `dual_correo_plantillas_historial`
 WHERE `clave_plantilla` IN ('solicitud_empresa_a_revision', 'reserva_desconfirmada_alumno', 'reserva_desconfirmada_empresa');
DELETE FROM `dual_correo_plantillas`
 WHERE `clave` IN ('solicitud_empresa_a_revision', 'reserva_desconfirmada_alumno', 'reserva_desconfirmada_empresa');

-- 2. Pre-signature copies (empty: the guard checked).
DROP PROCEDURE IF EXISTS `sp_032_down_columnas`;
DELIMITER $$
CREATE PROCEDURE `sp_032_down_columnas`()
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.COLUMNS
              WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dual_documento_firmas' AND COLUMN_NAME = 'archivo_antes') THEN
    ALTER TABLE `dual_documento_firmas`
      DROP COLUMN `archivo_antes`,
      DROP COLUMN `posiciones_antes`,
      DROP COLUMN `sha256_despues`;
  END IF;
END$$
DELIMITER ;
CALL `sp_032_down_columnas`();
DROP PROCEDURE `sp_032_down_columnas`;

-- 1. The confirmation can only be cancelled again: the trigger as in 018.
DROP PROCEDURE IF EXISTS `sp_desconfirmar_reserva`;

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

  IF OLD.id_estado_reserva = v_confirmada AND NEW.id_estado_reserva NOT IN (v_confirmada, v_cancelada) THEN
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
