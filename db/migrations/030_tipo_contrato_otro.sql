-- 030_tipo_contrato_otro.sql
-- «Otro» as contract type said nothing about which contract it is. The person
-- who chooses it now writes it (e.g. «Contrato en prácticas»): it is kept
-- with the reservation, shown wherever the type is shown and printed in the
-- Anexo II instead of the bare «Otro».
--
-- The API requires it when the type is OTRO and clears it for any other type,
-- so the column is NULL except for «Otro». Existing reservations with «Otro»
-- keep NULL and show «Otro» until someone sets the text.
-- Rollback: db/rollback/030_tipo_contrato_otro.down.sql.

ALTER TABLE `dual_reservas`
  ADD COLUMN `tipo_contrato_otro` VARCHAR(120) NULL DEFAULT NULL
    COMMENT 'Which contract, when id_tipo_contrato is OTRO (030)'
    AFTER `id_tipo_contrato`;

-- Check:
--   SHOW COLUMNS FROM dual_reservas LIKE 'tipo_contrato_otro';
