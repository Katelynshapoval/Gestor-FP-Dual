-- 034_rutinas_fechas_comentarios.down.sql — undoes 034_rutinas_fechas_comentarios.sql
--
-- Deploy the backend without the new date columns first (it writes
-- dual_usuarios.ultimo_acceso_en at each sign-in).
-- Loses: the dates of reservations and accounts.
-- The locked account fpdual_rutinas@localhost loses its rights on this
-- database but is kept (other databases on the server may use it); drop it
-- by hand once none does: DROP USER `fpdual_rutinas`@`localhost`;
-- Afterwards: DELETE FROM schema_migrations WHERE version = '034';

-- ── 4. Descriptions as they were ────────────────────────────────────────────

ALTER TABLE `dual_alumno_cambios`
  COMMENT = '',
  MODIFY COLUMN `id_cambio` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_solicitud_alumno` int NOT NULL,
  MODIFY COLUMN `id_usuario_solicitante` int NOT NULL,
  MODIFY COLUMN `payload` json NOT NULL,
  MODIFY COLUMN `snapshot` json NOT NULL,
  MODIFY COLUMN `estado` varchar(20) NOT NULL DEFAULT 'PENDIENTE',
  MODIFY COLUMN `fecha_solicitud` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `fecha_actualizacion` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  MODIFY COLUMN `fecha_resolucion` datetime DEFAULT NULL,
  MODIFY COLUMN `id_usuario_resolutor` int DEFAULT NULL,
  MODIFY COLUMN `motivo` text,
  MODIFY COLUMN `id_solicitud_pendiente` int GENERATED ALWAYS AS ((case when (`estado` = _utf8mb4'PENDIENTE') then `id_solicitud_alumno` else NULL end)) STORED;

ALTER TABLE `dual_convenio_renovaciones`
  COMMENT = '',
  MODIFY COLUMN `id_renovacion` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_solicitud_empresa` int NOT NULL,
  MODIFY COLUMN `motivo` varchar(10) NOT NULL,
  MODIFY COLUMN `detalle` varchar(500) NOT NULL,
  MODIFY COLUMN `ciclos_antes` varchar(500) DEFAULT NULL,
  MODIFY COLUMN `ciclos_ahora` varchar(500) DEFAULT NULL,
  MODIFY COLUMN `id_documento_anterior` int DEFAULT NULL,
  MODIFY COLUMN `id_documento_nuevo` int DEFAULT NULL,
  MODIFY COLUMN `id_usuario` int DEFAULT NULL,
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `resuelta_en` datetime DEFAULT NULL,
  MODIFY COLUMN `abierta_solicitud` int GENERATED ALWAYS AS (if((`resuelta_en` is null),`id_solicitud_empresa`,NULL)) STORED;

ALTER TABLE `dual_convocatorias`
  COMMENT = '',
  MODIFY COLUMN `id_convocatoria` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `nombre` varchar(20) NOT NULL,
  MODIFY COLUMN `fecha_inicio` date NOT NULL,
  MODIFY COLUMN `fecha_fin` date NOT NULL,
  MODIFY COLUMN `activa` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `activa_unica` tinyint GENERATED ALWAYS AS (if((`activa` = 1),1,NULL)) STORED;

ALTER TABLE `dual_correo_adjuntos`
  COMMENT = '',
  MODIFY COLUMN `id_adjunto` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `clave_plantilla` varchar(60) NOT NULL,
  MODIFY COLUMN `tipo` varchar(10) NOT NULL,
  MODIFY COLUMN `id_tipo_documento` tinyint unsigned DEFAULT NULL,
  MODIFY COLUMN `nombre_archivo` varchar(200) DEFAULT NULL,
  MODIFY COLUMN `mime_type` varchar(100) DEFAULT NULL,
  MODIFY COLUMN `tamano` int unsigned DEFAULT NULL,
  MODIFY COLUMN `archivo` mediumblob,
  MODIFY COLUMN `orden` smallint unsigned NOT NULL DEFAULT '0',
  MODIFY COLUMN `id_usuario_subida` int DEFAULT NULL,
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE `dual_correo_envios`
  COMMENT = '',
  MODIFY COLUMN `id_envio` int unsigned NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `clave_plantilla` varchar(60) NOT NULL,
  MODIFY COLUMN `destinatario` varchar(254) DEFAULT NULL,
  MODIFY COLUMN `asunto` varchar(255) DEFAULT NULL,
  MODIFY COLUMN `intentos` tinyint unsigned NOT NULL DEFAULT '0',
  MODIFY COLUMN `error` varchar(500) DEFAULT NULL,
  MODIFY COLUMN `message_id` varchar(255) DEFAULT NULL,
  MODIFY COLUMN `valores` json DEFAULT NULL,
  MODIFY COLUMN `documentos` json DEFAULT NULL,
  MODIFY COLUMN `reenviable` tinyint(1) NOT NULL DEFAULT '1',
  MODIFY COLUMN `id_envio_origen` int unsigned DEFAULT NULL,
  MODIFY COLUMN `siguiente_intento` datetime DEFAULT NULL,
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `enviado_en` datetime DEFAULT NULL,
  MODIFY COLUMN `actualizado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE `dual_correo_plantillas`
  COMMENT = '',
  MODIFY COLUMN `clave` varchar(60) NOT NULL,
  MODIFY COLUMN `grupo` varchar(30) NOT NULL,
  MODIFY COLUMN `nombre` varchar(120) NOT NULL,
  MODIFY COLUMN `destinatario` varchar(80) NOT NULL,
  MODIFY COLUMN `cuando` varchar(255) NOT NULL,
  MODIFY COLUMN `orden` smallint unsigned NOT NULL DEFAULT '0',
  MODIFY COLUMN `asunto` varchar(200) NOT NULL,
  MODIFY COLUMN `cuerpo` text NOT NULL,
  MODIFY COLUMN `activa` tinyint(1) NOT NULL DEFAULT '1',
  MODIFY COLUMN `lleva_adjuntos` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `desactivable` tinyint(1) NOT NULL DEFAULT '1',
  MODIFY COLUMN `version` int unsigned NOT NULL DEFAULT '1',
  MODIFY COLUMN `id_usuario_actualiza` int DEFAULT NULL,
  MODIFY COLUMN `actualizado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE `dual_correo_plantillas_historial`
  COMMENT = '',
  MODIFY COLUMN `id_historial` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `clave_plantilla` varchar(60) NOT NULL,
  MODIFY COLUMN `version` int unsigned NOT NULL,
  MODIFY COLUMN `asunto` varchar(200) NOT NULL,
  MODIFY COLUMN `cuerpo` text NOT NULL,
  MODIFY COLUMN `activa` tinyint(1) NOT NULL,
  MODIFY COLUMN `lleva_adjuntos` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `adjuntos` varchar(1000) DEFAULT NULL,
  MODIFY COLUMN `id_usuario` int DEFAULT NULL,
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE `dual_correo_variables`
  COMMENT = '',
  MODIFY COLUMN `clave_plantilla` varchar(60) NOT NULL,
  MODIFY COLUMN `variable` varchar(40) NOT NULL,
  MODIFY COLUMN `tipo` varchar(10) NOT NULL DEFAULT 'TEXTO',
  MODIFY COLUMN `etiqueta` varchar(80) NOT NULL,
  MODIFY COLUMN `descripcion` varchar(255) NOT NULL,
  MODIFY COLUMN `ejemplo` varchar(500) NOT NULL,
  MODIFY COLUMN `fragmento` varchar(300) DEFAULT NULL,
  MODIFY COLUMN `opcional` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `obligatoria` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `orden` smallint unsigned NOT NULL DEFAULT '0';

ALTER TABLE `dual_documento_firmas`
  COMMENT = '',
  MODIFY COLUMN `id_firma` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_documento` int NOT NULL,
  MODIFY COLUMN `rol` varchar(20) NOT NULL,
  MODIFY COLUMN `estado` varchar(20) NOT NULL DEFAULT 'SIN_FIRMAR',
  MODIFY COLUMN `firmado_en` datetime DEFAULT NULL,
  MODIFY COLUMN `firmado_por` int DEFAULT NULL,
  MODIFY COLUMN `metodo` varchar(20) DEFAULT NULL,
  MODIFY COLUMN `id_firma_imagen` int DEFAULT NULL,
  MODIFY COLUMN `id_firma_tutor` int DEFAULT NULL;

ALTER TABLE `dual_documento_plantillas`
  COMMENT = '',
  MODIFY COLUMN `id_plantilla` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_tipo_documento` tinyint unsigned NOT NULL,
  MODIFY COLUMN `archivo` longblob NOT NULL,
  MODIFY COLUMN `nombre_archivo` varchar(255) NOT NULL,
  MODIFY COLUMN `mime_type` varchar(150) NOT NULL,
  MODIFY COLUMN `version` int NOT NULL,
  MODIFY COLUMN `es_activa` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `id_usuario_subida` int NOT NULL,
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `activa_tipo` tinyint unsigned GENERATED ALWAYS AS (if((`es_activa` = 1),`id_tipo_documento`,NULL)) STORED;

