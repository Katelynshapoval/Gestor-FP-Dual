-- 033_correo_revision_y_contenido.down.sql — undoes 033_correo_revision_y_contenido.sql
--
-- Guard: stops, changing nothing, while one of the three new emails has been
-- edited (version > 1). Restore the backup taken before 033 instead.
-- Dropping `contenido` loses the stored copies of sent emails (the list and
-- the values stay).
--
-- Deploy the backend without these emails and without `contenido` first.
-- Afterwards: DELETE FROM schema_migrations WHERE version = '033';

DROP PROCEDURE IF EXISTS `sp_033_down_comprobar`;
DELIMITER $$
CREATE PROCEDURE `sp_033_down_comprobar`()
BEGIN
  IF EXISTS (SELECT 1 FROM dual_correo_plantillas
              WHERE clave IN ('documento_a_revision_alumno', 'documento_a_revision_empresa', 'documento_a_revision_reserva')
                AND version > 1) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Los correos de 033 se han editado: 033 no se puede deshacer (restaura la copia previa).';
  END IF;
END$$
DELIMITER ;
CALL `sp_033_down_comprobar`();
DROP PROCEDURE `sp_033_down_comprobar`;

DELETE FROM `dual_correo_plantillas_historial`
 WHERE `clave_plantilla` IN ('documento_a_revision_alumno', 'documento_a_revision_empresa', 'documento_a_revision_reserva');
DELETE FROM `dual_correo_plantillas`
 WHERE `clave` IN ('documento_a_revision_alumno', 'documento_a_revision_empresa', 'documento_a_revision_reserva');

DROP PROCEDURE IF EXISTS `sp_033_down_columnas`;
DELIMITER $$
CREATE PROCEDURE `sp_033_down_columnas`()
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.COLUMNS
              WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dual_correo_envios' AND COLUMN_NAME = 'contenido') THEN
    ALTER TABLE `dual_correo_envios` DROP COLUMN `contenido`;
  END IF;
END$$
DELIMITER ;
CALL `sp_033_down_columnas`();
DROP PROCEDURE `sp_033_down_columnas`;
