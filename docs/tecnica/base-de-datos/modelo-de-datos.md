# Modelo de datos

> Parte de la [base de datos](vision-general.md). Esquema de referencia: [`db/000_baseline.sql`](../../../db/000_baseline.sql) + [`db/migrations/012–027`](../../../db/migrations). Se describe el **estado tras la migración 027** (aplicada en desarrollo el 15/11/2026).
>
> Notación: **PK** clave primaria · **FK** clave foránea · **UQ** único · **NN** `NOT NULL` · 🔒 tabla protegida.

## 1. Convocatorias y catálogos

### `dual_convocatorias`
Curso académico del programa. Todo el proceso se agrupa por convocatoria.

| Columna | Tipo | Notas |
| --- | --- | --- |
| `id_convocatoria` | INT PK AI | |
| `nombre` | VARCHAR(20) NN **UQ** | p. ej. «2026/2027». Duplicado → 409 `DUPLICADO` |
| `fecha_inicio`, `fecha_fin` | DATE NN | `CHECK fecha_fin >= fecha_inicio` |
| `activa` | TINYINT(1) NN, por defecto 0 | **Derivado**: el backend lo recalcula según `CURDATE()` ([convocatorias](../logica-de-negocio/convocatorias.md)). Columna generada `activa_unica` con índice único `uq_dual_convocatorias_una_activa` (028): como mucho una activa |

Uso: casi todas las consultas filtran por `c.activa = 1` para decidir qué se puede crear o editar. No hay endpoint de borrado.

### Catálogos con ids fijos
| Tabla | Filas (id → nombre) | Uso |
| --- | --- | --- |
| `dual_roles` | 1 ADMINISTRADOR · 2 COORDINADOR · 3 EMPRESA · 4 ALUMNO | `dual_usuarios.id_rol` |
| `dual_estados_validacion` | 1 PENDIENTE · 2 VALIDADO · 3 RECHAZADO · 4 BAJA (016) | Solicitudes y documentos |
| `dual_estados_reserva` | 1 PENDIENTE · 2 CONFIRMADA · 3 CANCELADA | Reservas |
| `dual_tipos_documento` | 1 CV · 2 ANEXO_2 · 3 CONVENIO · 4 ANEXO_H · 5 OTRO · 6 ANEXO_DGA · 7 FORMULARIO · 8 ANEXO_XIV · 9 ANEXO_G · 10 ANEXO_II · 11 ANEXO_III · 12 CALENDARIO · 13 EXCEL | `ANEXO_2`, `ANEXO_H`, `FORMULARIO`, `OTRO` son **históricos** (siguen referenciados por datos antiguos; el catálogo de Node los marca `legacy` u omite `OTRO`). Desde la 025 el centro puede añadir tipos (ids siguientes; columnas abajo) |
| `dual_tipos_contrato` | 1 BECA · 2 CONTRATO_DE_FORMACION_EN_ALTERNANCIA · 3 CONVENIO · 4 OTRO (+ `nombre_mostrar`) | La familia de anexo se deduce del **nombre**: contiene «beca» → Anexo III; cualquier otro → Anexo II |
| `dual_transportes` | 1 A_PIE · 2 COCHE · 3 AUTOBUS · 4 TRANVIA · 5 TREN · 6 BICICLETA | Transportes por solicitud de empresa |

### `dual_tipos_documento` (columnas de la 025)
Además de `id_tipo_documento` y `nombre` (la clave del catálogo):

| Columna | Notas |
| --- | --- |
| `nombre_mostrar` VARCHAR(80) **UQ** | Nombre en la aplicación («Anexo IV») |
| `ambito` | `solicitud_alumno` · `solicitud_empresa` · `reserva` (NULL solo en `OTRO`). Los triggers de `dual_documentos` lo leen para aceptar el tipo solo en su padre |
| `generado` | Se genera desde la plantilla .docx activa. Obligatorio en los tipos añadidos (`chk_tipos_documento_generado`) |
| `firma_empresa`, `firma_centro`, `firma_alumno` | Quién firma. El alumno no firma en la solicitud de empresa ni la empresa en la del alumno |
| `requerido` | Bloquea validar al alumno o a la empresa, o confirmar la reserva |
| `familia_contrato` | Solo reservas: NULL = todas, `beca` o `contrato` |
| `activo` | Se ofrece en solicitudes nuevas. Los tipos nunca se borran |
| `es_sistema` | Los 13 tipos de arriba: sus reglas siguen en `documentCatalogue.js` y solo cambia su plantilla |
| `orden`, `creado_en` | Orden en las listas |

