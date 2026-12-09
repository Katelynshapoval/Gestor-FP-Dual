-- 031_correo_envios.sql
-- A record of every automatic email: what was sent, to whom, when, and
-- whether it arrived at the mail server. Before this, a failed send was only
-- a line in the server log, so nobody noticed when sending stopped.
--
-- One row per email. notificaciones.js writes it before sending and updates
-- it after: ENVIADO (the server accepted it, or MAIL_MODE=log simulated it),
-- PENDIENTE (a temporary error; retried at siguiente_intento), FALLIDO
-- (permanent error, or no attempts left) or OMITIDO (no address or mail not
-- configured). Administrators see the list in Configuración › Envíos and can
-- send a failed one again: a new row, id_envio_origen pointing at the old one.
--
-- `valores` and `documentos` are what the email is composed from, so a retry
-- or a resend builds it again with the current attachments. The password
-- reset email keeps neither (its link is secret and expires): it is never
-- resent. Rows older than 12 months are deleted by the backend (personal data).
-- After applying: run `node scripts/cuentaApp.js --yes` so the app account may
-- delete old rows here.
-- Rollback: db/rollback/031_correo_envios.down.sql.

CREATE TABLE IF NOT EXISTS `dual_correo_envios` (
  `id_envio` int unsigned NOT NULL AUTO_INCREMENT,
  `clave_plantilla` varchar(60) NOT NULL,
  `destinatario` varchar(254) DEFAULT NULL,
  `asunto` varchar(255) DEFAULT NULL,
  `estado` enum('PENDIENTE','ENVIADO','FALLIDO','OMITIDO') NOT NULL DEFAULT 'PENDIENTE',
  `modo` varchar(10) NOT NULL COMMENT 'smtp, mailpit or log (simulated)',
  `intentos` tinyint unsigned NOT NULL DEFAULT 0,
  `error` varchar(500) DEFAULT NULL,
  `message_id` varchar(255) DEFAULT NULL,
  `valores` json DEFAULT NULL,
  `documentos` json DEFAULT NULL,
  `reenviable` tinyint(1) NOT NULL DEFAULT 1,
  `id_envio_origen` int unsigned DEFAULT NULL,
  `id_usuario` int DEFAULT NULL COMMENT 'Who resent it (NULL: automatic)',
  `siguiente_intento` datetime DEFAULT NULL,
  `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `enviado_en` datetime DEFAULT NULL,
  `actualizado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_envio`),
  KEY `ix_dce_estado_siguiente` (`estado`, `siguiente_intento`),
  KEY `ix_dce_creado` (`creado_en`),
  KEY `ix_dce_plantilla` (`clave_plantilla`, `creado_en`),
  KEY `ix_dce_origen` (`id_envio_origen`),
  CONSTRAINT `fk_dce_origen` FOREIGN KEY (`id_envio_origen`) REFERENCES `dual_correo_envios` (`id_envio`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Check:
--   SHOW CREATE TABLE dual_correo_envios;
