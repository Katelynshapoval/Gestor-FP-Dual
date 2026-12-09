-- Removes the «Otro» contract text (030). The texts written are lost: take a
-- backup first if any reservation has one
--   SELECT id_reserva, tipo_contrato_otro FROM dual_reservas WHERE tipo_contrato_otro IS NOT NULL;
ALTER TABLE `dual_reservas` DROP COLUMN `tipo_contrato_otro`;