### `dual_especialidades`
Ciclos formativos. **No están en el baseline** (datos del centro).

| Columna | Notas |
| --- | --- |
| `id_especialidad` PK | |
| `codigo` VARCHAR(20), `turno` TINYINT (0 = DIURNO, 1 = VESPERTINO) | **UQ `(codigo, turno)`**: el mismo ciclo en dos turnos son dos especialidades |
| `nombre` | Texto visible |
| `activa` | `GET /especialidades` solo devuelve las activas; `addEspecialidad` exige activa. El alta de solicitudes **no** comprueba `activa` (solo que exista) |

## 2. Alumnos

### 🔒 `gf_alumnosfct`
Persona alumno (identidad estable entre convocatorias).

| Columna | Notas |
| --- | --- |
| `idalumno` PK | |
| `dni` VARCHAR(15) NN **UQ** (`uq_gf_alumnosfct_dni`, migración 015) | Guardado **normalizado** (trim + mayúsculas). Login del alumno. La 015 exige que no haya duplicados ni valores sin normalizar |
| `nombre`, `domicilio`, `cp`, `localidad`, `telalumno`, `email` | NN. `email` es el correo personal al que llegan notificaciones y el enlace de recuperación |
| `telfamilia`, `observaciones` | |
| `especialidad` VARCHAR(20) | Código de la última especialidad solicitada (campo heredado mantenido en paralelo) |
| `id_especialidad_dual` INT FK → `dual_especialidades` | **Última** especialidad solicitada. Desde la 017 **no** es la fuente de verdad: lo es `dual_solicitudes_alumno.id_especialidad` |
| `nacionalidad`, `fechaNacimiento` (DATE), `sexo`, `emailColegio`, `carnetDeConducir`, `tieneCoche`, `numeroSS`, `situacionLaboral`, `idiomasConocidos`, `tutorLegal`, `dniTutorLegal` | Datos personales del formulario. `numeroSS` y `dniTutorLegal` son datos sensibles en claro (); el backend no los devuelve en listados |
| `idempresa`, `iddomicilio`, `idrepresentante`, `idtutorempresa`, `mesFCT` | Heredados de FCT, sin uso en el portal |

### `dual_solicitudes_alumno`
Participación de un alumno en una convocatoria.

| Columna | Notas |
| --- | --- |
| `id_solicitud_alumno` PK | |
| `id_alumno` FK → `gf_alumnosfct`, `id_convocatoria` FK | **UQ `(id_alumno, id_convocatoria)`**: una solicitud por alumno y convocatoria |
| `id_especialidad` INT **NN** FK → `dual_especialidades` (migración 017) | Ciclo solicitado **en esta solicitud**. No puede cambiar mientras haya reservas activas (`trg_dsa_bu_reglas`) |
| `id_estado_validacion` FK, por defecto 1 | PENDIENTE / VALIDADO / RECHAZADO / BAJA |
| `fecha_solicitud` DATETIME | |
| `motivo` TEXT | **Solo** con estado RECHAZADO (triggers). El motivo de una baja vive en `dual_eventos` |

Índices: `ix_dsa_convocatoria_estado (id_convocatoria, id_estado_validacion)`, `ix_dsa_especialidad`.

## 3. Empresas

### 🔒 `ge_empresas`
| Columna | Notas |
| --- | --- |
| `idempresa` PK | |
| `cif` VARCHAR(12) NN **UQ** | Guardado normalizado; identificador de login de la empresa. Búsquedas por `cif = ?` (usa el índice) |
| `empresa` | Razón social |
| `web`, `observaciones`, `emailEmpresa`, `telefonoEmpresa`, `menosdecincotrabajadores` | |
| `convenio`, `fechaconvenio` | Heredados; el alta los deja en `''`/NULL. El convenio actual es un documento |

Se actualiza **en el sitio** (sin historial) al editar datos de empresa.

### 🔒 `ge_domicilios`
Direcciones de una empresa (`idempresa` NN FK). Una solicitud apunta a un domicilio legal y uno de trabajo, que **pueden ser la misma fila** (casilla «mismo lugar de trabajo»). Columnas: `domicilio`, `cp`, `provincia`, `localidad`, `municipio`, `telefono`, `email`, `especialidad` (texto heredado, se inserta vacío).

### 🔒 `ge_contactos`
Personas de una empresa: representante legal, coordinador principal y tutores. `iddomicilio` NN FK (vía la que se deduce la empresa), `dni`, `nombre`, `email`, `telefono`, `cargo`, `observaciones`, `especialidad`. **No tiene `idempresa`.** El DNI del representante/coordinador se guarda tal cual en el alta pública y normalizado en las ediciones posteriores.