ALTER TABLE `dual_documentos`
  COMMENT = '',
  MODIFY COLUMN `id_documento` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_solicitud_alumno` int DEFAULT NULL,
  MODIFY COLUMN `id_solicitud_empresa` int DEFAULT NULL,
  MODIFY COLUMN `id_reserva` int DEFAULT NULL,
  MODIFY COLUMN `id_tipo_documento` tinyint unsigned NOT NULL,
  MODIFY COLUMN `archivo` longblob,
  MODIFY COLUMN `id_estado_validacion` tinyint unsigned NOT NULL DEFAULT '1',
  MODIFY COLUMN `motivo` text,
  MODIFY COLUMN `estado_workflow` varchar(30) DEFAULT NULL,
  MODIFY COLUMN `es_actual` tinyint(1) NOT NULL DEFAULT '1',
  MODIFY COLUMN `id_usuario_origen` int DEFAULT NULL,
  MODIFY COLUMN `origen_documento` varchar(20) NOT NULL DEFAULT 'LEGACY',
  MODIFY COLUMN `id_plantilla` int DEFAULT NULL,
  MODIFY COLUMN `id_documento_origen` int DEFAULT NULL,
  MODIFY COLUMN `registrado_en` datetime DEFAULT NULL,
  MODIFY COLUMN `firmas_exentas_legacy` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `firma_posiciones` json DEFAULT NULL,
  MODIFY COLUMN `padre_actual` varchar(16) GENERATED ALWAYS AS ((case when (`es_actual` = 1) then (case when (`id_solicitud_alumno` is not null) then concat(_utf8mb4'A',`id_solicitud_alumno`) when (`id_solicitud_empresa` is not null) then concat(_utf8mb4'E',`id_solicitud_empresa`) else concat(_utf8mb4'R',`id_reserva`) end) end)) STORED;

ALTER TABLE `dual_empresa_cambios`
  COMMENT = '',
  MODIFY COLUMN `id_cambio` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_solicitud_empresa` int NOT NULL,
  MODIFY COLUMN `id_empresa` int NOT NULL,
  MODIFY COLUMN `id_usuario_solicitante` int NOT NULL,
  MODIFY COLUMN `payload` json NOT NULL,
  MODIFY COLUMN `estado` varchar(20) NOT NULL,
  MODIFY COLUMN `fecha_solicitud` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `fecha_resolucion` datetime DEFAULT NULL,
  MODIFY COLUMN `id_usuario_resolutor` int DEFAULT NULL,
  MODIFY COLUMN `motivo` text,
  MODIFY COLUMN `id_solicitud_pendiente` int GENERATED ALWAYS AS ((case when (`estado` = _utf8mb4'PENDIENTE') then `id_solicitud_empresa` else NULL end)) STORED;

ALTER TABLE `dual_empresa_tutores`
  COMMENT = '',
  MODIFY COLUMN `id_empresa_tutor` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_empresa` int NOT NULL,
  MODIFY COLUMN `id_contacto` int NOT NULL,
  MODIFY COLUMN `activo` tinyint(1) NOT NULL DEFAULT '1',
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `actualizado_en` datetime DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP;

ALTER TABLE `dual_especialidades`
  COMMENT = '',
  MODIFY COLUMN `id_especialidad` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `codigo` varchar(20) NOT NULL,
  MODIFY COLUMN `nombre` varchar(150) NOT NULL,
  MODIFY COLUMN `activa` tinyint(1) NOT NULL DEFAULT '1';

ALTER TABLE `dual_estados_reserva`
  COMMENT = '',
  MODIFY COLUMN `id_estado_reserva` tinyint unsigned NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `nombre` varchar(30) NOT NULL;

ALTER TABLE `dual_estados_validacion`
  COMMENT = '',
  MODIFY COLUMN `id_estado_validacion` tinyint unsigned NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `nombre` varchar(30) NOT NULL;

ALTER TABLE `dual_eventos`
  COMMENT = '',
  MODIFY COLUMN `id_evento` bigint unsigned NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `entidad` varchar(30) NOT NULL,
  MODIFY COLUMN `id_entidad` int NOT NULL,
  MODIFY COLUMN `accion` varchar(40) NOT NULL,
  MODIFY COLUMN `estado_anterior` varchar(40) DEFAULT NULL,
  MODIFY COLUMN `estado_nuevo` varchar(40) DEFAULT NULL,
  MODIFY COLUMN `id_usuario` int DEFAULT NULL,
  MODIFY COLUMN `rol_usuario` varchar(20) DEFAULT NULL,
  MODIFY COLUMN `motivo` text,
  MODIFY COLUMN `detalle` json DEFAULT NULL,
  MODIFY COLUMN `creado_en` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

ALTER TABLE `dual_firma_sesiones`
  COMMENT = '',
  MODIFY COLUMN `id_sesion` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `token_hash` char(64) NOT NULL,
  MODIFY COLUMN `lectura_hash` char(64) NOT NULL,
  MODIFY COLUMN `estado` varchar(10) NOT NULL DEFAULT 'ABIERTA',
  MODIFY COLUMN `imagen` mediumblob,
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `expira_en` datetime NOT NULL;

ALTER TABLE `dual_firmas`
  COMMENT = '',
  MODIFY COLUMN `id_firma` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `titular` varchar(10) NOT NULL,
  MODIFY COLUMN `id_usuario` int DEFAULT NULL,
  MODIFY COLUMN `imagen` mediumblob,
  MODIFY COLUMN `ancho` smallint unsigned NOT NULL,
  MODIFY COLUMN `alto` smallint unsigned NOT NULL,
  MODIFY COLUMN `origen` varchar(10) NOT NULL,
  MODIFY COLUMN `activa` tinyint(1) NOT NULL DEFAULT '1',
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `creado_por` int DEFAULT NULL,
  MODIFY COLUMN `retirada_en` datetime DEFAULT NULL,
  MODIFY COLUMN `activa_clave` varchar(30) GENERATED ALWAYS AS (if((`activa` = 1),concat(`titular`,_utf8mb4':',ifnull(`id_usuario`,0)),NULL)) STORED;

ALTER TABLE `dual_reservas`
  COMMENT = '',
  MODIFY COLUMN `id_reserva` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_solicitud_alumno` int NOT NULL,
  MODIFY COLUMN `id_solicitud_empresa_especialidad` int NOT NULL,
  MODIFY COLUMN `id_estado_reserva` tinyint unsigned NOT NULL DEFAULT '1',
  MODIFY COLUMN `id_tipo_contrato` tinyint unsigned DEFAULT NULL,
  MODIFY COLUMN `id_empresa_tutor` int DEFAULT NULL,
  MODIFY COLUMN `motivo` text,
  MODIFY COLUMN `id_reserva_origen` int DEFAULT NULL,
  MODIFY COLUMN `id_solicitud_alumno_confirmada` int GENERATED ALWAYS AS ((case when (`id_estado_reserva` = 2) then `id_solicitud_alumno` else NULL end)) STORED,
  MODIFY COLUMN `id_alumno_activo` int GENERATED ALWAYS AS ((case when (`id_estado_reserva` in (1,2)) then `id_solicitud_alumno` else NULL end)) STORED;

ALTER TABLE `dual_roles`
  COMMENT = '',
  MODIFY COLUMN `id_rol` tinyint unsigned NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `nombre` varchar(40) NOT NULL;

ALTER TABLE `dual_solicitud_empresa_especialidades`
  COMMENT = '',
  MODIFY COLUMN `id_solicitud_empresa_especialidad` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_solicitud_empresa` int NOT NULL,
  MODIFY COLUMN `id_especialidad` int NOT NULL,
  MODIFY COLUMN `cantidad_alumnos` smallint unsigned NOT NULL;

ALTER TABLE `dual_solicitud_empresa_transportes`
  COMMENT = '',
  MODIFY COLUMN `id_solicitud_empresa` int NOT NULL,
  MODIFY COLUMN `id_transporte` tinyint unsigned NOT NULL;

ALTER TABLE `dual_solicitudes_alumno`
  COMMENT = '',
  MODIFY COLUMN `id_solicitud_alumno` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_alumno` int NOT NULL,
  MODIFY COLUMN `id_convocatoria` int NOT NULL,
  MODIFY COLUMN `id_especialidad` int NOT NULL,
  MODIFY COLUMN `id_estado_validacion` tinyint unsigned NOT NULL DEFAULT '1',
  MODIFY COLUMN `fecha_solicitud` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `motivo` text;

ALTER TABLE `dual_solicitudes_empresa`
  COMMENT = '',
  MODIFY COLUMN `id_solicitud_empresa` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `id_empresa` int NOT NULL,
  MODIFY COLUMN `id_convocatoria` int NOT NULL,
  MODIFY COLUMN `id_estado_validacion` tinyint unsigned NOT NULL DEFAULT '1',
  MODIFY COLUMN `id_representante_legal` int NOT NULL,
  MODIFY COLUMN `id_coordinador_empresa` int NOT NULL,
  MODIFY COLUMN `id_domicilio_legal` int NOT NULL,
  MODIFY COLUMN `id_domicilio_trabajo` int NOT NULL,
  MODIFY COLUMN `descripcion_puesto` text NOT NULL,
  MODIFY COLUMN `fecha_solicitud` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `motivo` text,
  MODIFY COLUMN `transportes_conocidos` tinyint(1) NOT NULL DEFAULT '1';

