-- 035_cambios_retirados.sql
-- A company's change request that ends up with nothing left to ask (it
-- withdraws its request for more places, or staff make the coordinator change
-- it asked for) is marked RETIRADO instead of being deleted. The application's
-- database account then needs no DELETE on dual_empresa_cambios, and the
-- history keeps that the company asked.
--
-- RETIRADO rows are never shown as the company's last decided request (the
-- backend reads only APROBADO/RECHAZADO for that). fecha_resolucion is when it
-- was withdrawn; id_usuario_resolutor is who did it (the company account, or
-- staff when they made the change themselves).
--
-- Deploy together with the backend that writes RETIRADO; the previous backend
-- deletes those rows instead (and fails without the DELETE grant).
-- Rollback: db/rollback/035_cambios_retirados.down.sql.

ALTER TABLE `dual_empresa_cambios` DROP CHECK `chk_dec_estado`;

ALTER TABLE `dual_empresa_cambios`
  MODIFY `estado` varchar(20) NOT NULL COMMENT 'PENDIENTE, APROBADO, RECHAZADO or RETIRADO (nothing left to ask; withdrawn).',
  MODIFY `fecha_resolucion` datetime DEFAULT NULL COMMENT 'When staff resolved it, or when it was withdrawn.',
  MODIFY `id_usuario_resolutor` int DEFAULT NULL COMMENT 'Account that resolved or withdrew it.',
  ADD CONSTRAINT `chk_dec_estado` CHECK (`estado` IN ('PENDIENTE', 'APROBADO', 'RECHAZADO', 'RETIRADO'));