### `dual_solicitudes_empresa`
Participación de una empresa en una convocatoria.

| Columna | Notas |
| --- | --- |
| `id_solicitud_empresa` PK | |
| `id_empresa` FK, `id_convocatoria` FK | **UQ `(id_empresa, id_convocatoria)`** |
| `id_estado_validacion` | Como en alumno |
| `id_representante_legal`, `id_coordinador_empresa` FK → `ge_contactos` | Triggers `trg_dse_*`: ambos contactos deben pertenecer a la empresa de la solicitud |
| `id_domicilio_legal`, `id_domicilio_trabajo` FK → `ge_domicilios` | Ídem |
| `descripcion_puesto` TEXT NN | En la reaplicación puede quedar `''` |
| `fecha_solicitud`, `motivo` | `motivo` solo si RECHAZADO |
| `transportes_conocidos` TINYINT(1) NN, por defecto 1 (014) | 0 en solicitudes antiguas cuyos transportes se perdieron: la interfaz muestra «No registrado». Vuelve a 1 al guardar transportes |

### `dual_solicitud_empresa_especialidades` (oferta)
Ciclo ofertado y número de plazas de una solicitud de empresa. En el código se llama **oferta** (`idOferta`, `id_solicitud_empresa_especialidad`).

| Columna | Notas |
| --- | --- |
| `id_solicitud_empresa_especialidad` PK | |
| `id_solicitud_empresa` FK, `id_especialidad` FK | **UQ `(id_solicitud_empresa, id_especialidad)`** |
| `cantidad_alumnos` SMALLINT UNSIGNED NN | `CHECK >= 0`. El alta exige ≥ 1; la edición permite 0. Trigger `trg_dsee_bu_cupo` (017): no puede bajar por debajo de las reservas activas |

### `dual_solicitud_empresa_transportes` (014)
PK `(id_solicitud_empresa, id_transporte)`. Se reescribe entera (`DELETE` + `INSERT IGNORE`) al guardar.

### `dual_empresa_tutores`
Vincula una empresa con un contacto que actúa como tutor. **Es por empresa, no por convocatoria.**

| Columna | Notas |
| --- | --- |
| `id_empresa_tutor` PK | Lo referencia `dual_reservas.id_empresa_tutor` |
| `id_empresa` FK, `id_contacto` FK | **UQ `(id_empresa, id_contacto)`** |
| `activo` | Desactivar no lo quita de las reservas que ya lo tienen |
| `creado_en`, `actualizado_en` (`ON UPDATE CURRENT_TIMESTAMP`) | |

El coordinador principal se inserta como tutor al dar de alta la empresa (y con `INSERT IGNORE` en cada reaplicación).

### `dual_empresa_cambios`
Solicitudes de cambio de datos enviadas por la empresa, revisadas por el centro.

| Columna | Notas |
| --- | --- |
| `id_cambio` PK; `id_solicitud_empresa`, `id_empresa`, `id_usuario_solicitante`, `id_usuario_resolutor` FK | |
| `payload` JSON NN | `{ proposed: {...campos cambiados, ciclos?, coordinador?}, snapshot: {...todos los campos al enviar} }`. `ciclos` = más plazas o ciclo nuevo; `coordinador` = `{ id_empresa_tutor, nombre }` («Hacer coordinador principal»). El *snapshot* permite detectar conflictos al aprobar |
| `estado` | `CHECK IN ('PENDIENTE','APROBADO','RECHAZADO','RETIRADO')`; `RETIRADO` (035) = se quedó sin nada que pedir (la empresa retiró su petición o el centro hizo el cambio) |
| `fecha_solicitud`, `fecha_resolucion`, `motivo` | `motivo` = motivo de rechazo |
| `id_solicitud_pendiente` (columna generada) | `= id_solicitud_empresa` si PENDIENTE, si no NULL; **UQ** → como mucho **una solicitud de cambio pendiente por solicitud de empresa** |

### `dual_alumno_cambios` (020)
Peticiones del alumno para corregir sus datos. Nada cambia hasta que **Administración** la aprueba. Mismo modelo que `dual_empresa_cambios`.