ALTER TABLE `dual_tipos_contrato`
  COMMENT = '',
  MODIFY COLUMN `id_tipo_contrato` tinyint unsigned NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `nombre` varchar(100) NOT NULL,
  MODIFY COLUMN `nombre_mostrar` varchar(100) NOT NULL;

ALTER TABLE `dual_tipos_documento`
  COMMENT = '',
  MODIFY COLUMN `id_tipo_documento` tinyint unsigned NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `nombre` varchar(40) NOT NULL,
  MODIFY COLUMN `nombre_mostrar` varchar(80) NOT NULL,
  MODIFY COLUMN `ambito` varchar(20) DEFAULT NULL,
  MODIFY COLUMN `generado` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `firma_empresa` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `firma_centro` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `firma_alumno` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `requerido` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `familia_contrato` varchar(10) DEFAULT NULL,
  MODIFY COLUMN `activo` tinyint(1) NOT NULL DEFAULT '1',
  MODIFY COLUMN `es_sistema` tinyint(1) NOT NULL DEFAULT '0',
  MODIFY COLUMN `orden` smallint NOT NULL DEFAULT '100',
  MODIFY COLUMN `creado_en` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE `dual_transportes`
  COMMENT = '',
  MODIFY COLUMN `id_transporte` tinyint unsigned NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `nombre` varchar(50) NOT NULL,
  MODIFY COLUMN `nombre_mostrar` varchar(50) NOT NULL;

ALTER TABLE `dual_usuarios`
  COMMENT = '',
  MODIFY COLUMN `id_usuario` int NOT NULL AUTO_INCREMENT,
  MODIFY COLUMN `nombre_mostrar` varchar(100) NOT NULL,
  MODIFY COLUMN `email` varchar(100) DEFAULT NULL,
  MODIFY COLUMN `password_hash` varchar(255) NOT NULL,
  MODIFY COLUMN `id_rol` tinyint unsigned NOT NULL,
  MODIFY COLUMN `id_contacto` int DEFAULT NULL,
  MODIFY COLUMN `id_alumno` int DEFAULT NULL,
  MODIFY COLUMN `activo` tinyint(1) NOT NULL DEFAULT '1',
  MODIFY COLUMN `must_change_password` tinyint(1) NOT NULL DEFAULT '1';

ALTER TABLE `schema_migrations`
  COMMENT = '',
  MODIFY COLUMN `version` char(3) NOT NULL,
  MODIFY COLUMN `name` varchar(120) NOT NULL,
  MODIFY COLUMN `checksum` char(64) DEFAULT NULL,
  MODIFY COLUMN `applied_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  MODIFY COLUMN `applied_by` varchar(100) DEFAULT NULL,
  MODIFY COLUMN `mode` varchar(10) NOT NULL DEFAULT 'RUN';

-- ── 3. dual_correo_envios ───────────────────────────────────────────────────

ALTER TABLE `dual_correo_envios`
  DROP FOREIGN KEY `fk_dce_usuario`,
  DROP CHECK `chk_dce_estado`;
ALTER TABLE `dual_correo_envios`
  DROP KEY `ix_dce_usuario`,
  MODIFY COLUMN `estado` enum('PENDIENTE','ENVIADO','FALLIDO','OMITIDO') NOT NULL DEFAULT 'PENDIENTE',
  MODIFY COLUMN `id_usuario` int DEFAULT NULL COMMENT 'Who resent it (NULL: automatic)';

-- ── 2. Dates ────────────────────────────────────────────────────────────────

ALTER TABLE `dual_reservas` DROP COLUMN `actualizado_en`, DROP COLUMN `creado_en`;
ALTER TABLE `dual_usuarios` DROP COLUMN `ultimo_acceso_en`, DROP COLUMN `creado_en`;

-- ── 1. Routines, triggers and the view owned by the account running this ────

SET @sql_mode_034 = @@SESSION.sql_mode;
SET SESSION sql_mode = 'IGNORE_SPACE,ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';
DROP FUNCTION IF EXISTS `fn_id_estado_reserva`;
DELIMITER $$
CREATE FUNCTION `fn_id_estado_reserva`(p_nombre VARCHAR(30)) RETURNS tinyint unsigned
    READS SQL DATA
    DETERMINISTIC
BEGIN
  DECLARE v_id TINYINT UNSIGNED DEFAULT NULL;
  SELECT id_estado_reserva INTO v_id FROM dual_estados_reserva WHERE nombre = p_nombre LIMIT 1;
  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Estado de reserva no configurado.';
  END IF;
  RETURN v_id;
END$$
DELIMITER ;
DROP FUNCTION IF EXISTS `fn_id_estado_validacion`;
DELIMITER $$
CREATE FUNCTION `fn_id_estado_validacion`(p_nombre VARCHAR(30)) RETURNS tinyint unsigned
    READS SQL DATA
    DETERMINISTIC
BEGIN
  DECLARE v_id TINYINT UNSIGNED DEFAULT NULL;
  SELECT id_estado_validacion INTO v_id FROM dual_estados_validacion WHERE nombre = p_nombre LIMIT 1;
  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Estado de validación no configurado.';
  END IF;
  RETURN v_id;
END$$
DELIMITER ;
DROP FUNCTION IF EXISTS `fn_id_tipo_documento`;
DELIMITER $$
CREATE FUNCTION `fn_id_tipo_documento`(p_nombre VARCHAR(40)) RETURNS tinyint unsigned
    READS SQL DATA
    DETERMINISTIC
BEGIN
  DECLARE v_id TINYINT UNSIGNED DEFAULT NULL;
  SELECT id_tipo_documento INTO v_id FROM dual_tipos_documento WHERE nombre = p_nombre LIMIT 1;
  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tipo de documento no configurado.';
  END IF;
  RETURN v_id;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_cancelar_reserva`;
DELIMITER $$
CREATE PROCEDURE `sp_cancelar_reserva`(
  IN p_id_reserva INT,
  IN p_motivo TEXT
)
BEGIN
  DECLARE v_estado TINYINT DEFAULT NULL;
  DECLARE v_oferta INT DEFAULT NULL;
  DECLARE v_lock INT DEFAULT NULL;
  DECLARE v_no_data INT DEFAULT 0;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_no_data = 1;

  IF @@autocommit = 1 THEN
    SIGNAL SQLSTATE '45001'
      SET MESSAGE_TEXT = 'sp_cancelar_reserva debe ejecutarse dentro de una transacción (autocommit = 0).';
  END IF;

  IF p_motivo IS NULL OR CHAR_LENGTH(TRIM(p_motivo)) = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Debe indicar el motivo de la cancelación.';
  END IF;

  -- Lock order: the reservation's offer, then the reservation. (The offer of a
  -- reservation never changes, so a plain read finds it.)
  SET v_no_data = 0;
  SELECT id_solicitud_empresa_especialidad INTO v_oferta
    FROM dual_reservas
   WHERE id_reserva = p_id_reserva;
  IF v_no_data = 0 THEN
    SELECT id_solicitud_empresa_especialidad INTO v_lock
      FROM dual_solicitud_empresa_especialidades
     WHERE id_solicitud_empresa_especialidad = v_oferta
     FOR UPDATE;
  END IF;

  SET v_no_data = 0;
  SELECT id_estado_reserva INTO v_estado
    FROM dual_reservas
   WHERE id_reserva = p_id_reserva
   FOR UPDATE;

  IF v_no_data = 1 OR v_estado <> fn_id_estado_reserva('PENDIENTE') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo una reserva PENDIENTE existente puede cancelarse.';
  END IF;

  -- D5: contract type, tutor and documents stay: they describe the cancelled attempt.
  UPDATE dual_reservas
     SET id_estado_reserva = fn_id_estado_reserva('CANCELADA'),
         motivo = p_motivo
   WHERE id_reserva = p_id_reserva;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_cancelar_reserva_admin`;
DELIMITER $$
CREATE PROCEDURE `sp_cancelar_reserva_admin`(
  IN p_id_reserva INT,
  IN p_motivo TEXT
)
BEGIN
  DECLARE v_estado TINYINT DEFAULT NULL;
  DECLARE v_oferta INT DEFAULT NULL;
  DECLARE v_lock INT DEFAULT NULL;
  DECLARE v_no_data INT DEFAULT 0;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_no_data = 1;

  IF @@autocommit = 1 THEN
    SIGNAL SQLSTATE '45001'
      SET MESSAGE_TEXT = 'sp_cancelar_reserva_admin debe ejecutarse dentro de una transacción (autocommit = 0).';
  END IF;

  IF p_motivo IS NULL OR CHAR_LENGTH(TRIM(p_motivo)) = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Debe indicar el motivo de la cancelación.';
  END IF;

  -- Lock order: the reservation's offer, then the reservation. (The offer of a
  -- reservation never changes, so a plain read finds it.)
  SET v_no_data = 0;
  SELECT id_solicitud_empresa_especialidad INTO v_oferta
    FROM dual_reservas
   WHERE id_reserva = p_id_reserva;
  IF v_no_data = 0 THEN
    SELECT id_solicitud_empresa_especialidad INTO v_lock
      FROM dual_solicitud_empresa_especialidades
     WHERE id_solicitud_empresa_especialidad = v_oferta
     FOR UPDATE;
  END IF;

  SET v_no_data = 0;
  SELECT id_estado_reserva INTO v_estado
    FROM dual_reservas
   WHERE id_reserva = p_id_reserva
   FOR UPDATE;

  IF v_no_data = 1 OR v_estado IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La reserva indicada no existe.';
  END IF;

  IF v_estado = fn_id_estado_reserva('CANCELADA') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La reserva ya está cancelada.';
  END IF;

  IF v_estado NOT IN (fn_id_estado_reserva('PENDIENTE'), fn_id_estado_reserva('CONFIRMADA')) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El estado de la reserva no permite cancelación administrativa.';
  END IF;

  UPDATE dual_reservas
     SET id_estado_reserva = fn_id_estado_reserva('CANCELADA'),
         motivo = p_motivo
   WHERE id_reserva = p_id_reserva;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_confirmar_reserva`;
