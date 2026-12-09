-- Removes the email log (031). The record of sent emails is lost: take a
-- backup first if it matters.
DROP TABLE IF EXISTS `dual_correo_envios`;