| Columna | Notas |
| --- | --- |
| `id_cambio` PK; `id_solicitud_alumno`, `id_usuario_solicitante`, `id_usuario_resolutor` FK | Todas `RESTRICT` |
| `payload` JSON NN | Solo los campos que el alumno quiere cambiar. **Nunca el DNI/NIE** (el backend lo rechaza) |
| `snapshot` JSON NN | Valor de esos campos al enviar la petición. Al aprobar, si el centro los cambió entretanto, se pide confirmación (409 `CONFLICTO`) |
| `estado` | `CHECK IN ('PENDIENTE','APROBADO','RECHAZADO')`; `chk_dac_motivo`: RECHAZADO exige motivo; `chk_dac_resolucion`: `fecha_resolucion` solo cuando ya no está PENDIENTE |
| `fecha_solicitud`, `fecha_actualizacion`, `fecha_resolucion`, `motivo` | Mientras está pendiente, el alumno la modifica sobre la misma fila |
| `id_solicitud_pendiente` (generada) | **UQ** → como mucho **una petición pendiente por solicitud de alumno** |

Las filas se conservan tras resolverse como historial; no se borran ni se anonimizan (D7).

## 4. Reservas

### `dual_reservas`
Asignación de una solicitud de alumno a una oferta.

| Columna | Notas |
| --- | --- |
| `id_reserva` PK | |
| `id_solicitud_alumno` FK, `id_solicitud_empresa_especialidad` FK | El par no puede cambiar (`trg_dr_bu_reglas`). Desde la 018 **cada intento es una fila**: volver a reservar el mismo par tras una cancelación inserta una fila nueva ([decisiones técnicas](../decisiones-tecnicas.md#una-fila-por-intento-de-reserva)) |
| `id_alumno_activo` (generada, 018) | `= id_solicitud_alumno` si PENDIENTE o CONFIRMADA; **UQ `uq_dr_par_activo (id_alumno_activo, id_solicitud_empresa_especialidad)`** → como mucho un intento activo por par |
| `id_reserva_origen` FK NULL **UQ** (018) | Reserva cancelada a la que sustituye una reasignación. Una reserva solo se reasigna una vez. Las reasignaciones anteriores a la 018 solo constan en `dual_eventos` |
| `id_estado_reserva` FK, por defecto 1 | **CANCELADA es definitiva**: el trigger rechaza cualquier cambio posterior |
| `id_tipo_contrato` FK NULL | Se fija en PENDIENTE; obligatorio en CONFIRMADA; **se conserva al cancelar** (018). Las canceladas antes de la 018 lo perdieron |
| `tipo_contrato_otro` VARCHAR(120) NULL (030) | Qué contrato es cuando el tipo es «Otro» (obligatorio para elegir Otro; lo comprueba el backend). Se muestra como «Otro: …» y se imprime en el Anexo II. Con otro tipo queda NULL |
| `id_empresa_tutor` FK NULL | Se conserva al cancelar; un intento nuevo empieza sin tutor |
| `motivo` TEXT | **Solo** en CANCELADA (obligatorio) |
| `id_solicitud_alumno_confirmada` (generada) | `= id_solicitud_alumno` si `id_estado_reserva = 2`; **UQ** → **una sola reserva confirmada por solicitud de alumno**, garantizado por el motor |
| `creado_en` (`DEFAULT CURRENT_TIMESTAMP`), `actualizado_en` (`ON UPDATE`) (034) | NULL en las reservas anteriores a la 034 cuyo alta no se pudo deducir de `dual_eventos` |

Índices: `ix_dual_reservas_oferta_estado`, `ix_dual_reservas_estado`, `ix_dual_reservas_tipo_contrato`, `ix_dr_empresa_tutor`, `ix_dr_solicitud_alumno` (018).

## 5. Documentos

### `dual_documentos`
Documento **actual** (o histórico, si `es_actual = 0`) de un padre y tipo.

| Columna | Notas |
| --- | --- |
| `id_documento` PK | |
| `id_solicitud_alumno`, `id_solicitud_empresa`, `id_reserva` FK NULL | `CHECK chk_dd_un_padre`: **exactamente uno** no nulo. Los triggers comprueban que el tipo corresponde al padre |
| `id_tipo_documento` FK NN | |
| `archivo` LONGBLOB NULL | PDF. Los listados solo calculan `archivo IS NULL` |
| `id_estado_validacion` NN, por defecto 1 | Estado de **revisión** (independiente de las firmas) |
| `motivo` | Solo si RECHAZADO |
| `estado_workflow` VARCHAR(30) | Informativo heredado; no gobierna reglas. `chk_dd_estado_workflow` (028): `NULL`, `SUBIDO` o `SUBIDO_FIRMADO` |
| `es_actual` TINYINT NN, por defecto 1 | 0 = versión retirada (cambio de familia de contrato o, antes de la 018, reserva reactivada) que se conserva como historial |
| `id_usuario_origen` FK, `origen_documento` (`CHECK IN ('SUBIDA','GENERADO','LEGACY','HEREDADO')`), `id_plantilla` FK, `registrado_en` | Procedencia. `LEGACY` = anterior al registro de procedencia. `HEREDADO` (026) = copia del convenio vigente de la empresa en una solicitud nueva |
| `id_documento_origen` FK NULL (026) | Documento del que es copia un `HEREDADO` (`chk_documentos_heredado`: HEREDADO ⇔ con origen) |
| `firmas_exentas_legacy` TINYINT NN, por defecto 0 (013) | 1 solo en documentos que la 013 encontró ya VALIDADO sin filas de firma. Cualquier fichero nuevo lo vuelve a 0 |
| `firma_posiciones` JSON NULL (027) | Página y rectángulo de cada marca de firma del fichero actual, y `_hoja` si se añadió una «Hoja de firmas». NULL = sin marcas |
| `padre_actual` VARCHAR(16) (generada, 017) | `'A'|'E'|'R' + id` si `es_actual = 1`, si no NULL; **UQ `uq_dd_actual (padre_actual, id_tipo_documento)`** → como mucho un documento actual por padre y tipo |

Al subir o generar un fichero nuevo se sustituye el anterior en la misma fila; el anterior no se guarda. La tabla `dual_documento_versiones`, donde se copiaba sin que nadie la leyera, se quitó en la 028.

### `dual_documento_firmas`
Una fila por documento y rol firmante.

| Columna | Notas |
| --- | --- |
| `id_documento` FK, `rol` (`CHECK IN ('EMPRESA','GESTOR','ALUMNO')`) | **UQ `(id_documento, rol)`** |
| `estado` (`SIN_FIRMAR` / `FIRMADO`), `firmado_en` | |
| `firmado_por` FK → `dual_usuarios` (013) | Quién la registró |
| `metodo` (013) | `FIRMA_IMAGEN` (027: se estampó su firma guardada en el PDF), `SUBIDA_FIRMADA` (subió el fichero declarando que lleva su firma) o `CONFIRMACION_APP` (pulsó «Firmar» antes de la 027, o el PDF no admite imagen). **Ninguno es verificación criptográfica** |
| `id_firma_imagen`, `id_firma_tutor` FK → `dual_firmas` (027) | Imagen estampada y, si firmó un menor, la de su tutor legal |

Cada fichero nuevo **reinicia** las firmas de ese documento (se pierde quién firmó la versión anterior).

### `dual_documento_plantillas`
Plantillas DOCX versionadas por tipo de documento generable (CONVENIO, ANEXO_II, ANEXO_III y los tipos añadidos por el centro).

| Columna | Notas |
| --- | --- |
| `id_tipo_documento` FK, `version` | **UQ `(id_tipo_documento, version)`** |
| `archivo` LONGBLOB NN, `nombre_archivo`, `mime_type`, `id_usuario_subida` FK, `creado_en` | |
| `es_activa` + `activa_tipo` (generada) | **UQ `uq_plantilla_activa (activa_tipo)`** → una plantilla activa por tipo |

### `dual_convenio_renovaciones` (026)
Cada vez que el convenio de una empresa tiene que cambiar.

| Columna | Notas |
| --- | --- |
| `id_renovacion` PK, `id_solicitud_empresa` FK | |
| `motivo` | `CICLOS` (la empresa pide otros ciclos) o `MANUAL` («Sustituir convenio» del personal) |
| `detalle` VARCHAR(500) NN | El motivo en palabras |
| `ciclos_antes`, `ciclos_ahora` | Códigos de ciclo |
| `id_documento_anterior`, `id_documento_nuevo` FK | Convenio retirado y el que lo sustituye |
| `id_usuario` FK, `creado_en`, `resuelta_en` | Se resuelve al validar el convenio nuevo |
| `abierta_solicitud` (generada) | **UQ `uq_dcr_una_abierta`** → como mucho una abierta por solicitud |

### `dual_firmas` (027)
Firmas guardadas. Ver [documentos y firmas § 4](../logica-de-negocio/documentos-y-firmas.md#4-firmar-migración-027).

| Columna | Notas |
| --- | --- |
| `id_firma` PK | |
| `titular` | `USUARIO` (alumno o empresa), `TUTOR` (tutor legal de un alumno menor, en la cuenta del alumno) o `CENTRO` (firma y sello, una para todo el personal) |
| `id_usuario` FK NULL | NULL solo para `CENTRO` (`chk_firmas_propietario`) |
| `imagen` MEDIUMBLOB, `ancho`, `alto` | PNG. Vacía cuando se elimina |
| `origen` | `PANTALLA`, `MOVIL` o `FICHERO` |
| `activa`, `retirada_en`, `creado_en`, `creado_por` FK | Cambiar la firma crea una fila nueva y retira la anterior |
| `activa_clave` (generada) | **UQ `uq_firmas_activa`** → una activa por titular y usuario |

### `dual_firma_sesiones` (027)
Relevo para dibujar la firma en el móvil: `token_hash` **UQ** y `lectura_hash` (SHA-256 de los dos secretos), `estado` (`ABIERTA`, `RECIBIDA`, `CERRADA`), `imagen`, `creado_en`, `expira_en` (10 minutos). No pertenece a ninguna cuenta.

### `calendario` (obsoleta)
Calendario por alumno-empresa con un BLOB, anterior al tipo de documento `CALENDARIO`. Sin uso.

## 6. Cuentas y auditoría

### `dual_usuarios`
| Columna | Notas |
| --- | --- |
| `id_usuario` PK | |
| `nombre_mostrar` NN | Para EMPRESA = nombre del coordinador (se sincroniza al cambiarlo, también con «Hacer coordinador principal», que mueve `id_contacto` al nuevo) |
| `email` **UQ** NULL | Obligatorio para ADMINISTRADOR/COORDINADOR (trigger); NULL para EMPRESA y ALUMNO |
| `password_hash` | bcrypt (coste 10) |
| `id_rol` FK | |
| `id_contacto` FK **UQ** NULL / `id_alumno` FK **UQ** NULL | Triggers `trg_dual_usuarios_bi/bu_role_links`: EMPRESA ↔ contacto obligatorio y sin alumno; ALUMNO ↔ alumno obligatorio y sin contacto |
| `activo` | 0 → no puede iniciar sesión y las sesiones abiertas se rechazan en la siguiente petición |
| `must_change_password` | 1 → todas las rutas salvo `/auth/me` y `/auth/changePassword` devuelven 403 |
| `creado_en`, `ultimo_acceso_en` (034) | Alta de la cuenta (NULL si no se pudo deducir) y último inicio de sesión correcto, que escribe `authService.login` |

### `dual_eventos` (013)
Registro de auditoría **solo de inserción**: los triggers `trg_de_bu_inmutable` y `trg_de_bd_inmutable` rechazan `UPDATE` y `DELETE`.

| Columna | Notas |
| --- | --- |
| `id_evento` BIGINT PK | |
| `entidad` | `SOLICITUD_ALUMNO`, `SOLICITUD_EMPRESA`, `RESERVA`, `DOCUMENTO`, `OFERTA`, `TUTOR`, `USUARIO`, `CORREO`, `TIPO_DOCUMENTO`, `FIRMA`. `OFERTA` y `TUTOR` los aporta la 018, `USUARIO` la 019, `CORREO` la 022, `TIPO_DOCUMENTO` la 025 y `FIRMA` la 027 |
| `id_entidad`, `accion` (VARCHAR 40) | Acciones usadas: `VALIDAR`, `RECHAZAR`, `REABRIR`, `BAJA`, `REACTIVAR`, `RESERVAR`, `CANCELAR`, `REASIGNAR`, `CONFIRMAR`, `TIPO_CONTRATO`, `TUTOR`, `SUBIR`, `GENERAR`, `FIRMAR`, `EXENCION_FIRMA_LEGACY`. En `SOLICITUD_ALUMNO`, además: `DATOS_CORREGIDOS`, `CAMBIO_SOLICITADO`, `CAMBIO_APROBADO`, `CAMBIO_RECHAZADO`. En `OFERTA`: `ALTA`, `CUPO`. En `TUTOR`: `ALTA`, `EDITAR`, `DESACTIVAR`, `ACTIVAR`. En `USUARIO`: `ALTA`, `BAJA`, `REACTIVAR`, `CAMBIAR_ROL`, `CAMBIAR_DATOS`, `RESETEAR_PASSWORD`. En `CORREO` (`id_entidad` = `id_historial`, `detalle` `{ clave, version, desde_version? }`, estados `ACTIVA`/`INACTIVA`): `EDITAR`, `RESTAURAR`. En `TIPO_DOCUMENTO`: `CREAR`, `EDITAR`, `ACTIVAR`, `DESACTIVAR`. En `FIRMA` (nunca con la imagen): `CREAR`, `CAMBIAR`, `ELIMINAR`. En `DOCUMENTO`, además: `HEREDAR` (026) |
| `estado_anterior`, `estado_nuevo` VARCHAR(40) (018) | En `TIPO_CONTRATO` se guardan **ids** y los nombres en `detalle` |
| `id_usuario` FK NULL, `rol_usuario` | NULL en acciones públicas (p. ej. generación del convenio en el alta) |
| `motivo`, `detalle` JSON | Ids y metadatos; nunca nombres, DNI, emails ni ficheros |
| `creado_en` DATETIME(3) | |

Desde la 018 se auditan también los cupos y las ofertas nuevas (`OFERTA`), los tutores y su asignación (`TUTOR`, `RESERVA/TUTOR`) y las cancelaciones por reducción de cupo. Las correcciones de datos de alumno se auditan con los nombres de los campos, nunca sus valores.

Lo que **no** se audita: cambios de datos de empresa, convocatorias, plantillas de documentos y la contraseña de alumnos y empresas. Las cuentas de personal sí: alta, edición, baja, reactivación y reseteo de contraseña, con entidad `USUARIO` (ids, rol y `activo`; nunca el email ni la contraseña). Y las ediciones de correos automáticos, con entidad `CORREO`.

### `dual_correo_plantillas` (022)
Texto de cada correo automático, editable por Administración. Una fila por correo (`clave`, p. ej. `reserva_confirmada_alumno`) más `pie`, que se añade al final de todos. El backend no contiene ningún texto de correo: sin su fila, ese correo no se envía.

| Columna | Notas |
| --- | --- |
| `clave` VARCHAR(60) PK | Fija; la usa el código (`correoPlantillas.CONTRATO`) |
| `grupo`, `nombre`, `destinatario`, `cuando`, `orden` | Solo para la pantalla «Correos». `grupo` con `CHECK` |
| `asunto` VARCHAR(200), `cuerpo` TEXT | Plantilla con `{{variable}}`, bloques `{{#v}}…{{/v}}` / `{{^v}}…{{/v}}`, `**negrita**` y `[texto](url)` ([sintaxis](../api-e-integraciones/correo-electronico.md#2-plantillas)) |
| `activa`, `desactivable` | `chk_dcp_siempre_activa`: `activa = 1 OR desactivable = 1`. No desactivables: `restablecer_contrasena`, `pie` |
| `lleva_adjuntos` (023) | Interruptor «Lleva adjuntos». 0 = se envía sin adjuntos aunque tenga alguno en `dual_correo_adjuntos` |
| `version`, `id_usuario_actualiza` FK `RESTRICT`, `actualizado_en` | `version` = la última del historial; sirve de control de concurrencia (409) |

### `dual_correo_variables` (022)
Variables que admite cada correo, con lo que muestra el editor en sus botones. PK (`clave_plantilla`, `variable`); FK a `dual_correo_plantillas` `ON DELETE CASCADE`.

| Columna | Notas |
| --- | --- |
| `tipo` | `TEXTO` (escapado), `ENLACE` (solo http/https), `LISTA` (una línea por elemento; sola en su párrafo se ve como lista) |
| `etiqueta`, `descripcion`, `ejemplo` | Texto del botón, ayuda y valor de la vista previa y del correo de prueba |
| `fragmento` | Lo que inserta el botón; NULL = `{{variable}}`. Las opcionales traen su bloque (`{{#motivo}}Motivo: {{motivo}}{{/motivo}}`) |
| `opcional`, `obligatoria` | Puede venir vacía / la plantilla debe usarla (se valida al guardar) |

### `dual_correo_plantillas_historial` (022)
Cada versión guardada: `id_historial` PK, `clave_plantilla` FK `RESTRICT`, `version` (UQ con la clave), `asunto`, `cuerpo`, `activa`, `lleva_adjuntos` y `adjuntos` (023: el interruptor y los nombres de los adjuntos en esa versión, solo para mostrar), `id_usuario` FK, `creado_en`. La versión 1 de cada correo es el texto que enviaba el código antes de la 022 («texto original»); para `solicitud_empresa_recibida` y `convenio_disponible` es el texto fusionado de la 023. Restaurar copia el texto de una versión como versión nueva; la aplicación nunca borra ni modifica una fila.

### `dual_correo_adjuntos` (023)
Adjuntos de cada correo, configurados por Administración. FK `clave_plantilla` a `dual_correo_plantillas` `ON DELETE CASCADE`.

| Columna | Notas |
| --- | --- |
| `id_adjunto` INT PK | |
| `tipo` | `DOCUMENTO` (documento que genera la aplicación para cada solicitud) o `ARCHIVO` (PDF fijo subido). `chk_dca_forma` exige las columnas de cada tipo |
| `id_tipo_documento` FK `RESTRICT` | Solo `DOCUMENTO` (`CONVENIO`, `ANEXO_II`, `ANEXO_III`). Se adjunta el documento actual de la solicitud del correo, generado con la plantilla activa de ese tipo. UQ (`clave_plantilla`, `id_tipo_documento`): cada documento una vez por correo. Qué documentos admite cada correo lo fija el código (`correoPlantillas.DOCUMENTOS`) |
| `nombre_archivo`, `mime_type`, `tamano`, `archivo` MEDIUMBLOB | Solo `ARCHIVO`: el PDF tal como se envía (≤ 5 MB, máx. 5 por correo, comprobado por el backend) |
| `orden`, `id_usuario_subida` FK `RESTRICT`, `creado_en` | Orden de los adjuntos en el correo y quién lo añadió |

### `dual_correo_envios` (031)
Registro de cada correo automático: qué se envió, a quién, cuándo y qué pasó. Lo escribe `notificaciones.js` (vía `correoEnvios.js`) y lo lee Configuración › Envíos.

| Columna | Notas |
| --- | --- |
| `id_envio` INT PK | |
| `clave_plantilla` | Qué correo (sin FK: el registro sobrevive a cambios del catálogo) |
| `destinatario`, `asunto` | Dirección y asunto con que se compuso |
| `estado` VARCHAR + `chk_dce_estado` (034) | `PENDIENTE` (enviándose o esperando reintento), `ENVIADO` (el servidor lo aceptó, o se simuló con `MAIL_MODE=log`), `FALLIDO` (error permanente o sin más intentos), `OMITIDO` (sin dirección o correo no configurado) |
| `modo` | `smtp`, `mailpit` o `log` |
| `intentos`, `siguiente_intento` | Hasta 4 intentos: el primero y reintentos a 1 min, 10 min y 1 h. Un rechazo 5xx de la dirección no se reintenta; un fallo de acceso al servidor sí |
| `error`, `message_id` | Frase para el administrador + respuesta del servidor; id que devolvió el servidor |
| `valores`, `documentos` JSON | Con qué se compone (valores de la plantilla; solicitud de la que se adjuntan documentos). Un reintento o reenvío lo recompone con el texto y los documentos actuales. NULL en `restablecer_contrasena` (su enlace es secreto) |
| `reenviable` | 0 para `restablecer_contrasena`: ni se reintenta ni se reenvía |
| `id_envio_origen` FK (a sí misma, `SET NULL`), `id_usuario` FK `SET NULL` (034) | Reenvío manual: el envío fallido del que sale y quién lo reenvió |
| `contenido` JSON (033) | `{ asunto, html, adjuntos }` tal como salió, para verlo en Envíos; NULL si `reenviable = 0` y en los envíos anteriores a la 033 |
| `creado_en`, `enviado_en`, `actualizado_en` | |

Índices por `(estado, siguiente_intento)` (el trabajo de reintentos), `creado_en`, `(clave_plantilla, creado_en)` e `id_envio_origen`. El backend borra las filas de más de 12 meses una vez al día (la cuenta de la aplicación tiene `DELETE` en esta tabla: `scripts/cuentaApp.js`).

### `schema_migrations`
Historial del ejecutor de migraciones: `version` CHAR(3) PK, `name`, `checksum` (SHA-256 del fichero con saltos de línea normalizados), `applied_at`, `applied_by`, `mode` (`RUN` o `MARK`).

## 7. Datos derivados (no almacenados)

| Concepto | Cálculo | Dónde |
| --- | --- | --- |
| Plazas ocupadas | Reservas PENDIENTE + CONFIRMADA de la oferta | Vista `vw_plazas_oferta` (028) |
| Plazas disponibles | `GREATEST(cantidad_alumnos − ocupadas, 0)` | Vista `vw_plazas_oferta` |
| Familia de anexo de una reserva | `anexoClaveForContrato(tc.nombre)` / `anexoClaveSql` / `sp_confirmar_reserva` | [`documentCatalogue.js`](../../../backend/src/services/documentCatalogue.js) |
| Estado operativo de un documento | `deriveDocumentState`: sin fichero → `PENDIENTE_SUBIDA`/`PENDIENTE_GENERACION`; VALIDADO; RECHAZADO; firmas pendientes → `PENDIENTE_FIRMA`; revisable → `PENDIENTE_VALIDACION`; si no → `COMPLETO` | Ídem |
| Motivo y fecha de baja | Último evento `BAJA` de la solicitud | Subconsultas en `getAll` de solicitudes |
| Estado previo a la baja | `estado_anterior` del último evento `BAJA` | `bajaService.reactivar` |