DELIMITER $$
CREATE PROCEDURE `sp_confirmar_reserva`(
  IN p_id_reserva INT,
  IN p_id_tipo_contrato TINYINT UNSIGNED
)
BEGIN
  DECLARE v_pendiente TINYINT UNSIGNED;
  DECLARE v_validado TINYINT UNSIGNED;
  DECLARE v_solicitud_alumno INT DEFAULT NULL;
  DECLARE v_estado_reserva TINYINT DEFAULT NULL;
  DECLARE v_tipo_contrato TINYINT UNSIGNED DEFAULT NULL;
  DECLARE v_nombre_contrato VARCHAR(100) DEFAULT NULL;
  DECLARE v_familia VARCHAR(10) DEFAULT NULL;
  DECLARE v_faltan VARCHAR(500) DEFAULT NULL;
  DECLARE v_msg VARCHAR(128);
  DECLARE v_lock INT DEFAULT NULL;
  DECLARE v_no_data INT DEFAULT 0;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_no_data = 1;

  IF @@autocommit = 1 THEN
    SIGNAL SQLSTATE '45001'
      SET MESSAGE_TEXT = 'sp_confirmar_reserva debe ejecutarse dentro de una transacción (autocommit = 0).';
  END IF;

  SET v_pendiente = fn_id_estado_reserva('PENDIENTE');
  SET v_validado = fn_id_estado_validacion('VALIDADO');

  -- The application id never changes on a reservation (trigger), so a plain read finds it.
  SET v_no_data = 0;
  SELECT `id_solicitud_alumno` INTO v_solicitud_alumno
    FROM `dual_reservas`
   WHERE `id_reserva` = p_id_reserva;
  IF v_no_data = 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La reserva indicada no existe.';
  END IF;

  -- Lock order: student application → the offers of this reservation and of the
  -- pending siblings it will cancel (ascending) → the student's reservations.
  -- With the application locked, no reservation of the student can be created.
  SELECT `id_solicitud_alumno` INTO v_lock
    FROM `dual_solicitudes_alumno`
   WHERE `id_solicitud_alumno` = v_solicitud_alumno
   FOR UPDATE;

  SELECT COUNT(*) INTO v_lock
    FROM (SELECT ee.`id_solicitud_empresa_especialidad`
            FROM `dual_solicitud_empresa_especialidades` ee
           WHERE ee.`id_solicitud_empresa_especialidad` IN (
                   SELECT r.`id_solicitud_empresa_especialidad`
                     FROM `dual_reservas` r
                    WHERE r.`id_solicitud_alumno` = v_solicitud_alumno
                      AND (r.`id_reserva` = p_id_reserva OR r.`id_estado_reserva` = v_pendiente))
           ORDER BY ee.`id_solicitud_empresa_especialidad`
           FOR UPDATE) x;

  SELECT COUNT(*) INTO v_lock
    FROM `dual_reservas` FORCE INDEX (`ix_dr_solicitud_alumno`)
   WHERE `id_solicitud_alumno` = v_solicitud_alumno
   FOR UPDATE;

  SELECT `id_estado_reserva`, `id_tipo_contrato`
    INTO v_estado_reserva, v_tipo_contrato
    FROM `dual_reservas`
   WHERE `id_reserva` = p_id_reserva
   FOR UPDATE;

  IF v_estado_reserva <> v_pendiente THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo una reserva PENDIENTE puede confirmarse.';
  END IF;

  IF v_tipo_contrato IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Indica el tipo de contrato de la reserva antes de confirmarla.';
  END IF;

  IF p_id_tipo_contrato IS NOT NULL AND p_id_tipo_contrato <> v_tipo_contrato THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El tipo de contrato no coincide con el registrado en la reserva.';
  END IF;

  SELECT `nombre` INTO v_nombre_contrato
    FROM `dual_tipos_contrato`
   WHERE `id_tipo_contrato` = v_tipo_contrato;

  -- Same family rule as documentCatalogue.familiaContrato.
  SET v_familia = IF(LOWER(v_nombre_contrato) LIKE '%beca%', 'beca', 'contrato');

  -- Every active required type of the reservation that applies to its contract
  -- family (or to every family) needs a current, validated file.
  SELECT GROUP_CONCAT(td.`nombre_mostrar` ORDER BY td.`orden` SEPARATOR ', ') INTO v_faltan
    FROM `dual_tipos_documento` td
    LEFT JOIN `dual_documentos` d
      ON d.`id_reserva` = p_id_reserva
     AND d.`id_tipo_documento` = td.`id_tipo_documento`
     AND d.`es_actual` = 1
     AND d.`archivo` IS NOT NULL
     AND d.`id_estado_validacion` = v_validado
   WHERE td.`ambito` = 'reserva' AND td.`requerido` = 1 AND td.`activo` = 1
     AND (td.`familia_contrato` IS NULL OR td.`familia_contrato` = v_familia)
     AND d.`id_documento` IS NULL
   FOR SHARE OF d;

  IF v_faltan IS NOT NULL THEN
    SET v_msg = LEFT(CONCAT('Para confirmar la reserva faltan firmados y validados: ', v_faltan, '.'), 128);
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
  END IF;

  UPDATE `dual_reservas`
     SET `id_estado_reserva` = fn_id_estado_reserva('CONFIRMADA'),
         `motivo` = NULL
   WHERE `id_reserva` = p_id_reserva;

  -- D5: the other pending attempts are cancelled and keep their contract type.
  UPDATE `dual_reservas`
     SET `id_estado_reserva` = fn_id_estado_reserva('CANCELADA'),
         `motivo` = 'Alumno asignado a otra empresa.'
   WHERE `id_solicitud_alumno` = v_solicitud_alumno
     AND `id_reserva` <> p_id_reserva
     AND `id_estado_reserva` = v_pendiente;
