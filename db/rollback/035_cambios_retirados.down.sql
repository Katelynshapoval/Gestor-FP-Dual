-- Rollback of 035_cambios_retirados.sql.
-- Withdrawn requests cannot exist under the old rule; the previous backend
-- deleted them, so the rollback does the same.

DELETE FROM `dual_empresa_cambios` WHERE `estado` = 'RETIRADO';

ALTER TABLE `dual_empresa_cambios` DROP CHECK `chk_dec_estado`;

ALTER TABLE `dual_empresa_cambios`
  MODIFY `estado` varchar(20) NOT NULL COMMENT 'PENDIENTE, APROBADO or RECHAZADO.',
  MODIFY `fecha_resolucion` datetime DEFAULT NULL COMMENT 'When staff resolved it.',
  MODIFY `id_usuario_resolutor` int DEFAULT NULL COMMENT 'Staff account that resolved it.',
  ADD CONSTRAINT `chk_dec_estado` CHECK (`estado` IN ('PENDIENTE', 'APROBADO', 'RECHAZADO'));