END$$
DELIMITER ;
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
DROP PROCEDURE IF EXISTS `sp_guardar_documento`;
DELIMITER $$
CREATE PROCEDURE `sp_guardar_documento`(
  IN p_id_solicitud_alumno  INT,
  IN p_id_solicitud_empresa INT,
  IN p_id_reserva           INT,
  IN p_id_tipo_documento    INT,
  IN p_archivo              LONGBLOB
)
BEGIN
  DECLARE v_id INT DEFAULT NULL;

  -- One branch per parent, so each lookup (and its lock) uses that parent's index.
  IF p_id_solicitud_alumno IS NOT NULL THEN
    SELECT `id_documento` INTO v_id FROM `dual_documentos`
     WHERE `id_solicitud_alumno` = p_id_solicitud_alumno
       AND `id_tipo_documento` = p_id_tipo_documento AND `es_actual` = 1
     ORDER BY `id_documento` DESC LIMIT 1
     FOR UPDATE;
  ELSEIF p_id_solicitud_empresa IS NOT NULL THEN
    SELECT `id_documento` INTO v_id FROM `dual_documentos`
     WHERE `id_solicitud_empresa` = p_id_solicitud_empresa
       AND `id_tipo_documento` = p_id_tipo_documento AND `es_actual` = 1
     ORDER BY `id_documento` DESC LIMIT 1
     FOR UPDATE;
  ELSEIF p_id_reserva IS NOT NULL THEN
    SELECT `id_documento` INTO v_id FROM `dual_documentos`
     WHERE `id_reserva` = p_id_reserva
       AND `id_tipo_documento` = p_id_tipo_documento AND `es_actual` = 1
     ORDER BY `id_documento` DESC LIMIT 1
     FOR UPDATE;
  END IF;

  IF v_id IS NOT NULL THEN
    UPDATE `dual_documentos`
       SET `archivo` = p_archivo,
           `id_estado_validacion` = fn_id_estado_validacion('PENDIENTE'),
           `motivo` = NULL,
           `estado_workflow` = 'SUBIDO'
     WHERE `id_documento` = v_id;
    SELECT v_id AS id_documento;
  ELSE
    INSERT INTO `dual_documentos`
      (`id_solicitud_alumno`, `id_solicitud_empresa`, `id_reserva`, `id_tipo_documento`, `archivo`,
       `id_estado_validacion`, `estado_workflow`, `es_actual`, `origen_documento`)
    VALUES (p_id_solicitud_alumno, p_id_solicitud_empresa, p_id_reserva, p_id_tipo_documento, p_archivo,
            fn_id_estado_validacion('PENDIENTE'), 'SUBIDO', 1, 'LEGACY');
    SELECT LAST_INSERT_ID() AS id_documento;
  END IF;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_reasignar_reserva`;
DELIMITER $$
CREATE PROCEDURE `sp_reasignar_reserva`(
  IN p_id_reserva_origen INT,
  IN p_id_oferta_destino INT,
  IN p_motivo TEXT
)
BEGIN
  DECLARE v_pendiente TINYINT UNSIGNED;
  DECLARE v_confirmada TINYINT UNSIGNED;
  DECLARE v_cancelada TINYINT UNSIGNED;
  DECLARE v_id_alumno INT DEFAULT NULL;
  DECLARE v_oferta_origen INT DEFAULT NULL;
  DECLARE v_estado_origen TINYINT DEFAULT NULL;
  DECLARE v_solicitud_empresa INT DEFAULT NULL;
  DECLARE v_cantidad INT DEFAULT NULL;
  DECLARE v_ocupadas INT DEFAULT 0;
  DECLARE v_activas_par INT DEFAULT 0;
  DECLARE v_id_nueva INT DEFAULT NULL;
  DECLARE v_lock INT DEFAULT NULL;
  DECLARE v_estado_alumno TINYINT UNSIGNED DEFAULT NULL;
  DECLARE v_estado_empresa TINYINT UNSIGNED DEFAULT NULL;
  DECLARE v_no_data INT DEFAULT 0;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_no_data = 1;

  IF @@autocommit = 1 THEN
    SIGNAL SQLSTATE '45001'
      SET MESSAGE_TEXT = 'sp_reasignar_reserva debe ejecutarse dentro de una transacción (autocommit = 0).';
  END IF;

  IF p_motivo IS NULL OR CHAR_LENGTH(TRIM(p_motivo)) = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Debe indicar el motivo de la reasignación.';
  END IF;

  SET v_pendiente = fn_id_estado_reserva('PENDIENTE');
  SET v_confirmada = fn_id_estado_reserva('CONFIRMADA');
  SET v_cancelada = fn_id_estado_reserva('CANCELADA');

  -- Application and offer of a reservation never change (trigger): plain read.
  SET v_no_data = 0;
  SELECT id_solicitud_alumno, id_solicitud_empresa_especialidad
    INTO v_id_alumno, v_oferta_origen
    FROM dual_reservas
   WHERE id_reserva = p_id_reserva_origen;
  IF v_no_data = 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La reserva de origen no existe.';
  END IF;

  IF v_oferta_origen = p_id_oferta_destino THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La oferta de destino debe ser distinta a la actual.';
  END IF;

  -- Lock order: student application → company application → offers → reservations.
  SELECT id_estado_validacion INTO v_estado_alumno
    FROM dual_solicitudes_alumno
   WHERE id_solicitud_alumno = v_id_alumno
   FOR UPDATE;

  SET v_no_data = 0;
  SELECT id_solicitud_empresa INTO v_solicitud_empresa
    FROM dual_solicitud_empresa_especialidades
   WHERE id_solicitud_empresa_especialidad = p_id_oferta_destino;
  IF v_no_data = 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La oferta de destino no existe.';
  END IF;

  SELECT id_estado_validacion INTO v_estado_empresa
    FROM dual_solicitudes_empresa
   WHERE id_solicitud_empresa = v_solicitud_empresa
   FOR SHARE;

  -- Eligibility before places (trg_dr_bi_reglas checks it again on the insert).
  IF v_estado_alumno <> fn_id_estado_validacion('VALIDADO')
     OR v_estado_empresa <> fn_id_estado_validacion('VALIDADO') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo se pueden reservar alumnos y empresas validados.';
  END IF;

  -- Both offers (the origin's state changes, the destination gets a place), ascending.
  SELECT COUNT(*) INTO v_lock
    FROM (SELECT id_solicitud_empresa_especialidad
            FROM dual_solicitud_empresa_especialidades
           WHERE id_solicitud_empresa_especialidad IN (v_oferta_origen, p_id_oferta_destino)
           ORDER BY id_solicitud_empresa_especialidad
           FOR UPDATE) x;

  SELECT cantidad_alumnos INTO v_cantidad
    FROM dual_solicitud_empresa_especialidades
   WHERE id_solicitud_empresa_especialidad = p_id_oferta_destino
   FOR UPDATE;

  SELECT COUNT(*) INTO v_lock
    FROM dual_reservas FORCE INDEX (ix_dr_solicitud_alumno)
   WHERE id_solicitud_alumno = v_id_alumno
   FOR UPDATE;

  SELECT id_estado_reserva INTO v_estado_origen
    FROM dual_reservas
   WHERE id_reserva = p_id_reserva_origen
   FOR UPDATE;

  IF v_estado_origen = v_cancelada THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'No se puede reasignar una reserva cancelada.';
  END IF;

  SELECT COUNT(*) INTO v_activas_par
    FROM dual_reservas FORCE INDEX (ix_dr_solicitud_alumno)
   WHERE id_solicitud_alumno = v_id_alumno
     AND id_solicitud_empresa_especialidad = p_id_oferta_destino
     AND id_estado_reserva IN (v_pendiente, v_confirmada)
   FOR UPDATE;

  IF v_activas_par > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El alumno ya tiene una reserva activa con esa oferta.';
  END IF;

  SELECT COUNT(*) INTO v_ocupadas
    FROM dual_reservas FORCE INDEX (ix_dual_reservas_oferta_estado)
   WHERE id_solicitud_empresa_especialidad = p_id_oferta_destino
     AND id_estado_reserva IN (v_pendiente, v_confirmada)
   FOR UPDATE;

  IF v_ocupadas >= v_cantidad THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'No quedan plazas disponibles en la oferta de destino.';
  END IF;

  -- The cancelled origin keeps its contract type, tutor and documents (D5).
  UPDATE dual_reservas
     SET id_estado_reserva = v_cancelada,
         motivo = p_motivo
   WHERE id_reserva = p_id_reserva_origen;

  INSERT INTO dual_reservas
    (id_solicitud_alumno, id_solicitud_empresa_especialidad, id_estado_reserva, id_reserva_origen)
  VALUES (v_id_alumno, p_id_oferta_destino, v_pendiente, p_id_reserva_origen);
  SET v_id_nueva = LAST_INSERT_ID();

  SELECT v_id_nueva AS id_reserva, p_id_reserva_origen AS id_reserva_origen;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_rechazar_documento`;
DELIMITER $$
CREATE PROCEDURE `sp_rechazar_documento`(
  IN p_id_documento INT,
  IN p_motivo TEXT
)
BEGIN
  IF p_motivo IS NULL OR CHAR_LENGTH(TRIM(p_motivo)) = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Debe indicar el motivo del rechazo del documento.';
  END IF;

  UPDATE dual_documentos
     SET id_estado_validacion = fn_id_estado_validacion('RECHAZADO'),
         motivo = p_motivo
   WHERE id_documento = p_id_documento;

  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El documento indicado no existe.';
  END IF;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_rechazar_solicitud_alumno`;
DELIMITER $$
CREATE PROCEDURE `sp_rechazar_solicitud_alumno`(
  IN p_id_solicitud_alumno INT,
  IN p_motivo TEXT
)
BEGIN
  IF p_motivo IS NULL OR CHAR_LENGTH(TRIM(p_motivo)) = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Debe indicar el motivo del rechazo de la solicitud de alumno.';
  END IF;

  UPDATE dual_solicitudes_alumno
     SET id_estado_validacion = fn_id_estado_validacion('RECHAZADO'),
         motivo = p_motivo
   WHERE id_solicitud_alumno = p_id_solicitud_alumno;

  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La solicitud de alumno indicada no existe.';
  END IF;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_rechazar_solicitud_empresa`;
DELIMITER $$
CREATE PROCEDURE `sp_rechazar_solicitud_empresa`(
  IN p_id_solicitud_empresa INT,
  IN p_motivo TEXT
)
BEGIN
  IF p_motivo IS NULL OR CHAR_LENGTH(TRIM(p_motivo)) = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Debe indicar el motivo del rechazo de la solicitud de empresa.';
  END IF;

  UPDATE dual_solicitudes_empresa
     SET id_estado_validacion = fn_id_estado_validacion('RECHAZADO'),
         motivo = p_motivo
   WHERE id_solicitud_empresa = p_id_solicitud_empresa;

  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La solicitud de empresa indicada no existe.';
  END IF;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_regla_documento`;
DELIMITER $$
CREATE PROCEDURE `sp_regla_documento`(
  IN p_id_solicitud_alumno INT,
  IN p_id_solicitud_empresa INT,
  IN p_id_reserva INT,
  IN p_id_tipo_documento TINYINT UNSIGNED,
  IN p_id_estado_validacion TINYINT UNSIGNED,
  IN p_motivo TEXT
)
BEGIN
  DECLARE v_ambito VARCHAR(20) DEFAULT NULL;

  IF (p_id_solicitud_alumno IS NOT NULL) + (p_id_solicitud_empresa IS NOT NULL) + (p_id_reserva IS NOT NULL) <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Cada documento debe pertenecer exactamente a una solicitud o reserva.';
  END IF;

  SELECT `ambito` INTO v_ambito FROM `dual_tipos_documento` WHERE `id_tipo_documento` = p_id_tipo_documento;
  IF (v_ambito = 'solicitud_alumno' AND p_id_solicitud_alumno IS NULL)
     OR (v_ambito = 'solicitud_empresa' AND p_id_solicitud_empresa IS NULL)
     OR (v_ambito = 'reserva' AND p_id_reserva IS NULL) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El tipo de documento no corresponde al registro padre indicado.';
  END IF;

  CALL `sp_regla_motivo`(p_id_estado_validacion = fn_id_estado_validacion('RECHAZADO'), p_motivo,
    'Un documento rechazado requiere motivo.',
    'El motivo solo se guarda cuando un documento es rechazado.');
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_regla_motivo`;
DELIMITER $$
CREATE PROCEDURE `sp_regla_motivo`(
  IN p_rechazado TINYINT,
  IN p_motivo TEXT,
  IN p_msg_requiere VARCHAR(128),
  IN p_msg_solo VARCHAR(128)
)
BEGIN
  IF p_rechazado AND (p_motivo IS NULL OR CHAR_LENGTH(TRIM(p_motivo)) = 0) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = p_msg_requiere;
  END IF;
  IF NOT p_rechazado AND p_motivo IS NOT NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = p_msg_solo;
  END IF;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_regla_solicitud_empresa`;
DELIMITER $$
CREATE PROCEDURE `sp_regla_solicitud_empresa`(
  IN p_id_empresa INT,
  IN p_id_representante_legal INT,
  IN p_id_coordinador_empresa INT,
  IN p_id_domicilio_legal INT,
  IN p_id_domicilio_trabajo INT,
  IN p_id_estado_validacion TINYINT UNSIGNED,
  IN p_motivo TEXT
)
BEGIN
  DECLARE v_otras INT DEFAULT 0;

  SELECT (SELECT COUNT(*) FROM `ge_contactos` c JOIN `ge_domicilios` d ON d.`iddomicilio` = c.`iddomicilio`
           WHERE c.`idcontacto` IN (p_id_representante_legal, p_id_coordinador_empresa)
             AND d.`idempresa` <> p_id_empresa)
       + (SELECT COUNT(*) FROM `ge_domicilios`
           WHERE `iddomicilio` IN (p_id_domicilio_legal, p_id_domicilio_trabajo)
             AND `idempresa` <> p_id_empresa)
    INTO v_otras;
  IF v_otras > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Contactos y domicilios deben pertenecer a la misma empresa de la solicitud.';
  END IF;

  CALL `sp_regla_motivo`(p_id_estado_validacion = fn_id_estado_validacion('RECHAZADO'), p_motivo,
    'Una solicitud de empresa rechazada requiere motivo.',
    'El motivo solo se guarda cuando la solicitud de empresa es rechazada.');
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_regla_usuario`;
DELIMITER $$
CREATE PROCEDURE `sp_regla_usuario`(
  IN p_id_rol TINYINT UNSIGNED,
  IN p_id_contacto INT,
  IN p_id_alumno INT,
  IN p_email VARCHAR(100)
)
BEGIN
  DECLARE v_rol VARCHAR(40) DEFAULT NULL;
  SELECT `nombre` INTO v_rol FROM `dual_roles` WHERE `id_rol` = p_id_rol;

  IF v_rol = 'EMPRESA' THEN
    IF p_id_contacto IS NULL THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Un usuario EMPRESA debe estar vinculado a un contacto de empresa.';
    END IF;
    IF p_id_alumno IS NOT NULL THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Un usuario EMPRESA no puede estar vinculado a un alumno.';
    END IF;
  ELSEIF v_rol = 'ALUMNO' THEN
    IF p_id_alumno IS NULL THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Un usuario ALUMNO debe estar vinculado a un alumno.';
    END IF;
    IF p_id_contacto IS NOT NULL THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Un usuario ALUMNO no puede estar vinculado a un contacto de empresa.';
    END IF;
  ELSEIF v_rol IN ('ADMINISTRADOR', 'COORDINADOR') THEN
    IF p_email IS NULL OR TRIM(p_email) = '' THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Un usuario ADMINISTRADOR o COORDINADOR necesita un email de acceso.';
    END IF;
  END IF;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_reservar_alumno`;
DELIMITER $$
CREATE PROCEDURE `sp_reservar_alumno`(
  IN p_id_solicitud_alumno INT,
  IN p_id_solicitud_empresa_especialidad INT
)
BEGIN
  DECLARE v_pendiente TINYINT UNSIGNED;
  DECLARE v_confirmada TINYINT UNSIGNED;
  DECLARE v_lock INT DEFAULT NULL;
  DECLARE v_solicitud_empresa INT DEFAULT NULL;
  DECLARE v_cantidad INT DEFAULT NULL;
  DECLARE v_ocupadas INT DEFAULT 0;
  DECLARE v_confirmadas INT DEFAULT 0;
  DECLARE v_activas_par INT DEFAULT 0;
  DECLARE v_estado_alumno TINYINT UNSIGNED DEFAULT NULL;
  DECLARE v_estado_empresa TINYINT UNSIGNED DEFAULT NULL;
  DECLARE v_no_data INT DEFAULT 0;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_no_data = 1;

  IF @@autocommit = 1 THEN
    SIGNAL SQLSTATE '45001'
      SET MESSAGE_TEXT = 'sp_reservar_alumno debe ejecutarse dentro de una transacción (autocommit = 0).';
  END IF;

  SET v_pendiente = fn_id_estado_reserva('PENDIENTE');
  SET v_confirmada = fn_id_estado_reserva('CONFIRMADA');

  -- Lock order: student application → company application → offer → reservations.
  SET v_no_data = 0;
  SELECT id_estado_validacion INTO v_estado_alumno
    FROM dual_solicitudes_alumno
   WHERE id_solicitud_alumno = p_id_solicitud_alumno
   FOR UPDATE;
  IF v_no_data = 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La solicitud del alumno no existe.';
  END IF;

  SET v_no_data = 0;
  SELECT id_solicitud_empresa INTO v_solicitud_empresa
    FROM dual_solicitud_empresa_especialidades
   WHERE id_solicitud_empresa_especialidad = p_id_solicitud_empresa_especialidad;
  IF v_no_data = 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La especialidad solicitada por la empresa no existe.';
  END IF;

  SELECT id_estado_validacion INTO v_estado_empresa
    FROM dual_solicitudes_empresa
   WHERE id_solicitud_empresa = v_solicitud_empresa
   FOR SHARE;

  -- Eligibility before places, so a withdrawn or rejected application is told the
  -- real reason (trg_dr_bi_reglas checks it again, with convocatoria and ciclo).
  IF v_estado_alumno <> fn_id_estado_validacion('VALIDADO')
     OR v_estado_empresa <> fn_id_estado_validacion('VALIDADO') THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo se pueden reservar alumnos y empresas validados.';
  END IF;

  SELECT cantidad_alumnos INTO v_cantidad
    FROM dual_solicitud_empresa_especialidades
   WHERE id_solicitud_empresa_especialidad = p_id_solicitud_empresa_especialidad
   FOR UPDATE;

  SELECT COUNT(*) INTO v_confirmadas
    FROM dual_reservas FORCE INDEX (ix_dr_solicitud_alumno)
   WHERE id_solicitud_alumno = p_id_solicitud_alumno
     AND id_estado_reserva = v_confirmada
   FOR UPDATE;

  SELECT COUNT(*) INTO v_activas_par
    FROM dual_reservas FORCE INDEX (ix_dr_solicitud_alumno)
   WHERE id_solicitud_alumno = p_id_solicitud_alumno
     AND id_solicitud_empresa_especialidad = p_id_solicitud_empresa_especialidad
     AND id_estado_reserva IN (v_pendiente, v_confirmada)
   FOR UPDATE;

  SELECT COUNT(*) INTO v_ocupadas
    FROM dual_reservas FORCE INDEX (ix_dual_reservas_oferta_estado)
   WHERE id_solicitud_empresa_especialidad = p_id_solicitud_empresa_especialidad
     AND id_estado_reserva IN (v_pendiente, v_confirmada)
   FOR UPDATE;

  IF v_activas_par > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El alumno ya tiene una reserva activa con esta oferta.';
  END IF;

  IF v_confirmadas > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El alumno ya tiene una reserva confirmada.';
  END IF;

  IF v_ocupadas >= v_cantidad THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'No quedan plazas disponibles para esta especialidad.';
  END IF;

  -- D2: always a new row; an earlier cancelled attempt stays as it was.
  INSERT INTO dual_reservas (id_solicitud_alumno, id_solicitud_empresa_especialidad, id_estado_reserva)
  VALUES (p_id_solicitud_alumno, p_id_solicitud_empresa_especialidad, v_pendiente);

  SELECT LAST_INSERT_ID() AS id_reserva;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_validar_documento`;
DELIMITER $$
CREATE PROCEDURE `sp_validar_documento`(
  IN p_id_documento INT
)
BEGIN
  UPDATE dual_documentos
     SET id_estado_validacion = fn_id_estado_validacion('VALIDADO'),
         motivo = NULL
   WHERE id_documento = p_id_documento;

  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El documento indicado no existe.';
  END IF;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_validar_solicitud_alumno`;
DELIMITER $$
CREATE PROCEDURE `sp_validar_solicitud_alumno`(
  IN p_id_solicitud_alumno INT
)
BEGIN
  DECLARE v_validado TINYINT UNSIGNED;
  DECLARE v_faltan VARCHAR(500) DEFAULT NULL;
  DECLARE v_msg VARCHAR(128);

  SET v_validado = fn_id_estado_validacion('VALIDADO');

  SELECT GROUP_CONCAT(td.`nombre_mostrar` ORDER BY td.`orden` SEPARATOR ', ') INTO v_faltan
    FROM `dual_tipos_documento` td
   WHERE td.`ambito` = 'solicitud_alumno' AND td.`requerido` = 1 AND td.`activo` = 1
     AND NOT EXISTS (SELECT 1 FROM `dual_documentos` d
                      WHERE d.`id_solicitud_alumno` = p_id_solicitud_alumno
                        AND d.`id_tipo_documento` = td.`id_tipo_documento`
                        AND d.`es_actual` = 1
                        AND d.`id_estado_validacion` = v_validado);
  IF v_faltan IS NOT NULL THEN
    SET v_msg = LEFT(CONCAT('Para validar al alumno faltan por validar: ', v_faltan, '.'), 128);
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
  END IF;

  UPDATE `dual_solicitudes_alumno`
     SET `id_estado_validacion` = v_validado,
         `motivo` = NULL
   WHERE `id_solicitud_alumno` = p_id_solicitud_alumno;

  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La solicitud de alumno indicada no existe.';
  END IF;
END$$
DELIMITER ;
DROP PROCEDURE IF EXISTS `sp_validar_solicitud_empresa`;
DELIMITER $$
CREATE PROCEDURE `sp_validar_solicitud_empresa`(
  IN p_id_solicitud_empresa INT
)
BEGIN
  DECLARE v_validado TINYINT UNSIGNED;
  DECLARE v_faltan VARCHAR(500) DEFAULT NULL;
  DECLARE v_msg VARCHAR(128);
  DECLARE v_especialidades INT DEFAULT 0;

  SET v_validado = fn_id_estado_validacion('VALIDADO');

  SELECT GROUP_CONCAT(td.`nombre_mostrar` ORDER BY td.`orden` SEPARATOR ', ') INTO v_faltan
    FROM `dual_tipos_documento` td
   WHERE td.`ambito` = 'solicitud_empresa' AND td.`requerido` = 1 AND td.`activo` = 1
     AND NOT EXISTS (SELECT 1 FROM `dual_documentos` d
                      WHERE d.`id_solicitud_empresa` = p_id_solicitud_empresa
                        AND d.`id_tipo_documento` = td.`id_tipo_documento`
                        AND d.`es_actual` = 1
                        AND d.`id_estado_validacion` = v_validado);
  IF v_faltan IS NOT NULL THEN
    SET v_msg = LEFT(CONCAT('Para validar la empresa faltan por validar: ', v_faltan, '.'), 128);
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_msg;
  END IF;

  SELECT COUNT(*) INTO v_especialidades
    FROM `dual_solicitud_empresa_especialidades`
   WHERE `id_solicitud_empresa` = p_id_solicitud_empresa;
  IF v_especialidades = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La empresa debe solicitar al menos una especialidad.';
  END IF;

  UPDATE `dual_solicitudes_empresa`
     SET `id_estado_validacion` = v_validado,
         `motivo` = NULL
   WHERE `id_solicitud_empresa` = p_id_solicitud_empresa;

  IF ROW_COUNT() = 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La solicitud de empresa indicada no existe.';
  END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dd_bi_reglas`;
DELIMITER $$
CREATE TRIGGER `trg_dd_bi_reglas` BEFORE INSERT ON `dual_documentos` FOR EACH ROW BEGIN
  CALL `sp_regla_documento`(NEW.id_solicitud_alumno, NEW.id_solicitud_empresa, NEW.id_reserva,
                            NEW.id_tipo_documento, NEW.id_estado_validacion, NEW.motivo);
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dd_bu_reglas`;
DELIMITER $$
CREATE TRIGGER `trg_dd_bu_reglas` BEFORE UPDATE ON `dual_documentos` FOR EACH ROW BEGIN
  CALL `sp_regla_documento`(NEW.id_solicitud_alumno, NEW.id_solicitud_empresa, NEW.id_reserva,
                            NEW.id_tipo_documento, NEW.id_estado_validacion, NEW.motivo);
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_de_bd_inmutable`;
DELIMITER $$
CREATE TRIGGER `trg_de_bd_inmutable` BEFORE DELETE ON `dual_eventos` FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El registro de auditoría no se puede borrar.';
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_de_bu_inmutable`;
DELIMITER $$
CREATE TRIGGER `trg_de_bu_inmutable` BEFORE UPDATE ON `dual_eventos` FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El registro de auditoría no se puede modificar.';
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dr_bi_reglas`;
DELIMITER $$
CREATE TRIGGER `trg_dr_bi_reglas` BEFORE INSERT ON `dual_reservas` FOR EACH ROW BEGIN
  DECLARE v_pendiente TINYINT UNSIGNED;
  DECLARE v_confirmada TINYINT UNSIGNED;
  DECLARE v_cancelada TINYINT UNSIGNED;
  DECLARE v_validado TINYINT UNSIGNED;
  DECLARE v_estado_alumno TINYINT DEFAULT NULL;
  DECLARE v_estado_empresa TINYINT DEFAULT NULL;
  DECLARE v_convocatoria_alumno INT DEFAULT NULL;
  DECLARE v_convocatoria_empresa INT DEFAULT NULL;
  DECLARE v_especialidad_alumno INT DEFAULT NULL;
  DECLARE v_especialidad_empresa INT DEFAULT NULL;
  DECLARE v_solicitud_empresa INT DEFAULT NULL;
  DECLARE v_cantidad INT DEFAULT 0;
  DECLARE v_ocupadas INT DEFAULT 0;
  DECLARE v_confirmadas INT DEFAULT 0;
  DECLARE v_origen_alumno INT DEFAULT NULL;
  DECLARE v_origen_estado TINYINT DEFAULT NULL;

  SET v_pendiente = fn_id_estado_reserva('PENDIENTE');
  SET v_confirmada = fn_id_estado_reserva('CONFIRMADA');
  SET v_cancelada = fn_id_estado_reserva('CANCELADA');
  SET v_validado = fn_id_estado_validacion('VALIDADO');

  -- Locking reads: the latest committed values, whatever snapshot the caller holds.
  SELECT sa.id_estado_validacion, sa.id_convocatoria, sa.id_especialidad
    INTO v_estado_alumno, v_convocatoria_alumno, v_especialidad_alumno
    FROM dual_solicitudes_alumno sa
   WHERE sa.id_solicitud_alumno = NEW.id_solicitud_alumno
   FOR SHARE;

  SELECT ee.id_solicitud_empresa, ee.id_especialidad, ee.cantidad_alumnos
    INTO v_solicitud_empresa, v_especialidad_empresa, v_cantidad
    FROM dual_solicitud_empresa_especialidades ee
   WHERE ee.id_solicitud_empresa_especialidad = NEW.id_solicitud_empresa_especialidad
   FOR SHARE;

  SELECT se.id_estado_validacion, se.id_convocatoria
    INTO v_estado_empresa, v_convocatoria_empresa
    FROM dual_solicitudes_empresa se
   WHERE se.id_solicitud_empresa = v_solicitud_empresa
   FOR SHARE;

  IF v_estado_alumno <> v_validado OR v_estado_empresa <> v_validado THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo se pueden reservar alumnos y empresas validados.';
  END IF;

  IF v_convocatoria_alumno <> v_convocatoria_empresa THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Alumno y empresa deben pertenecer a la misma convocatoria.';
  END IF;

  IF v_especialidad_alumno <> v_especialidad_empresa THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La especialidad del alumno no coincide con la especialidad solicitada por la empresa.';
  END IF;

  IF NEW.id_estado_reserva IN (v_pendiente, v_confirmada) THEN
    SELECT COUNT(*) INTO v_ocupadas
      FROM dual_reservas FORCE INDEX (ix_dual_reservas_oferta_estado)
     WHERE id_solicitud_empresa_especialidad = NEW.id_solicitud_empresa_especialidad
       AND id_estado_reserva IN (v_pendiente, v_confirmada)
     FOR SHARE;

    IF v_ocupadas >= v_cantidad THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'No quedan plazas disponibles para esta especialidad de empresa.';
    END IF;

    SELECT COUNT(*) INTO v_confirmadas
      FROM dual_reservas FORCE INDEX (ix_dr_solicitud_alumno)
     WHERE id_solicitud_alumno = NEW.id_solicitud_alumno
       AND id_estado_reserva = v_confirmada
     FOR SHARE;

    IF v_confirmadas > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'El alumno ya tiene una reserva confirmada.';
    END IF;
  END IF;

  -- A reassignment points at the cancelled reservation of the same application.
  IF NEW.id_reserva_origen IS NOT NULL THEN
    SELECT id_solicitud_alumno, id_estado_reserva
      INTO v_origen_alumno, v_origen_estado
      FROM dual_reservas
     WHERE id_reserva = NEW.id_reserva_origen
     FOR SHARE;
    IF NOT (v_origen_alumno <=> NEW.id_solicitud_alumno) OR NOT (v_origen_estado <=> v_cancelada) THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'La reserva de origen debe ser una reserva cancelada del mismo alumno.';
    END IF;
  END IF;

  IF NEW.id_estado_reserva = v_confirmada AND NEW.id_tipo_contrato IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Una reserva confirmada requiere tipo de contrato.';
  END IF;

  IF NEW.id_estado_reserva <> v_confirmada AND NEW.id_tipo_contrato IS NOT NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'El tipo de contrato solo se indica en una reserva confirmada.';
  END IF;

  IF NEW.id_estado_reserva = v_cancelada
     AND (NEW.motivo IS NULL OR CHAR_LENGTH(TRIM(NEW.motivo)) = 0) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Una reserva cancelada requiere motivo.';
  END IF;
END$$
DELIMITER ;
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
DROP TRIGGER IF EXISTS `trg_dsee_bu_cupo`;
DELIMITER $$
CREATE TRIGGER `trg_dsee_bu_cupo` BEFORE UPDATE ON `dual_solicitud_empresa_especialidades` FOR EACH ROW BEGIN
  DECLARE v_activas INT DEFAULT 0;
  IF NEW.cantidad_alumnos < OLD.cantidad_alumnos THEN
    SELECT COUNT(*) INTO v_activas
      FROM dual_reservas FORCE INDEX (ix_dual_reservas_oferta_estado)
     WHERE id_solicitud_empresa_especialidad = OLD.id_solicitud_empresa_especialidad
       AND id_estado_reserva IN (fn_id_estado_reserva('PENDIENTE'), fn_id_estado_reserva('CONFIRMADA'))
     FOR SHARE;
    IF NEW.cantidad_alumnos < v_activas THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'No se pueden reducir las plazas por debajo de las reservas activas.';
    END IF;
  END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dsa_bi_reglas`;
DELIMITER $$
CREATE TRIGGER `trg_dsa_bi_reglas` BEFORE INSERT ON `dual_solicitudes_alumno` FOR EACH ROW BEGIN
  DECLARE v_activa TINYINT DEFAULT 0;

  -- Checked here (before NOT NULL) so the caller gets a readable message.
  IF NEW.id_especialidad IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'La solicitud de alumno debe indicar la especialidad.';
  END IF;

  SELECT `activa` INTO v_activa FROM `dual_convocatorias` WHERE `id_convocatoria` = NEW.id_convocatoria;
  IF v_activa <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo se pueden crear solicitudes en la convocatoria activa.';
  END IF;

  CALL `sp_regla_motivo`(NEW.id_estado_validacion = fn_id_estado_validacion('RECHAZADO'), NEW.motivo,
    'Una solicitud de alumno rechazada requiere motivo.',
    'El motivo solo se guarda cuando la solicitud de alumno es rechazada.');
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dsa_bu_reglas`;
DELIMITER $$
CREATE TRIGGER `trg_dsa_bu_reglas` BEFORE UPDATE ON `dual_solicitudes_alumno` FOR EACH ROW BEGIN
  DECLARE v_activas INT DEFAULT 0;

  CALL `sp_regla_motivo`(NEW.id_estado_validacion = fn_id_estado_validacion('RECHAZADO'), NEW.motivo,
    'Una solicitud de alumno rechazada requiere motivo.',
    'El motivo solo se guarda cuando la solicitud de alumno es rechazada.');

  -- Active reservations were checked against this ciclo (trg_dr_bi_reglas).
  IF NOT (NEW.id_especialidad <=> OLD.id_especialidad) THEN
    SELECT COUNT(*) INTO v_activas
      FROM `dual_reservas`
     WHERE `id_solicitud_alumno` = OLD.id_solicitud_alumno
       AND `id_estado_reserva` IN (1, 2);
    IF v_activas > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'No se puede cambiar la especialidad de una solicitud con reservas activas.';
    END IF;
  END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dse_bi_reglas`;
DELIMITER $$
CREATE TRIGGER `trg_dse_bi_reglas` BEFORE INSERT ON `dual_solicitudes_empresa` FOR EACH ROW BEGIN
  DECLARE v_activa TINYINT DEFAULT 0;

  CALL `sp_regla_solicitud_empresa`(NEW.id_empresa, NEW.id_representante_legal, NEW.id_coordinador_empresa,
                                    NEW.id_domicilio_legal, NEW.id_domicilio_trabajo,
                                    NEW.id_estado_validacion, NEW.motivo);

  SELECT `activa` INTO v_activa FROM `dual_convocatorias` WHERE `id_convocatoria` = NEW.id_convocatoria;
  IF v_activa <> 1 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Solo se pueden crear solicitudes en la convocatoria activa.';
  END IF;
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dse_bu_reglas`;
DELIMITER $$
CREATE TRIGGER `trg_dse_bu_reglas` BEFORE UPDATE ON `dual_solicitudes_empresa` FOR EACH ROW BEGIN
  CALL `sp_regla_solicitud_empresa`(NEW.id_empresa, NEW.id_representante_legal, NEW.id_coordinador_empresa,
                                    NEW.id_domicilio_legal, NEW.id_domicilio_trabajo,
                                    NEW.id_estado_validacion, NEW.motivo);
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dual_usuarios_bi_role_links`;
DELIMITER $$
CREATE TRIGGER `trg_dual_usuarios_bi_role_links` BEFORE INSERT ON `dual_usuarios` FOR EACH ROW BEGIN
  CALL `sp_regla_usuario`(NEW.id_rol, NEW.id_contacto, NEW.id_alumno, NEW.email);
END$$
DELIMITER ;
DROP TRIGGER IF EXISTS `trg_dual_usuarios_bu_role_links`;
DELIMITER $$
CREATE TRIGGER `trg_dual_usuarios_bu_role_links` BEFORE UPDATE ON `dual_usuarios` FOR EACH ROW BEGIN
  CALL `sp_regla_usuario`(NEW.id_rol, NEW.id_contacto, NEW.id_alumno, NEW.email);
END$$
DELIMITER ;
CREATE OR REPLACE ALGORITHM=MERGE SQL SECURITY INVOKER VIEW `vw_plazas_oferta` AS select `ee`.`id_solicitud_empresa_especialidad` AS `id_solicitud_empresa_especialidad`,`ee`.`cantidad_alumnos` AS `plazas_ofertadas`,`r`.`pendientes` AS `plazas_pendientes`,`r`.`confirmadas` AS `plazas_confirmadas`,(`r`.`pendientes` + `r`.`confirmadas`) AS `plazas_ocupadas`,greatest(((cast(`ee`.`cantidad_alumnos` as signed) - `r`.`pendientes`) - `r`.`confirmadas`),0) AS `plazas_disponibles` from (`dual_solicitud_empresa_especialidades` `ee` join lateral (select count((case when (`x`.`id_estado_reserva` = 1) then 1 end)) AS `pendientes`,count((case when (`x`.`id_estado_reserva` = 2) then 1 end)) AS `confirmadas` from `dual_reservas` `x` where ((`x`.`id_solicitud_empresa_especialidad` = `ee`.`id_solicitud_empresa_especialidad`) and (`x`.`id_estado_reserva` in (1,2)))) `r`);
SET SESSION sql_mode = @sql_mode_034;

SET @revoke_034 = CONCAT('REVOKE SELECT, INSERT, UPDATE, EXECUTE, TRIGGER ON `', DATABASE(), '`.* FROM `fpdual_rutinas`@`localhost`');
PREPARE revoke_034 FROM @revoke_034;
EXECUTE revoke_034;
DEALLOCATE PREPARE revoke_034;
