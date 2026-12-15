# Manual de usuario de FP Dual

_Gestor FP Dual · Centro Salesiano Ntra. Sra. del Pilar (Salesianos Zaragoza)_
_Versión del manual: 28/10/2026. Describe la aplicación tal y como funciona en esta fecha._

> Las capturas de este manual se han hecho con **datos de prueba** (empresas, alumnos y correos inventados), en dos momentos distintos, así que los nombres cambian de una captura a otra. Algunos estados que aparecen en ellas solo sirven de ejemplo.

---

<a id="indice"></a>

## Índice

1. [Introducción](#introduccion)
2. [Acceso a la aplicación](#acceso)
   - [Iniciar sesión](#iniciar-sesion) · [Cerrar sesión](#cerrar-sesion) · [Cambiar la contraseña](#cambiar-contrasena) · [Contraseña temporal](#contrasena-temporal) · [Sesión caducada](#sesion-caducada) · [Si no puedes entrar](#no-puedes-entrar) · [Recuperar la contraseña](#recuperar)
3. [Navegación general](#navegacion)
   - [Menú principal](#menu) · [Listas, búsqueda y filtros](#filtros) · [Estados e indicadores](#estados) · [Firmar documentos](#firmar-documentos) · [Botones y ventanas habituales](#botones) · [La página de Ayuda](#ayuda) · [Recorrido guiado](#recorrido)
4. [Solicitudes públicas (alumnos y empresas nuevos)](#solicitudes-publicas)
   - [Comprobar si el plazo está abierto](#plazo) · [Solicitud de alumno](#solicitud-alumno) · [Solicitud de empresa](#solicitud-empresa) · [Después de enviar](#despues-enviar)
5. [Manual del administrador](#administrador)
   - [Panel](#panel) · [Convocatorias](#convocatorias) · [Personal](#personal-centro) · [Alumnos](#staff-alumnos) · [Empresas](#staff-empresas) · [Reservas](#staff-reservas) · [Documentos](#staff-documentos) · [Plantillas](#plantillas) · [Cuentas y contraseñas](#cuentas) · [Dar de baja](#baja) · [Correos automáticos](#correos) · [Documentos que pide el centro](#tipos-documento) · [Firma del centro](#firma-centro)
6. [Manual del coordinador](#coordinador)
7. [Manual de empresa](#empresa)
   - [Portal de la empresa](#portal-empresa) · [Datos y cambios](#empresa-datos) · [Ciclos y plazas](#empresa-plazas) · [Tutores](#empresa-tutores) · [Alumnos disponibles y reservas](#empresa-reservar) · [Documentos y firmas](#empresa-documentos) · [Nueva convocatoria](#empresa-reaplicar)
8. [Manual del alumno](#alumno)
   - [Portal del alumno](#portal-alumno) · [Mis documentos](#alumno-documentos) · [Mis reservas y firma del anexo](#alumno-reservas) · [Corregir datos personales](#alumno-datos)
9. [Situaciones especiales y preguntas frecuentes](#situaciones-especiales)
   - [Pantallas de aviso: 404, sin acceso, error, sin conexión](#faq-errores)

---

<a id="introduccion"></a>

## 1. Introducción

FP Dual es la aplicación del centro para gestionar la Formación Profesional Dual: quién se apunta, qué empresas ofrecen plazas, qué alumno va a cada empresa y toda la documentación que hay que firmar y revisar por el camino.

**Quién la usa**

| Perfil | Qué hace |
| --- | --- |
| **Administración** (ADMINISTRADOR) | Gestiona todo el proceso, las convocatorias, el personal del centro, las plantillas de documentos y las contraseñas. |
| **Coordinación** (COORDINADOR) | Revisa solicitudes y documentos, gestiona reservas y empresas. Tiene casi los mismos permisos que Administración ([diferencias](#coordinador)). |
| **Empresa** | Presenta su solicitud, firma el convenio, reserva alumnos y firma los anexos. |
| **Alumno** | Presenta su candidatura, sube su documentación y firma el anexo de su plaza. |
| **Visitantes** | Sin cuenta: pueden ver si el plazo está abierto y presentar una solicitud. |

**El proceso, en resumen**

1. El centro abre una **convocatoria** (un curso, por ejemplo 2026/2027).
2. Alumnos y empresas presentan su **solicitud** desde la página de inicio.
3. El centro **valida** a los alumnos (revisando su CV y su Anexo DGA) y a las empresas (cuando su convenio firmado está validado).
4. Las empresas **reservan** a los alumnos que les interesan.
5. Al reservar, la empresa elige el **tipo de contrato** (beca o contrato; el centro puede corregirlo mientras la reserva esté pendiente), se prepara el **Anexo II o III**, lo firman empresa, alumno y centro, y el centro lo **valida**.
6. El centro **confirma** la reserva: la plaza pasa a ser definitiva.

**Cómo está organizado este manual**

Los capítulos 2 y 3 sirven para todo el mundo. Después hay un capítulo por perfil: busca el tuyo en el [índice](#indice) (en la [página de Ayuda](#ayuda), en la lista de capítulos). El capítulo 9 explica las situaciones que más dudas generan; merece la pena leerlo aunque no tengas ningún problema.

---

<a id="acceso"></a>

## 2. Acceso a la aplicación

<a id="iniciar-sesion"></a>

### Iniciar sesión

1. En el menú de la izquierda pulsa **«Acceder»** (o el botón **«Acceder»** de la página de inicio).
2. En **«Usuario»** escribe tu identificador. Depende de tu perfil:

   | Perfil | Usuario |
   | --- | --- |
   | Administración y Coordinación | Tu correo electrónico |
   | Empresa | El CIF de la empresa |
   | Alumno | Tu DNI/NIE |

3. Escribe tu **«Contraseña»** y pulsa **«Entrar»**. El icono del ojo muestra lo que has escrito. Si tienes activado Bloq Mayús, lo verás avisado debajo de la contraseña.

Entrarás directamente en tu página principal: el **Panel** si eres personal del centro, **«Mi empresa»** si eres una empresa y **«Mi proceso Dual»** si eres alumno.

![Pantalla de inicio de sesión con los campos Usuario y Contraseña y el botón Entrar](manual/imagenes/inicio-sesion.png)
_Pantalla de inicio de sesión. El campo «Usuario» recuerda qué escribir (DNI/NIE, CIF o correo); junto a «Contraseña» está el enlace «¿Has olvidado tu contraseña?». Debajo del recuadro se indican los días que quedan del plazo de solicitudes._

<a id="cerrar-sesion"></a>

### Cerrar sesión

Pulsa **«Salir»** (arriba a la derecha) o **«Cerrar sesión»** (al final del menú lateral). Si usas un ordenador compartido, cierra siempre la sesión al terminar.

<a id="cambiar-contrasena"></a>

### Cambiar la contraseña

Puedes cambiarla siempre que quieras, sea cual sea tu perfil.

1. Al final del menú lateral, pulsa **«Cambiar contraseña»** (icono de llave).
2. Escribe tu **«Contraseña actual»**.
3. Escribe la **«Nueva contraseña»** (mínimo 8 caracteres) y repítela en **«Confirmar nueva contraseña»**. El icono del ojo muestra lo que has escrito.
4. Pulsa **«Cambiar contraseña»**.

Tu sesión sigue abierta en este dispositivo. Si tenías la aplicación abierta en otro ordenador o en el móvil, allí se cierra y tendrás que entrar con la contraseña nueva.

A la derecha verás una lista que se marca sola: al menos 8 caracteres, distinta de la actual y que las dos contraseñas coincidan. La barra de **«Seguridad»** es solo orientativa.

![Página Cambiar contraseña con el formulario a la izquierda y el panel de requisitos y consejos a la derecha](manual/imagenes/cambiar-contrasena.png)
_Cambio de contraseña. El panel de la derecha indica qué requisitos se cumplen._

<a id="contrasena-temporal"></a>

### Contraseña temporal (cambio obligatorio)

Si Administración te ha **restablecido la contraseña**, te dará una contraseña temporal. Al entrar con ella aparece la pantalla **«Cambiar contraseña — Debes establecer una nueva contraseña antes de continuar»**:

1. Escribe la **«Nueva contraseña»** (mínimo 8 caracteres) y repítela en **«Confirmar contraseña»**.
2. Pulsa **«Establecer contraseña»**.

Hasta que no la cambies no puedes usar el resto de la aplicación. Las empresas que se registran ellas mismas eligen su contraseña en el formulario y **no** tienen que cambiarla al entrar por primera vez.

<a id="sesion-caducada"></a>

### Sesión caducada

Por seguridad, la sesión dura unas **8 horas**. Cuando caduca, la aplicación te lleva a la pantalla de acceso con el aviso **«Tu sesión ha caducado. Inicia sesión de nuevo.»** Vuelve a entrar: la aplicación te devuelve a la página en la que estabas. Lo que ya estaba guardado no se pierde, pero sí lo que estuvieras escribiendo sin enviar.

También puedes ver estos avisos:

- **«Tus permisos han cambiado. Inicia sesión de nuevo.»**: el centro ha cambiado algo de tu cuenta, o se ha cambiado tu contraseña (por ti en otro dispositivo, con el enlace de recuperación o por Administración). Vuelve a entrar.
- **«Tu cuenta está desactivada. Contacta con el centro.»**: no podrás entrar hasta que el centro la reactive.

<a id="no-puedes-entrar"></a>

### Si no puedes entrar

| Mensaje | Qué significa y qué hacer |
| --- | --- |
| «Credenciales incorrectas.» | El usuario o la contraseña no son correctos. Comprueba que usas el identificador de tu perfil (correo, CIF o DNI/NIE) y que no tienes activadas las mayúsculas. |
| «Demasiados intentos fallidos. Vuelve a intentarlo en N minuto(s).» | Tras 5 intentos fallidos seguidos, el acceso se bloquea unos minutos (como máximo 15). Espera y vuelve a probar. |
| «La cuenta está desactivada. Contacte con el administrador.» | Habla con el centro. |

<a id="recuperar"></a>

**¿Has olvidado la contraseña?** Puedes elegir una nueva tú mismo:

1. En la pantalla de acceso pulsa **«¿Has olvidado tu contraseña?»**.
2. Escribe tu **«Usuario»** (correo, CIF o DNI/NIE) y pulsa **«Enviar enlace»**.
3. Abre el correo «Restablece tu contraseña del portal FP Dual» y pulsa **«Elegir una contraseña nueva»**.
4. Escribe la **«Nueva contraseña»** dos veces y pulsa **«Guardar contraseña»**. Ya puedes entrar con ella.

El correo llega a:

| Perfil | Dirección |
| --- | --- |
| Personal del centro | Tu correo de usuario |
| Alumno | El email personal de tu solicitud |
| Empresa | El email del coordinador principal |

El enlace **caduca en 30 minutos** y **solo sirve una vez**. Por seguridad, la pantalla responde siempre lo mismo: «Si la cuenta existe, está activa y tiene un correo asociado, te enviaremos un enlace…». No dice si el usuario existe. El correo solo se envía a cuentas activas con un correo asociado. Si no te llega (revisa también la carpeta de spam), comprueba que has escrito bien tu usuario y, si sigue sin llegar, pide al centro que Administración te restablezca la contraseña.

![Pantalla Recuperar contraseña con el campo Usuario y el botón Enviar enlace](manual/imagenes/recuperar-contrasena.png)
_Pantalla «Recuperar contraseña»._

---

<a id="navegacion"></a>

## 3. Navegación general

<a id="menu"></a>

### Menú principal

El menú está a la izquierda. Cada perfil ve solo sus secciones:

| Perfil | Secciones del menú |
| --- | --- |
| Administración | Panel · Alumnos · Empresas · Reservas · Documentos · Convocatorias · Personal · Correos · Ayuda |
| Coordinación | Panel · Alumnos · Empresas · Reservas · Documentos · Convocatorias · Ayuda |
| Empresa | Mi empresa · Alumnos disponibles · Ayuda |
| Alumno | Mi proceso Dual · Ayuda |
| Visitante | Inicio · Solicitud de alumno · Solicitud de empresa · Acceder · Ayuda |

Al final del menú están **«Cambiar contraseña»** y **«Cerrar sesión»**. Arriba a la derecha aparecen tu nombre, tu perfil y el botón **«Salir»**.

- **En el ordenador**, el botón con las flechas («Contraer menú lateral» / «Expandir menú lateral») deja el menú solo con iconos. La aplicación recuerda tu elección.
- **En el móvil**, el menú se abre con el botón de tres rayas («Abrir menú») y se cierra con la X o con la tecla Escape.
- **Ventanas muy estrechas**: por debajo de 320 píxeles de ancho la página deja de estrecharse y se puede desplazar de lado. En los formularios por pasos, si los nombres de los pasos no caben, se ven solo los números y debajo «Paso 2 de 7: …».

![Panel del personal del centro con el menú lateral contraído y las tarjetas de tareas pendientes](manual/imagenes/panel.png)
_Vista general para el personal del centro: menú lateral, cabecera con el usuario y el Panel._

<a id="filtros"></a>

### Listas, búsqueda y filtros

Las listas de **Alumnos**, **Empresas**, **Reservas** y **Documentos** funcionan igual:

- **«Buscar»**: escribe un nombre, DNI/NIE, CIF, empresa… No importa si usas mayúsculas o tildes.
- **Desplegables de filtro** (convocatoria, estado, especialidad…). Por defecto se muestra la **convocatoria activa**; elige **«Todas»** o una convocatoria anterior para ver el histórico.
- Debajo de los filtros se indica cuántos resultados hay. **«Quitar filtros»** (o «Limpiar filtros») vuelve a la vista inicial.
- Al final de la lista eliges la página y cuántas **«Filas por página»** quieres ver.
- Los filtros quedan en la dirección de la página: puedes guardar la página en favoritos o usar el botón «Atrás» del navegador sin perderlos.

Las tarjetas de alumnos y empresas se despliegan con el botón de la flecha de la derecha.

<a id="estados"></a>

### Estados e indicadores

Los estados se muestran con etiquetas de color: **verde** = correcto o terminado, **amarillo** = pendiente (te toca a ti), **azul** = se espera a otra persona, **rojo** = rechazado o problema, **gris** = cancelado o sin datos.

**Solicitudes** (de alumno o de empresa)

| Estado | Significado |
| --- | --- |
| Pendiente de revisión | El centro todavía no la ha revisado. |
| Validada | Aceptada. El alumno ya puede ser reservado o la empresa ya puede reservar. |
| Rechazada | No aceptada. Se muestra el motivo. |
| Dada de baja | Administración la ha retirado del programa. Su cuenta del portal está desactivada ([más información](#baja)). |

**Reservas**

| Estado | Significado |
| --- | --- |
| Reserva pendiente | Una empresa ha reservado al alumno, pero **todavía no es definitivo**. |
| Confirmada | Plaza definitiva. Solo la confirma el centro. |
| Cancelada | Ya no está activa. Se conserva en el historial. |

**Documentos**

| Estado | Significado |
| --- | --- |
| Pendiente de generar | El centro tiene que generar el documento desde su plantilla. |
| Pendiente de subir | Falta el archivo PDF. |
| Pendiente de firma | Falta la firma de alguien. |
| Pendiente de validar | El archivo está y el centro tiene que revisarlo. |
| Validado | Revisado y aceptado. |
| Rechazado | No aceptado; hay que subir uno nuevo. Se muestra el motivo. |
| Completo | Documento sin revisión (como el Calendario) con todas las firmas. |
| Sin tipo de contrato | El anexo aún no existe porque falta el tipo de contrato. |

En cada documento también se indica **quién tiene que actuar** (por ejemplo «Pendiente del alumno: subir Anexo DGA») y, si lleva firmas, el estado de cada una: **Firmado** o **Sin firmar**.

**Lo que falta en cada reserva.** En las listas del personal del centro (Reservas, Alumnos y Empresas), cada reserva dice con palabras **solo lo que falta**, por ejemplo «Falta el tipo de contrato» o «Calendario: falta la empresa». El color indica a quién le toca:

| Color | Significa | Ejemplo |
| --- | --- | --- |
| Amarillo | Te toca a ti (el centro) | «Anexo II: validar» |
| Azul | Se espera a otra persona | «Anexo II: falta la firma del alumno» |
| Rojo | Rechazado | «Anexo II: rechazado, lo sustituye la empresa» |
| Verde | No falta nada | «Al día» |

En **Documentos** la misma regla: «Te toca: validar» (amarillo) o «Esperando a la empresa» (azul).

<a id="firmar-documentos"></a>
### Firmar documentos

Los documentos se firman dentro de la aplicación: tu firma se inserta en el PDF, en su sitio.

**Tu firma, una sola vez.** La primera vez que firmas se te pide crearla. Puedes:
- **Con el móvil**: en el ordenador aparece un código QR. Apunta con la cámara del móvil, dibuja la firma con el dedo y pulsa **«Enviar firma»**. La firma aparece en el ordenador; pulsa **«Guardar y continuar»** o **«Repetir»**. El código dura 10 minutos y sirve una vez.
- **Dibujar aquí**: con el dedo, un lápiz o el ratón. **«Deshacer»** quita el último trazo y **«Borrar»** lo limpia todo.

![Ventana «Crea tu firma» en la pestaña Con el móvil: un código QR y los tres pasos para firmar con el móvil](manual/imagenes/firma-movil-qr.png)
_Crear la firma con el móvil: apunta con la cámara al código, firma con el dedo y la firma aparece en el ordenador._

![Ventana «Crea tu firma» en la pestaña Dibujar aquí, con una firma dibujada y los botones Deshacer, Borrar y Guardar firma](manual/imagenes/mi-firma.png)
_Crear la firma dibujándola en la pantalla._

Después no se vuelve a pedir. Para cambiarla o eliminarla, entra en **«Mi firma»** (menú, junto a «Cambiar contraseña»). Los documentos que ya has firmado conservan la firma anterior.

**Firmar.** El personal del centro tiene el botón **«Firmar N documentos»** en Documentos, en la franja amarilla de encima de la lista, junto a «Revisar uno a uno». En los portales de empresa y alumno, un documento se firma desde «Tus próximos pasos»; si hay varios, aparece también «Firmar N documentos» arriba a la derecha. También puedes pulsar **«Firmar»** en un documento concreto.
1. Se abre la página del documento donde vas a firmar, con tu firma ya colocada en su sitio (recuadro rojo).
2. Con las **flechas** (o las teclas ← →, o deslizando en el móvil) pasas de un documento a otro. La lupa amplía la página y **«Ver el documento completo»** abre el PDF entero.
3. Si quieres dejar alguno para más tarde, desmarca **«Firmar este documento»**.
4. Pulsa **«Firmar los N documentos»** y confirma. Si alguno no se puede firmar, se indica cuál y por qué; los demás quedan firmados.

![Ventana Firmar documentos: a la izquierda la página del Anexo II; a la derecha quién ha firmado ya, la firma guardada y el botón Firmar el documento](manual/imagenes/firmar-documentos.png)
_Un alumno con un Anexo II por firmar. La empresa y el centro ya han firmado; como esta plantilla no marca dónde firma el alumno, su firma irá en una hoja de firmas al final._

- **Menores de edad**: hasta cumplir 18 años, tus documentos llevan también la firma de tu tutor o tutora legal. Se crea igual que la tuya (la dibuja tu tutor en persona) y se guarda en «Mi firma».
- **Centro**: administración y coordinación firman con **la firma del centro**, una imagen con la firma y el sello que un administrador sube una vez en **Configuración › Firma del centro**. Mientras no exista, el personal no puede firmar.
- **Empresas**: podéis firmar en la aplicación o, como antes, descargar el documento, firmarlo a mano y subirlo. Si lo subís escaneado, las firmas del alumno y del centro irán en una **hoja de firmas** al final.
- Si un documento no tiene un sitio marcado para tu firma, esta va en una **hoja de firmas** añadida al final; la pantalla lo avisa.
- Un documento ya **validado** no se puede firmar ni cambiar.
- **Si firmaste por error**, el documento tiene **«Retirar mi firma»** mientras tu firma sea lo último que ha cambiado: el documento vuelve a estar como antes de que firmaras y puedes firmarlo de nuevo más tarde. En cuanto otra persona firma después de ti, alguien sube un archivo nuevo o el centro lo valida, ya no se puede retirar.

<a id="botones"></a>

### Botones y ventanas habituales

- El botón **rojo relleno** es la acción principal de la pantalla (por ejemplo «Enviar solicitud» o «Confirmar reserva»). Los botones con borde rojo son acciones de cada fila (Validar, Firmar, Reservar…).
- **Ventanas de confirmación**: antes de una acción importante se pide confirmación. Pulsa el botón de la acción para seguir o «Cancelar» / «Volver» para no hacer nada.
- **Ventanas con motivo**: para rechazar o cancelar hay que escribir un motivo. Ese motivo lo ve la persona que tiene que corregir algo.
- **Avisos**: tras cada acción aparece un mensaje breve (por ejemplo «Documento validado.»). Si algo falla, el aviso explica el motivo.
- **Visor de documentos**: al pulsar «Ver documento» o «Ver» se abre el PDF dentro de la aplicación, con los botones **«Descargar»** y **«Nueva pestaña»**. En el móvil se recomienda abrirlo en una pestaña nueva.
- **Datos sin enviar**: si sales de un formulario a medias, el navegador te avisa antes de cerrar la página.
- **Teléfonos**: todos los campos de teléfono son iguales. Llevan delante el prefijo **+34**, que no hace falta escribir, y solo admiten cifras: el número se agrupa solo según escribes (`600 123 456`). Si pegas un número con **+34**, **0034**, espacios, puntos o guiones, se limpia solo. Se admiten números españoles de 9 cifras que empiecen por 6, 7, 8 o 9.
- **Ventana de edición de datos**: es la misma para empresas y alumnos, la abra el centro o la propia empresa o alumno. Arriba, unos botones llevan a cada sección del formulario; debajo del título se indica si los cambios se aplican al momento («Edición directa · sin aprobación») o se envían al centro («Se envía al centro para revisión»). Abajo, **«Cancelar»**, el botón de guardar o enviar y cuántos campos has cambiado. Los campos que no se pueden cambiar aparecen bloqueados, con un candado: el DNI/NIE del alumno y, cuando edita la propia empresa, el CIF. Si cierras con cambios sin guardar, se pide confirmación («Descartar cambios»).
- **Ventanas con un motivo o un formulario corto** (rechazar, cancelar, deshacer una confirmación, nuevo ciclo…): si has escrito algo y la cierras (con Esc, pulsando fuera, con la ✕ o con «Volver»), también se pregunta antes de descartarlo.

<a id="ayuda"></a>

### La página de Ayuda

**«Ayuda»** está en el menú de todos los perfiles, también sin iniciar sesión. Contiene este mismo manual y las preguntas que más se repiten.

- **Buscador**: arriba del todo. Escribe una o varias palabras («contraseña», «convenio», «anexo»…); no importan las mayúsculas ni las tildes. Aparecen las **preguntas frecuentes** que coinciden y los **apartados del manual** que las contienen, con un fragmento del texto. Pulsa un resultado para ir a ese apartado. La X del buscador lo vacía.

  ![Página de Ayuda buscando «anexo»: dos preguntas frecuentes y varios apartados del manual con un fragmento de texto](manual/imagenes/ayuda-buscar.png)
  _Resultados del buscador: preguntas frecuentes arriba y apartados del manual debajo._
- **Guías por perfil**: las tarjetas **Administración**, **Coordinación**, **Empresa** y **Alumno** llevan directamente al capítulo de cada perfil.
- **Preguntas frecuentes**: pulsa una pregunta para desplegar la respuesta; **«Ver en el manual»** abre el apartado con el detalle.
- **Manual de usuario**: se lee **por capítulos**. En el ordenador, la lista de capítulos está a la izquierda y, en el capítulo abierto, también sus apartados. En el móvil, el capítulo se elige en el desplegable que hay encima del texto. Al final de cada capítulo, **«Anterior»** y **«Siguiente»** pasan al capítulo de al lado.

  ![Manual abierto en el capítulo 7, con la lista de capítulos a la izquierda y los apartados del capítulo abierto](manual/imagenes/ayuda-manual.png)
  _El manual por capítulos: a la izquierda, el capítulo abierto y sus apartados._
- Los enlaces del manual que llevan a otro capítulo lo abren y bajan hasta el apartado. El botón **Atrás** del navegador vuelve a donde estabas.
- Cada apartado tiene su propia dirección (por ejemplo `/ayuda#recuperar`). Puedes copiarla y enviarla para que otra persona llegue directamente a ese punto.

<a id="recorrido"></a>

### Recorrido guiado

Un paseo de unos minutos por las pantallas de tu perfil, con **datos de ejemplo**: las personas, empresas y documentos son inventados y **nada de lo que pulses se guarda ni envía correos**. Tu cuenta y tus datos reales no cambian.

- **Cómo empezar**: en el menú, **«Recorrido guiado»** (debajo de «Cambiar contraseña»). La primera vez que entras, tu página de inicio también te lo ofrece en una tarjeta («¿Es tu primera vez?»); **«Ahora no»** la quita para siempre.
- **Durante el recorrido**, una banda arriba dice «Recorrido · … — datos de ejemplo». La guía oscurece la página y deja a la vista la parte que explica; la página de debajo no se puede pulsar ni desplazar, para que no te pierdas: la guía la mueve sola hasta lo que explica. Pasa con **«Siguiente»** y **«Atrás»**, las flechas del teclado ← → o las flechas atrás y adelante del navegador; atrás desde el primer paso sale del recorrido.
- **Saltar a un paso**: los puntos bajo el texto llevan a cada paso, y **«Paso n de N»** abre la lista de todos, con la página en que está cada uno.
- **Salir**: la **✕** de la guía, **Esc**, **«Salir del recorrido»** (en la banda) o **«Terminar recorrido»** en el último paso. Vuelves a la página desde la que empezaste, con tus datos reales; los de ejemplo desaparecen.
- Cada perfil ve su recorrido: **Alumno**, **Empresa**, **Coordinación** o **Administración**. 🔒 **Administración** puede elegir cualquiera de los cuatro, para saber qué ve cada perfil.

---

<a id="solicitudes-publicas"></a>

## 4. Solicitudes públicas (alumnos y empresas nuevos)

Esta parte es para quien todavía no participa: alumnos que presentan su candidatura y empresas que quieren ofrecer plazas. No hace falta tener cuenta: la cuenta se crea al enviar la solicitud.

![Página de inicio con el aviso de plazo abierto y los accesos para alumnos y empresas](manual/imagenes/inicio.png)
_Página de inicio para visitantes. El recuadro verde indica que el plazo está abierto._

<a id="plazo"></a>

### Comprobar si el plazo está abierto

En la página de inicio y en los dos formularios aparece un aviso:

- **Verde, «Plazo abierto · convocatoria 2026/2027»**, con las fechas en que se admiten solicitudes.
- **«El plazo de solicitudes está cerrado.»**: el formulario no se muestra. Se indica cuándo empieza la próxima convocatoria (o «Todavía no hay fecha para la próxima convocatoria»). Desde ahí puedes ir a **«Acceder al portal»** si ya participas.

Las convocatorias se abren y se cierran solas según sus fechas.

### Terminar la solicitud más tarde

Mientras rellenas cualquiera de los dos formularios, lo que escribes se guarda **en ese dispositivo y ese navegador** durante 7 días. Si cierras la página, al volver a abrir el formulario aparece «Tienes una solicitud a medias»: pulsa **«Continuar donde lo dejé»** para seguir en el paso en que estabas, o **«Empezar de cero»** para borrarla.

- **No se guardan** los archivos (CV, Anexo DGA), la firma ni la contraseña: tendrás que añadirlos otra vez.
- Al **enviar** la solicitud, el borrador se borra.
- En un **ordenador compartido**, pulsa «borra lo escrito» (debajo del formulario) cuando termines, para que nadie más vea tus datos.

<a id="solicitud-alumno"></a>

### Solicitud de alumno

**Quién:** alumnos matriculados en un ciclo del centro.
**Antes de empezar:** ten a mano tu **CV** y el **Anexo DGA** firmado, los dos en **PDF** (máximo 10 MB cada uno). Si no tienes el Anexo DGA, pídelo en secretaría. Calcula unos 10 minutos.

1. En la página de inicio pulsa **«Presentar candidatura»** (o «Solicitud de alumno» en el menú).
2. Rellena los siete pasos. Pulsa **«Siguiente →»** para avanzar y **«← Anterior»** para volver sin perder nada:

   | Paso | Qué se pide |
   | --- | --- |
   | 1. Ciclo | **Email del centro** (el que termina en `@zaragoza.salesianos.edu`) y tu **ciclo**. |
   | 2. Datos personales | **DNI / NIE** (con letra, sin espacios ni guiones; será tu usuario; se comprueba que la letra es correcta), nombre y apellidos, fecha de nacimiento, nacionalidad y sexo. **Si eres menor de edad**, también el nombre y el DNI/NIE de tu tutor o tutora legal. |
   | 3. Contacto y movilidad | Email personal, teléfono (9 cifras; el +34 ya está puesto), domicilio, código postal, localidad, si tienes carnet de conducir y vehículo, idiomas y nivel, y el número de la Seguridad Social si ya lo tienes (es opcional). |
   | 4. Documentos | **Currículum (PDF)** y **Anexo DGA (PDF)**. |
   | 5. Firma | **Opcional.** Tu firma, dibujada con el dedo en el móvil o aquí mismo ([cómo](#firmar-documentos)). Con ella firmarás los documentos del programa con un clic. Si ahora no te viene bien, pulsa «Siguiente →»: se te pedirá la primera vez que tengas que firmar. |
   | 6. Cuenta | La **contraseña** con la que entrarás al portal (mínimo 8 caracteres), dos veces. **Si ya tienes cuenta de un curso anterior, escribe aquí tu contraseña actual** ([más información](#faq-alumno-existente)). |
   | 7. Revisión y envío | Un resumen de todo. Cada apartado tiene un botón **«Modificar»** para corregirlo. |

3. Pulsa **«Enviar solicitud»** y espera a que termine: aparece «Enviando la solicitud. No cierres esta página.»

Los campos con **\*** son obligatorios. Si falta algo, al pulsar «Siguiente →» aparece arriba un recuadro rojo con la lista de problemas; pulsa cada uno para ir directamente al campo.

Si desde la misma conexión se envían muchas solicitudes seguidas, aparece «Se han recibido demasiadas solicitudes. Vuelve a intentarlo más tarde.». Espera un rato y vuelve a enviarla.

![Primer paso de la solicitud de alumno con el indicador de siete pasos](manual/imagenes/solicitud-alumno-paso1.png)
_Paso 1 de la solicitud de alumno. Los círculos de arriba muestran en qué paso estás._

<a id="solicitud-empresa"></a>

### Solicitud de empresa

**Quién:** empresas que quieren acoger alumnos en FP Dual. Esta solicitud no tiene vinculación legal; el compromiso se formaliza después con el convenio.
**Importante:** si la empresa ya participó en otra convocatoria, **no** uses este formulario: entra en el portal con el CIF y usa [«Participar en la nueva convocatoria»](#empresa-reaplicar).

1. En la página de inicio pulsa **«Solicitar plazas»** (o «Solicitud de empresa» en el menú).
2. Rellena los seis pasos:

   | Paso | Qué se pide |
   | --- | --- |
   | 1. Empresa | Razón social, **CIF** (será el usuario del portal), teléfono (opcional), dirección fiscal, municipio, provincia y código postal. |
   | 2. Responsable legal | La persona que firma el convenio: nombre y apellidos, DNI/NIE, cargo, email y teléfono. |
   | 3. Coordinador | La persona de contacto con el centro: recibe los avisos y el convenio, gestiona el portal y queda como primer tutor de la empresa. Nombre, DNI/NIE, email y teléfono. |
   | 4. Puesto y ciclos | Descripción del puesto (las tareas del alumno); el **lugar de trabajo** (marca «El alumno trabajará en la dirección fiscal de la empresa» o escribe otra dirección); los **ciclos** que os interesan y cuántos alumnos podéis acoger en cada uno (como máximo 20 por ciclo); y, si queréis, los medios de transporte para llegar al puesto. |
   | 5. Cuenta | La contraseña del portal (mínimo 8 caracteres), dos veces. |
   | 6. Revisión y envío | Resumen con botones **«Modificar»**. |

3. Pulsa **«Enviar solicitud»**.

![Paso 1 Empresa del formulario de empresa, vacío, con ejemplos en gris dentro de cada campo](manual/imagenes/solicitud-empresa-paso1.png)
_Paso «Empresa». Los textos en gris son solo ejemplos; el CIF será el usuario para entrar al portal._

![Paso 4 Puesto y ciclos con la descripción del puesto, el lugar de trabajo y la selección de ciclos y plazas](manual/imagenes/solicitud-empresa-puesto.png)
_Paso «Puesto y ciclos». Al marcar un ciclo aparece la casilla «Alumnos» para indicar cuántas plazas ofrecéis._

![Paso 6 Revisión y envío con el resumen de cada apartado y el botón Enviar solicitud](manual/imagenes/solicitud-empresa-revision.png)
_Paso final. Comprobad los datos y pulsad «Enviar solicitud»._

Los formularios también funcionan en el móvil:

![Solicitud de alumno en un móvil, con los pasos numerados y el botón Siguiente](manual/imagenes/solicitud-movil.png)
_Solicitud en un móvil._

<a id="despues-enviar"></a>

### Después de enviar

Al terminar aparece el mensaje **«Solicitud enviada»** con un botón **«Acceder al portal»**.

**Alumnos**

- Ya puedes entrar en el portal con tu DNI/NIE y la contraseña (la nueva, o la que ya tenías si eras alumno de otro curso).
- El centro revisa tu CV y tu Anexo DGA. Si todo está bien, **valida tu solicitud** y las empresas ya pueden reservarte. Si hay algún problema, verás el motivo en el portal.
- Sigue tu proceso en el [portal del alumno](#portal-alumno).

**Empresas**

- Entrad en el portal con el **CIF** y la contraseña elegida.
- Al enviar la solicitud, el coordinador recibe un correo de confirmación. Si el centro ya tiene preparado el modelo de **convenio**, el convenio va adjunto (salvo que el centro haya quitado los adjuntos de ese correo; entonces está en el portal); si no, el correo avisa de que estará en el portal cuando el centro lo genere, y entonces llega otro correo, «Tu convenio está disponible», normalmente con el convenio adjunto.
- Mientras tanto, en el portal el convenio aparece como **«Convenio: en preparación por el centro»**. Cuando ya está, hay que firmarlo: en la aplicación ([cómo](#firmar-documentos)) o subiéndolo firmado ([cómo](#empresa-documentos)). Después lo firma el centro.
- La solicitud queda **validada cuando el centro valida el convenio firmado**. Hasta entonces no podéis reservar alumnos.

> **Correos.** La aplicación envía avisos por correo electrónico (validaciones, rechazos, reservas, confirmaciones…) cuando el centro tiene activado el envío. Lo que cuenta siempre es lo que aparece en el portal: si esperas un aviso y no llega, consulta el portal.

---

<a id="administrador"></a>

## 5. Manual del administrador

Este capítulo explica el trabajo del **personal del centro**. Casi todo lo pueden hacer tanto **Administración** como **Coordinación**; las tareas exclusivas de Administración están marcadas con **🔒 Solo Administración**. El [capítulo 6](#coordinador) resume las diferencias.

<a id="panel"></a>

### 5.1 Panel: lo que necesita la atención del centro

Es la primera pantalla al entrar. Arriba eliges la **convocatoria** (por defecto, la activa) y puedes pulsar **«Actualizar»**.

- **Solicitudes y documentos**: cuatro tarjetas con lo que está esperando al centro:
  - solicitudes de alumno por revisar;
  - solicitudes de empresas por revisar;
  - documentos que esperan al centro (generar, firmar como centro, validar o rechazar);
  - cambios de datos de empresa por aprobar.
- **Reservas pendientes**: cuántas reservas hay en cada situación (Anexo pendiente de validar, Listas para confirmar, Sin tipo de contrato, Anexo pendiente de firmas, Falta el anexo o fue rechazado).

Cada tarjeta tiene **«Ver lista»**, que abre la lista correspondiente **ya filtrada**. Una tarjeta con la etiqueta «Al día» no tiene nada pendiente.

Si el envío de correos tiene algún problema, **Administración** ve además un aviso con **«Ver envíos»** (ver [Envíos de correo](#envios-correo)): en **ámbar** si algún correo ha fallado en las últimas 24 horas o espera un reintento, y en **rojo** si el servidor de correo no responde o los tres últimos envíos han fallado. Mientras todo va bien no aparece nada.

Si no hay **plantilla activa de Convenio**, arriba aparece un aviso con el número de solicitudes de empresa que esperan su convenio y el botón **«Ir a Plantillas»**. Las empresas siguen pudiendo presentar su solicitud y reciben el correo de confirmación, pero sin convenio.

Las peticiones de corrección de datos de los **alumnos** no tienen tarjeta en el Panel: se ven en la lista de [Alumnos](#alumno-correcciones), con la etiqueta **«Cambios pendientes»**.

<a id="convocatorias"></a>

### 5.2 Convocatorias

Menú **«Convocatorias»**. Una convocatoria es un periodo (normalmente un curso) en el que se admiten solicitudes. **La convocatoria activa se decide sola por las fechas**: no hay que activarla a mano.

En la lista **«Convocatorias registradas»** cada una aparece como **Activa**, **Próxima** o **Cerrada**.

**Crear una convocatoria** — 🔒 Solo Administración

1. En **«Nueva convocatoria»**, escribe el **Nombre** (por ejemplo «2027/2028»), la **Fecha de inicio** y la **Fecha de fin**.
2. Pulsa **«Crear convocatoria»**.

Las fechas no pueden solaparse con otra convocatoria, y la de inicio no puede ser posterior a la de fin.

**Modificar una convocatoria** — 🔒 Solo Administración

Se pueden editar las convocatorias **próximas** y la **activa**; una cerrada ya no. Pulsa **«Editar»**: se abre una ventana con el nombre y las fechas; cambia lo que haga falta y pulsa **«Guardar cambios»**. La activa tiene que seguir abierta hoy: su inicio no puede pasar a después de hoy ni su fin a antes. Si una fecha o un año no cuadran (por ejemplo, el fin antes del inicio o un año mal tecleado), el aviso sale debajo de esa fecha.

![Gestión de convocatorias con el formulario Nueva convocatoria y la lista de convocatorias activa, próxima y cerrada](manual/imagenes/convocatorias-admin.png)
_Vista de Administración. Coordinación ve solo la lista, sin el formulario ni el botón «Editar»._

<a id="personal-centro"></a>

### 5.3 Personal del centro — 🔒 Solo Administración

Menú **«Personal»**. Aquí se crean y se retiran las cuentas de **Administración** y de **Coordinación**. Coordinación no ve este menú.

**Dar de alta**

1. En **«Nueva cuenta»**, escribe el **Nombre**, el **Email** (será el usuario para entrar) y el **Rol**: Coordinador o Administrador.
2. Pulsa **«Dar de alta»**.
3. La aplicación muestra una **contraseña temporal**, una sola vez y durante 2 minutos. Cópiala y comunícasela a la persona por un medio seguro. Al entrar tendrá que [cambiarla](#contrasena-temporal).

El email no puede estar ya usado. La contraseña no se envía por correo. Esa persona también puede usar [«¿Has olvidado tu contraseña?»](#recuperar) con ese email.

**Editar**

Pulsa **«Editar»**: se abre una ventana para cambiar el nombre, el email o el rol (de coordinador a administrador, o al revés). **«Guardar cambios»** se activa en cuanto cambias algo. No puedes cambiar tu propio rol. Si falta el nombre, el email está mal escrito o ya lo usa otra cuenta, el aviso sale debajo de ese campo.

**Dar de baja y reactivar**

**«Dar de baja»** desactiva la cuenta: esa persona deja de poder entrar y, si tenía la sesión abierta, se cierra en la siguiente acción. **«Reactivar»** vuelve a activarla. No puedes darte de baja a ti mismo, y tiene que quedar siempre al menos un administrador activo. Las cuentas no se borran.

**«Resetear contraseña»** funciona igual que en las [cuentas de alumnos y empresas](#cuentas).

<a id="staff-alumnos"></a>

### 5.4 Alumnos: revisar y validar solicitudes

Menú **«Alumnos»**. Cada tarjeta muestra el nombre, el DNI/NIE, el ciclo, el estado de la solicitud y un resumen de sus reservas. Si el alumno ha pedido corregir sus datos, aparece también la etiqueta amarilla **«Cambios pendientes»**. Filtros disponibles: convocatoria, especialidad, estado de la solicitud y situación de la reserva.

![Lista de alumnos con el buscador, los filtros y las tarjetas de cada alumno](manual/imagenes/alumnos.png)
_Lista de alumnos de la convocatoria activa._

Al desplegar una tarjeta hay dos pestañas: **«Información»** y **«Reservas»**.

![Tarjeta de alumno desplegada con Datos rápidos, Estado de la solicitud y los documentos CV y Anexo DGA](manual/imagenes/alumno-detalle.png)
_Pestaña «Información»: datos de contacto, estado de la solicitud y documentos._

#### Revisar los documentos del alumno

Para validar a un alumno hay que validar antes su **CV** y su **Anexo DGA**.

1. Despliega la tarjeta del alumno.
2. En **«Documentos»**, pulsa **«Ver documento»** para abrir el PDF.
3. Si es correcto, pulsa **«Validar»**. Si no, pulsa **«Rechazar»**, escribe el motivo y confirma con **«Rechazar documento»**. El alumno verá el motivo y podrá subir otro archivo.

#### Validar o rechazar la solicitud

En **«Estado de la solicitud»**:

- **«Validar alumno»** solo se activa cuando los dos documentos están validados. Mientras tanto se indica qué falta, por ejemplo «Para validar al alumno, primero valida: Anexo DGA.» Cuando todo está listo aparece la etiqueta **«Documentación completa»**.
- **«Rechazar solicitud»** rechaza la **candidatura entera**, no un documento. Hay que escribir el motivo, que el alumno verá.

Una vez validado, el alumno aparece en «Alumnos disponibles» para las empresas de su ciclo.

<a id="alumno-editar"></a>

#### Editar los datos de un alumno — 🔒 Solo Administración

1. Pulsa el **icono del lápiz** de la tarjeta del alumno («Editar los datos de…»). No hace falta desplegarla.
2. Se abre la [ventana de edición](#botones) con cuatro secciones: **Ciclo**, **Datos personales**, **Contacto** y **Movilidad y otros**. Cambia lo necesario.
3. Pulsa **«Guardar cambios»**. Los cambios se aplican al momento, sin aprobación.

Ten en cuenta:

- El **DNI/NIE no se puede cambiar**: es el usuario con el que el alumno entra al portal.
- Solo se pueden editar los datos de la **convocatoria activa**, y no los de una solicitud dada de baja (hay que reactivarla antes).
- El **ciclo** no se puede cambiar mientras el alumno tenga reservas pendientes o confirmadas. La ventana las muestra, cada una con **«Cancelar reserva»**, por si hay que cancelarlas antes. Al cambiar el ciclo se pide confirmación y el alumno recibe un correo.
- Los documentos ya generados (convenio, anexos) conservan los datos anteriores. Si alguno depende de estos datos, vuelve a generarlo.

![Ventana Editar datos de un alumno, vista por Administración, con las secciones Ciclo, Datos personales, Contacto y Movilidad y otros](manual/imagenes/alumno-editar.png)
_Edición directa de los datos de un alumno con una reserva confirmada: el ciclo no se puede cambiar y el DNI/NIE aparece bloqueado._

<a id="alumno-correcciones"></a>

#### Aprobar o rechazar correcciones pedidas por el alumno — 🔒 Solo Administración

Los alumnos no cambian sus datos directamente: piden la corrección desde su portal ([cómo](#alumno-datos)). Hasta que Administración la revisa, sus datos no cambian.

1. Busca las tarjetas con la etiqueta **«Cambios pendientes»** y despliega la del alumno.
2. En la pestaña **«Información»** aparece el recuadro **«El alumno ha pedido corregir sus datos»**, con una tabla **Actual → Solicitado**.
3. Pulsa **«Aprobar»** para aplicar los cambios, o escribe el **«Motivo del rechazo»** (obligatorio) y pulsa **«Rechazar»**.

El alumno recibe un correo en los dos casos; si la rechazas, ve el motivo en su portal. Al aprobar se aplican las mismas reglas que en la edición directa: por ejemplo, un cambio de ciclo no se puede aprobar mientras el alumno tenga reservas activas.

Si alguien del centro ha cambiado esos mismos datos después de que el alumno enviara la petición, al aprobar aparece «Los datos actuales han cambiado desde que el alumno envió la petición.», con cada campo afectado. Revísalo y pulsa **«Aplicar igualmente»** si quieres aplicar lo que pidió el alumno.

![Tarjeta de alumno con la etiqueta Cambios pendientes y el recuadro El alumno ha pedido corregir sus datos, con los botones Aprobar y Rechazar](manual/imagenes/alumno-correccion-pendiente.png)
_Petición de corrección pendiente, vista por Administración._

Coordinación ve la etiqueta «Cambios pendientes», pero no el lápiz ni el recuadro de la petición: los datos de los alumnos los corrige Administración.

#### Pestaña «Cuenta»

La tercera pestaña de la tarjeta reúne la cuenta del alumno:

- **«Acceso al portal»**: el usuario (el DNI/NIE) y si la cuenta está **Activa**, **Desactivada** o si el alumno **no tiene cuenta**.
- **«Participación en el programa»**: el estado de la solicitud.

🔒 Solo Administración ve los botones **«Resetear contraseña»** ([cómo funciona](#cuentas)) y **«Dar de baja»** / **«Reactivar»** ([cómo funciona](#baja)). Coordinación ve la misma información, sin botones.

![Pestaña Cuenta de un alumno con Acceso al portal y Participación en el programa](manual/imagenes/alumno-cuenta.png)
_Pestaña «Cuenta» de un alumno, vista por Administración._

#### Reabrir una solicitud rechazada

Si una solicitud se rechazó por error o el alumno ha corregido el problema, pulsa **«Reabrir solicitud»**. El motivo es opcional. La solicitud vuelve a **Pendiente de revisión**. Solo se puede reabrir en la **convocatoria activa**.

#### Reservar un alumno desde el centro

En la pestaña **«Reservas»** de la tarjeta:

1. En **«Reservar en empresa»**, elige la oferta (empresa, especialidad y plazas libres).
2. Pulsa **«Reservar»** y confirma con **«Crear reserva»**.

Solo aparecen ofertas de la misma especialidad y convocatoria, de empresas validadas y con plazas libres. Desde esta pestaña también puedes abrir cada reserva con **«Gestionar reserva»** (ver [Reservas](#staff-reservas)).

![Pestaña Reservas de un alumno con dos reservas y el bloque Reservar en empresa](manual/imagenes/alumno-reservas.png)
_Pestaña «Reservas» de un alumno. Si no hay ofertas, se explica por qué._

<a id="staff-empresas"></a>

### 5.5 Empresas

Menú **«Empresas»**. Arriba se resume cuántas empresas tienen el convenio validado, pendiente o sin convenio. Filtros: convocatoria, estado de la solicitud, convenio, especialidad, cambios de datos pendientes y orden.

![Lista de empresas con los contadores de convenio, los filtros y las tarjetas](manual/imagenes/empresas.png)
_Lista de empresas._

Cada tarjeta tiene las pestañas **«Información»**, **«Reservas»**, **«Tutores»** y **«Cuenta»**.

![Tarjeta de empresa desplegada con los datos de la empresa, las especialidades solicitadas, la descripción del puesto y el convenio](manual/imagenes/empresa-detalle.png)
_Pestaña «Información» de una empresa._

#### Validar la empresa: el convenio

La solicitud de una empresa **se valida al validar su convenio firmado**: es el camino normal.

1. Despliega la tarjeta. En **«Convenio»** verás su estado: «Convenio pendiente de generar», «Convenio pendiente de validar» o «Convenio validado».
2. Pulsa **«Ver convenio»** (o **«✓ Validar»**) para abrirlo.
3. Revisa el documento y pulsa **«Validar convenio»**. Si la solicitud estaba pendiente, queda **Validada** y la empresa ya puede reservar alumnos.
4. Si no es correcto, pulsa **«Rechazar convenio»** y escribe el motivo. La empresa tendrá que subir uno nuevo. **La solicitud de la empresa no cambia de estado.**

Si aparece «Convenio pendiente de generar», hay que generarlo desde [Documentos](#staff-documentos) (necesita una [plantilla](#plantillas) activa). Si son varios, es más rápido **«Generar convenios pendientes»** en la pestaña [Plantillas](#plantillas). Al generarlo, la empresa recibe el convenio por correo.

<a id="convenio-renovar"></a>

#### Un convenio por empresa: cuándo cambia

Cada empresa firma **un convenio** y le sirve para los años siguientes mientras pida **los mismos ciclos**:

- **Nueva convocatoria con los mismos ciclos:** la solicitud nueva usa el convenio validado de antes. No se genera ni se firma otro; en la tarjeta se lee «Es el mismo convenio de la convocatoria …». La solicitud se valida con **«Validar solicitud»**.
- **La empresa cambia los ciclos** (en la nueva convocatoria pide otros, o durante el curso se añade un ciclo o se quita uno poniendo sus plazas a 0, desde el portal de la empresa, desde su tarjeta o al aprobar su petición): el convenio pasa al historial y hace falta **uno nuevo**.
- **El centro lo sustituye:** en la tarjeta, **«Sustituir convenio»**, escribe por qué (cambio de representante, plantilla nueva, un error…) y confirma. Solo en la convocatoria activa.

En los dos últimos casos se abre una **renovación del convenio**:

1. Si hay plantilla, el convenio nuevo se genera solo y se envía a la empresa con el correo «Hay que firmar un convenio nuevo», que explica el motivo.
2. Cada administrador recibe «… necesita un convenio nuevo» con el motivo, los ciclos de antes y de ahora y **los pasos**.
3. En el [Panel](#panel) aparece la tarjeta **«Convenios por renovar»** y en Empresas el filtro **«Convenio: Por renovar»**.
4. En la tarjeta de la empresa, el recuadro **«Convenio por renovar»** muestra el motivo, los ciclos y los tres pasos, con el siguiente marcado: **generar** el convenio nuevo (si falta la plantilla, subirla antes), que **la empresa lo firme** y lo suba, y **validarlo**. Al validarlo, la renovación se cierra.

Mientras tanto **la empresa sigue validada** y sus reservas continúan con normalidad.

#### Estado de la solicitud: rechazar, reabrir o validar

Debajo del convenio está el bloque **«Estado de la solicitud»**, con la etiqueta del estado:

- **«Rechazar solicitud»** (solicitudes pendientes): rechaza la participación de la empresa en esta convocatoria, no solo el convenio. Hay que escribir un motivo, que la empresa verá en su portal. Una empresa rechazada no puede reservar alumnos.
- **«Reabrir solicitud»** (solicitudes rechazadas, solo en la convocatoria activa): vuelve a «Pendiente de revisión». El motivo es opcional.
- **«Validar solicitud»**: solo aparece si el convenio ya está validado pero la solicitud sigue pendiente.

![Bloque Estado de la solicitud de una empresa validada, con el botón Dar de baja](manual/imagenes/empresa-estado-solicitud.png)
_Pestaña «Información» de una empresa pendiente: datos alineados a la izquierda; convenio y estado de la solicitud a la derecha._

#### Editar los datos de una empresa

El centro puede corregir los datos directamente:

1. Pulsa el **icono del lápiz** de la tarjeta («Editar los datos de…»).
2. Se abre la [ventana de edición](#botones), con las secciones **Empresa**, **Domicilio fiscal**, **Lugar de trabajo**, **Responsable legal**, **Coordinador** y **Puesto y transporte**. Cambia lo necesario.
3. Pulsa **«Guardar cambios»**. Se aplican al momento.

![Ventana Editar datos de una empresa, vista por el centro, con los botones de sección arriba y Guardar cambios abajo](manual/imagenes/empresa-editar.png)
_Edición directa de los datos de una empresa._

#### Aprobar o rechazar cambios propuestos por la empresa

Las empresas no cambian sus datos directamente: envían una propuesta. Las empresas con propuestas aparecen con el filtro **«Cambios de datos: Pendientes de revisión»** y en el Panel.

1. Abre la edición de la empresa. Verás una tabla **«Actual → Solicitado»** con cada cambio.
2. Pulsa **«Aprobar»** para aplicarlos o **«Rechazar»** (el motivo es obligatorio).

La propuesta puede traer también una **petición de plazas** de una empresa ya validada: filas **«Plazas de …»** (de 2 a 4, por ejemplo) o **«Nuevo ciclo: …»**. Al aprobar se amplían las plazas y se añaden los ciclos; si hay un ciclo nuevo y la empresa tiene convenio, se abre la [renovación del convenio](#convenio-renovar) como al añadirlo desde la tarjeta.

Si los datos han cambiado desde que la empresa envió la propuesta, la aplicación lo indica («Los datos actuales han cambiado desde que se envió la solicitud.») y señala los campos afectados.

#### Ciclos y plazas

En **«Especialidades solicitadas»** cada ciclo aparece con su número de plazas:

- **Cambiar plazas**: pulsa el lápiz del ciclo, escribe el número y pulsa ✓ (o Enter). La X cancela.
- **Añadir un ciclo**: pulsa **«+ Añadir ciclo»**, elige el ciclo, indica las plazas y pulsa ✓.
- **Quitar un ciclo**: pon sus plazas a **0**. Deja de aparecer en la lista y se puede volver a añadir. Siempre tiene que quedar al menos un ciclo.

Añadir o quitar un ciclo cambia lo que cubre el convenio: si la empresa ya tiene uno, pasa al historial y hace falta [uno nuevo](#convenio-renovar).

Solo se pueden cambiar en la convocatoria activa, y como máximo hasta 20 plazas por ciclo. El centro puede ampliar plazas o añadir ciclos aunque la empresa ya esté validada; la empresa, a partir de ese momento, puede reducirlas directamente y **pedir** más plazas o un ciclo nuevo, que el centro aprueba como un cambio de datos ([ver abajo](#empresa-plazas)). Si reduces plazas por debajo de las reservas pendientes, aparece **«Elegir reservas a cancelar»**: marca cuáles se cancelan y pulsa **«Reducir plazas»**. No se puede bajar por debajo de las plazas **confirmadas**: primero hay que cancelar o reasignar esas reservas.

#### Asignar un alumno desde la empresa

En la pestaña **«Reservas»** de la tarjeta, pulsa **«Asignar alumno»**:

1. Elige el **Ciclo** (se indican las plazas disponibles).
2. Busca al alumno por nombre o DNI y selecciónalo.
3. Pulsa **«Asignar alumno»** y confirma. Se crea una reserva pendiente.

Para gestionar una reserva ya creada, usa **«Gestionar reserva»**.

#### Pestaña «Tutores» de la empresa

Los mismos tutores que la empresa ve en su portal ([Tutores](#empresa-tutores)), y con los mismos botones: **«Añadir tutor»**, **«Editar»**, **«Desactivar»** y **«Reactivar»**. Los tutores son de la empresa, no de una convocatoria: sirven para todos los cursos.

- Un tutor **no se puede desactivar** mientras tenga alumnos asignados este curso: la tarjeta dice cuántos y, si pulsas «Desactivar», un aviso en la tarjeta explica por qué todavía no se puede. Primero asígnales otro tutor en **«Gestionar reserva › Tutor de empresa»**.
- Los tutores no se borran: desactivado, deja de aparecer al elegir tutor para una reserva, pero sigue en las reservas antiguas. **«Reactivar»** lo vuelve a ofrecer.
- No puede haber dos tutores con el mismo email en una empresa. Si ya existe (aunque esté desactivado), el aviso lo dice: reactívalo o edítalo.
- Al editar un tutor con reservas, el cambio se ve en todas ellas, también en las de otros cursos, y en los documentos que se generen desde entonces. Si es otra persona, añádela como tutor nuevo.
- El **coordinador principal** también es tutor. Se puede desactivar como tutor, pero sus datos se cambian en «Información» con el lápiz, que conserva los datos de los cursos anteriores.
- Para que **otro tutor pase a ser el coordinador principal**, pulsa «Hacer coordinador principal» en su tarjeta: el cambio es inmediato. Necesita estar activo y tener email y DNI/NIE. El anterior sigue como tutor normal (ya se puede editar o desactivar) y la cuenta de la empresa pasa a mostrar el nombre del nuevo; se entra igual, con el CIF. Los cursos anteriores conservan el coordinador que tenían. Si la empresa lo había pedido, su petición queda resuelta.
- Cuando es la **empresa** quien lo pide, aparece en sus cambios pendientes como «Coordinador principal: actual → nuevo» y se aplica al aprobarlos.

#### Pestaña «Cuenta» de la empresa

Igual que en los alumnos ([pestaña «Cuenta»](#staff-alumnos)): **«Acceso al portal»** muestra el usuario (el CIF) y el estado de la cuenta, y **«Participación en el programa»** el estado de la solicitud. 🔒 Solo Administración tiene **«Resetear contraseña»** y **«Dar de baja»** / **«Reactivar»**.

![Pestaña Cuenta de una empresa con Resetear contraseña y Dar de baja](manual/imagenes/empresa-cuenta.png)
_Pestaña «Cuenta» de una empresa, vista por Administración._

<a id="staff-reservas"></a>

### 5.6 Reservas

Menú **«Reservas»**. Las reservas aparecen **agrupadas por lo que necesitan a continuación**:

1. Pendientes de tipo de contrato
2. Falta el anexo o fue rechazado
3. Anexo pendiente de firmas
4. Anexo pendiente de validar
5. Anexo validado · pendientes de confirmar
6. Confirmadas
7. Canceladas

Puedes buscar por alumno, DNI/NIE, empresa o tutor y filtrar por convocatoria, situación y especialidad. A la derecha de cada fila se ve [lo que falta](#estados) y el botón **«Gestionar»**. Un grupo largo muestra las primeras 20 filas y **«Mostrar más»** al final para ver el resto.

![Página Reservas agrupada por situación; cada fila dice lo que falta y tiene el botón Gestionar](manual/imagenes/reservas.png)
_Lista de reservas: cada fila dice lo que falta; amarillo si le toca al centro, azul si se espera a otra persona._

#### El panel de la reserva

**«Gestionar»** (en Alumnos, Empresas y Documentos, **«Gestionar reserva»**) abre una ventana con todo lo de esa reserva. Es la misma ventana desde Alumnos, Empresas, Reservas o Documentos:

- **Arriba**, el alumno, la empresa, la especialidad, la convocatoria y el estado de la reserva (y el motivo, si está cancelada).
- **A la izquierda**, los documentos de la reserva (Anexo II o III y Calendario) y, si los hay, el historial de versiones anteriores.
- **A la derecha**, el tipo de contrato y el tutor de empresa.
- **«Intentos relacionados»**, si los hay: la reserva de la que viene («Reasignada desde»), la que la sustituyó («Reasignada a») y los intentos anteriores o posteriores del mismo alumno con la misma empresa y ciclo. Cada uno muestra su estado y un botón **«Ver»** que lo abre en la misma ventana.
- **Abajo**, «Cerrar», «Reasignar», «Cancelar reserva» y, cuando ya se puede, **«Confirmar reserva»**.

![Ventana de una reserva pendiente con los documentos de la reserva, el tipo de contrato y el tutor de empresa](manual/imagenes/reserva-detalle.png)
_Panel de una reserva pendiente con tipo de contrato «Convenio»: el Anexo II lleva la firma de la empresa y faltan las del centro y el alumno, así que todavía no aparece «Confirmar reserva»._

El trabajo normal con una reserva sigue este orden:

**1. Revisar el tipo de contrato**

La empresa lo elige al reservar. Si la reserva la creó el centro, o hay que corregirlo, en **«Tipo de contrato»** elige una opción. **No se guarda al momento**: se abre una ventana con el cambio («Beca → Otro») y lo que supone (qué anexo se usa y, si hace falta, que el anexo actual se retira y hay que volver a firmarlo). Pulsa **«Guardar»** para aplicarlo o **«Cancelar»** para dejarlo como estaba.

Si eliges **«Otro»**, escribe en la misma ventana **qué contrato es** (por ejemplo, «Contrato en prácticas»). Es obligatorio, se ve en la reserva como «Otro: Contrato en prácticas» y se imprime en el Anexo II. Para corregir ese texto, pulsa **«Cambiar»** debajo del tipo.

| Tipo de contrato | Anexo que hay que preparar |
| --- | --- |
| Beca | **Anexo III** |
| Contrato de formación en alternancia u Otro | **Anexo II** |

Al guardarlo aparece el anexo correspondiente en **«Documentos de la reserva»**. Mientras no se indique, se muestra «El Anexo II o III aparece cuando se indica el tipo de contrato.» Ver también [«Tipo de contrato y anexos»](#faq-anexos).

**2. Preparar el anexo**

Hay dos formas:

- **El centro lo genera**: pulsa **«Generar»** (necesita una [plantilla](#plantillas) activa; si no la hay, se indica «No hay plantilla activa para generarlo»).
- **La empresa sube el PDF** desde su portal. Al subirlo, la empresa declara que lleva su firma.

Si hay que rehacer un anexo generado, **«Regenerar»** crea una versión nueva; las firmas de la versión anterior dejan de valer.

**3. Recoger las firmas**

El Anexo II/III lo firman **empresa, alumno y centro**. En el documento se ve el estado de cada firma. Para firmar como centro, pulsa **«Firmar»**. La empresa y el alumno firman desde sus portales.

**4. Validar el anexo**

Cuando están todas las firmas, revisa el documento y pulsa **«Validar»** (o **«Rechazar»** con un motivo). No se puede validar si falta alguna firma: el aviso indica cuál, por ejemplo «Faltan firmas antes de validar: alumno.»

**5. Confirmar la reserva**

El botón **«Confirmar reserva»** aparece abajo, junto a «Cancelar reserva», solo cuando se cumple todo:

- el tipo de contrato está indicado;
- el Anexo II/III está subido o generado;
- lo han firmado empresa, centro y alumno;
- el centro lo ha validado.

Mientras falte algo, el estado del anexo en «Documentos de la reserva» indica qué queda y de quién (por ejemplo «Pendiente de firma» con la firma del alumno «Sin firmar»). Al confirmar, el alumno queda asignado definitivamente a la empresa y **sus otras reservas pendientes se cancelan solas**.

**Calendario y tutor**

- El **Calendario** lo sube la empresa (o el centro) y lo firman los tres desde «Firmar». No lo revisa nadie y **no es necesario para confirmar** la reserva.
- En **«Tutor de empresa»** se elige el tutor de la empresa para esa reserva. Los tutores los da de alta la empresa en su portal o el centro en la pestaña «Tutores» de la empresa.

#### Cancelar una reserva

Pulsa **«Cancelar reserva»**, escribe el motivo y confirma. El centro puede cancelar reservas pendientes y confirmadas.

Aparece arriba el aviso «Reserva de … cancelada correctamente» con el botón **«Deshacer»**. Mientras se ve, «Deshacer» la deja como estaba y no se avisa a nadie. Los correos se envían cuando el aviso desaparece (o si lo cierras, o cierras la página).

#### Deshacer una confirmación

Si una reserva se confirmó por error, el panel de la reserva confirmada tiene **«Deshacer confirmación»**. Escribe el motivo: el alumno y la empresa lo reciben por correo. La reserva vuelve a estar **pendiente** y conserva la plaza, el tipo de contrato y los documentos. Las otras reservas del alumno que se cancelaron al confirmar **siguen canceladas**; si hace falta, se reservan de nuevo.

**Una reserva cancelada es definitiva**: ya no se puede modificar, pero conserva todo lo que tenía (tipo de contrato, tutor, anexo, firmas y motivo) y se puede abrir para consultarlo. Si más adelante se vuelve a reservar al mismo alumno en la misma empresa, se crea una **reserva nueva** que empieza desde cero; las dos aparecen enlazadas en «Intentos relacionados».

#### Reasignar a otra empresa

Pulsa **«Reasignar»**, elige la **«Nueva oferta»** (misma especialidad y convocatoria, con plazas libres), escribe el motivo y pulsa **«Reasignar»**.

- La reserva actual se cancela y se crea una **reserva pendiente nueva** en la otra empresa, **sin documentos heredados**: hay que repetir el proceso (tipo de contrato, anexo, firmas, validación y confirmación).
- La ventana pasa a mostrar la reserva nueva, con «Reasignada desde» en «Intentos relacionados». La antigua muestra «Reasignada a».
- Funciona también con reservas **confirmadas**.
- Una reserva solo se puede reasignar una vez: si hay que volver a cambiar, se reasigna la nueva.
- Si no hay otras ofertas con plazas, se indica y no se puede reasignar.

En **«Historial de documentos»** se pueden consultar las versiones anteriores que ya no están vigentes.

<a id="staff-documentos"></a>

### 5.7 Documentos: seguimiento

Menú **«Documentos»**, pestaña **«Seguimiento»**. Reúne **todos los documentos** del proceso: CV y Anexo DGA de los alumnos, convenio y Anexo XIV de las empresas, y anexos y calendarios de las reservas.

Arriba hay tres tarjetas con los totales según los filtros: **Documentos** (con la barra de completados), **Pendientes** y **Acción del centro**.

![Documentos, pestaña Seguimiento, con las tarjetas de totales, los filtros y la lista](manual/imagenes/documentos-seguimiento.png)
_Seguimiento de documentos._

**Filtros:** Buscar (alumno, empresa, DNI o CIF), Convocatoria, Documento, Estado y **Acción pendiente de** (Centro, Alumno, Empresa, «Alumno o empresa» —lo que espera a otros, no al centro— o Ninguna). Encima, las etiquetas de colores cuentan los documentos por estado y filtran la lista al pulsarlas; «por firmar» son los que esperan la firma del centro y «esperan la firma de otros», los del alumno o la empresa. **«Más filtros»** añade Alumno, Empresa, Especialidad y Contexto.

Cada documento dice a quién le toca: **«Te toca: validar»** (amarillo) o **«Esperando al alumno»** (azul). Debajo se ven el **Responsable** y el **Origen** (subido o generado y por quién). Los botones dependen del estado: **«Ver»**, **«Generar»**, **«Regenerar»**, **«Firmar»**, **«Validar»** y **«Rechazar»**. Si el documento pertenece a una reserva, **«Gestionar reserva»** abre su panel.

**Tarea habitual: revisar lo que espera al centro**

Cuando hay documentos esperando tu firma o tu validación, encima de la lista aparece una franja amarilla, por ejemplo «2 documentos esperan tu firma y 11 tu validación», con los botones **«Firmar N documentos»** y **«Revisar uno a uno»**. Un documento se firma antes de poder validarse, por eso firmar va primero. El botón **«Revisar uno a uno»** abre una ventana grande que los enseña **uno detrás de otro**, sin abrir cada uno por separado:

- A la izquierda se ve el **PDF**; a la derecha, de quién es (alumno o empresa, ciclo, convocatoria), cuándo se subió y sus firmas. En el móvil, el PDF se abre con «Abrir PDF».
- **«Validar»** lo valida y pasa al siguiente. **«Rechazar…»** abre el motivo, con motivos rápidos para no escribir siempre lo mismo («No se lee bien», «Falta una firma», «No es el documento que se pide», «Los datos no coinciden»); el motivo se puede completar a mano. **«Saltar por ahora»** lo deja para el final.
- Las **flechas** de arriba (o las teclas ← →) van al anterior o al siguiente sin decidir nada. La barra de debajo del título marca en verde los validados, en rojo los rechazados y en gris los que faltan; pulsa un trozo para ir a ese documento.
- **Teclas**: **V** valida, **R** abre el rechazo, **Ctrl + Intro** envía el rechazo. Si has pulsado dentro del PDF, haz clic en el lado derecho antes de usar las teclas.
- Cada decisión se puede **deshacer** desde su aviso, como en la lista (ver abajo).
- Al terminar, un resumen dice cuántos has validado, cuántos has rechazado y cuántos quedan sin decidir, con **«Revisar los que quedan»** si te has saltado alguno.

La ventana respeta los filtros de la lista: si has filtrado por ciclo o por empresa, solo revisa esos.

![Ventana Revisar documentos: el PDF a la izquierda y, a la derecha, los datos del documento y el motivo del rechazo con los motivos rápidos](manual/imagenes/documentos-revisar-uno-a-uno.png)
_«Revisar uno a uno»: el documento, sus datos y el rechazo con motivos rápidos. Arriba, las flechas y la barra de avance._

También puedes hacerlo fila a fila:

1. En **«Acción pendiente de»** elige **Centro** (o entra desde la tarjeta del Panel).
2. Abre cada documento con **«Ver»**, compruébalo y pulsa **«Validar»** o **«Rechazar»**.

**Validar y rechazar se pueden deshacer.** Vale para los documentos y también para rechazar una solicitud de alumno o de empresa o una petición de cambio de datos. Al pulsar «Validar» o confirmar un rechazo aparece arriba el aviso «Documento «…» validado correctamente» (o «rechazado») con el botón **«Deshacer»**, y en la fila se lee «Validado.». Mientras se ve el aviso, «Deshacer» lo deja como estaba y no se envía ningún correo. Los correos salen cuando el aviso desaparece (o si lo cierras, o cierras la página); si el servidor no lo admite (por ejemplo, porque faltan firmas), aparece entonces un aviso que lo explica.

**Si validaste por error** y el aviso ya no está, el documento validado tiene **«Retirar validación»**: vuelve a revisión con su archivo y sus firmas, y nadie tiene que subirlo ni firmarlo otra vez. No se puede retirar cuando algo ya depende de esa validación:

- un documento obligatorio de una reserva **ya confirmada**;
- el documento que validó la solicitud de la empresa, si la empresa **ya tiene reservas**.

En el primer caso, deshaz antes la confirmación de la reserva (ver «Deshacer una confirmación»).

Retirar una validación **siempre avisa por correo** a quien subió el documento: al alumno si es de su solicitud, y a la empresa si es suyo o de una reserva. Si al retirar la validación del convenio la empresa vuelve a estar pendiente, la tarjeta lo muestra, la empresa recibe en su lugar el correo de que su solicitud vuelve a revisión y la renovación del convenio, si la había, se vuelve a abrir. Los textos de estos correos se cambian en **Configuración › Correos**, como los demás.

![Seguimiento filtrado por Estado Pendiente de validar, con un CV y los botones Ver, Rechazar y Validar](manual/imagenes/documentos-pendientes-validar.png)
_Un documento pendiente de validar, con sus acciones._

<a id="plantillas"></a>

### 5.8 Plantillas de documentos

Pestaña **«Plantillas»** dentro de Documentos. Aquí están las plantillas **DOCX** con las que se generan el **Convenio**, el **Anexo II**, el **Anexo III** y el resto de [documentos generados](#tipos-documento). Cada una aparece como «Activa» o «Sin plantilla».

Despliega **«Campos que puede usar la plantilla»** para ver los datos que se rellenan solos, escritos tal como hay que ponerlos en el Word (por ejemplo `<<razonSocial>>` o `<<alumno>>`). Dependen de a qué pertenece el documento: todos los de empresa usan los mismos campos que el convenio; todos los de reserva, los mismos que los anexos.

**Dónde va cada firma.** Escribe en el Word, en el sitio de cada firma, `<<firmaEmpresa>>`, `<<firmaCentro>>`, `<<firmaAlumno>>` o `<<firmaTutorLegal>>` (tutor legal de un alumno menor). Al firmar, la imagen de la firma se coloca ahí. Si la plantilla activa no tiene el campo de alguien que firma ese documento, la tarjeta lo avisa y esa firma irá en una **hoja de firmas** al final del documento.

- Cualquier miembro del personal puede **descargar** la plantilla activa.
- 🔒 **Solo Administración** puede subirlas: selecciona un archivo **.docx** y pulsa **«Subir plantilla»** (o **«Reemplazar»** si ya hay una). Se guarda como versión nueva.

Sin plantilla activa, el documento correspondiente no se puede generar.

**Convenios que esperan plantilla.** Si no hay plantilla activa de **Convenio**, arriba aparece un aviso con el número de solicitudes de empresa de la convocatoria activa que esperan su convenio. Esas empresas ya han recibido el correo de confirmación, sin convenio, y en su portal ven «Convenio: en preparación por el centro».

Cuando hay plantilla activa y alguna solicitud de empresa sigue sin convenio, aparece el botón **«Generar convenios pendientes»**:

1. Púlsalo y confirma. Se generan uno a uno los convenios que faltan en la convocatoria activa; puede tardar unos minutos.
2. Cada empresa recibe por correo «Tu convenio está disponible», con el convenio adjunto, y lo ve en su portal.
3. Al terminar se indica cuántos se han generado. Si alguno ha fallado, aparece la lista con el motivo; esos se pueden generar después uno a uno desde [Documentos](#staff-documentos).

No se toca ningún convenio que ya exista (generado o subido por la empresa), ni los de solicitudes rechazadas. Lo pueden usar Administración y Coordinación.

![Pestaña Plantillas con el aviso de que no hay plantilla de Convenio; Convenio, Anexo II y Anexo III con a qué pertenecen, los campos que pueden usar y el botón Subir plantilla](manual/imagenes/plantillas.png)
_Plantillas vistas por Administración. En este ejemplo todavía no hay ninguna configurada, así que arriba aparece el aviso de que falta la plantilla de Convenio._

<a id="cuentas"></a>

### 5.9 Cuentas y contraseñas

- Las **cuentas de alumnos y empresas se crean solas** al enviar la solicitud pública. Las de **personal del centro** se crean en [Personal](#personal-centro).
- **Cualquier persona** con una cuenta activa puede recuperar su contraseña ella misma con un enlace por correo, desde **«¿Has olvidado tu contraseña?»** en la pantalla de acceso ([cómo](#recuperar)). Es la opción recomendada: nadie más llega a ver la contraseña.
- 🔒 **Solo Administración** puede, además, restablecer la contraseña de un **alumno** o de una **empresa** desde la pestaña **«Cuenta»** de su tarjeta, con **«Resetear contraseña»**. La de un administrador o un coordinador se restablece en [Personal](#personal-centro). Sirve cuando el correo no llega. La contraseña temporal se muestra **una sola vez y durante 2 minutos**: cópiala y comunícasela a la persona por un medio seguro. Al entrar tendrá que [cambiarla](#contrasena-temporal).
- Cada persona puede [cambiar su propia contraseña](#cambiar-contrasena).

<a id="baja"></a>

### 5.10 Dar de baja a un alumno o a una empresa — 🔒 Solo Administración

Sirve para **retirar del programa** a un alumno o a una empresa en una convocatoria: por ejemplo, un alumno que abandona el ciclo o una empresa que ya no puede acoger alumnos.

**Qué pasa al dar de baja**

1. La solicitud pasa a **«Dada de baja»**.
2. Su **cuenta del portal se desactiva**: no podrá entrar (si tenía la sesión abierta, se cierra en cuanto haga algo). En una empresa se desactivan todas sus cuentas.
3. **Todas sus reservas activas, pendientes y confirmadas, se cancelan** con el motivo de la baja. Las plazas quedan libres y se avisa por correo a la otra parte: a las empresas, si se da de baja un alumno; a los alumnos, si se da de baja una empresa.

**Cómo se hace**

1. Despliega la tarjeta del alumno (Alumnos) o de la empresa (Empresas) y abre la pestaña **«Cuenta»**.
2. Pulsa **«Dar de baja»**. La ventana muestra **qué reservas se cancelarán**; las confirmadas se marcan en rojo.
3. Escribe el **«Motivo de la baja»** (obligatorio) y pulsa **«Dar de baja»**.

El aviso final indica cuántas reservas se han cancelado. La baja se hace **entera o no se hace**: si algo falla, no cambia nada (ni la solicitud, ni la cuenta, ni las reservas) y aparece un aviso de error. Vuelve a intentarlo.

![Ventana Dar de baja al alumno con la reserva confirmada que se cancelará y el campo Motivo de la baja](manual/imagenes/dar-de-baja.png)
_Antes de confirmar, la ventana muestra las reservas que se van a cancelar._

**Reactivar**

En una solicitud dada de baja se ven la fecha, el motivo y el botón **«Reactivar»**. Al reactivar:

- la solicitud **vuelve al estado que tenía antes de la baja** (pendiente, validada o rechazada);
- la cuenta del portal se vuelve a activar;
- las **reservas canceladas no se recuperan**: si hace falta, hay que crearlas de nuevo.


Las solicitudes dadas de baja se encuentran con el filtro **«Solicitud: Dada de baja»** en Alumnos y en Empresas.

<a id="correos"></a>

### 5.11 Correos automáticos — 🔒 Solo Administración

Menú **«Correos»**. Aquí se edita el texto de todos los correos que la aplicación envía sola: confirmaciones de solicitud, validaciones y rechazos, convenios, documentos rechazados, reservas, reducción de plazas y recuperación de contraseña. También el **pie** con la firma, que se añade al final de todos. Coordinación no ve este menú.

La aplicación decide **cuándo** se envía cada correo y **a quién**; aquí cambias **qué dice** y **qué adjuntos lleva**.

**Editar un correo**

1. Elige el correo en la lista de la izquierda (en el móvil, en el desplegable **«Correo»**). Debajo de su nombre se ve a quién va y si está **Desactivado**.
2. Cambia el **Asunto** y el **Texto del correo**. Deja una línea en blanco para empezar otro párrafo.
3. Para poner un dato de la persona (nombre, empresa, ciclo…), coloca el cursor donde quieras y pulsa su botón en **«Variables»**. Se inserta algo como `{{alumno}}`, resaltado en color: al enviar se sustituye por el dato real. Pasa el ratón por un botón para ver qué contiene y un ejemplo.
4. Comprueba el resultado en **«Vista previa»**, con datos de ejemplo. En pantallas grandes está al lado; en las demás, pulsa **«Vista previa»** encima del editor.
5. Pulsa **«Guardar cambios»**. Desde ese momento se envía el texto nuevo.

**Reglas**

- Las variables con ***** son **obligatorias**: el correo no funciona sin ellas (por ejemplo, el enlace del correo de recuperar contraseña). Si falta alguna, su botón se ve en rojo.
- Algunas variables pueden venir vacías, como el **Motivo** de un rechazo. Su botón las inserta dentro de un **bloque opcional** (en color ámbar): `{{#motivo}}Motivo indicado por el centro: {{motivo}}{{/motivo}}`. Lo que hay entre `{{#motivo}}` y `{{/motivo}}` solo aparece si hay motivo.
- **Negrita**: selecciona el texto y pulsa **«Negrita»** (queda entre `**`). **Enlace**: pulsa **«Enlace»** y cambia `https://` por la dirección.
- Si escribes una variable que no existe en ese correo o te dejas un bloque sin cerrar, aparece en rojo y la lista **«Hay que corregir esto antes de guardar»** explica qué falla. Mientras haya errores no se puede guardar.
- Pulsa **«Cómo se escribe»** para ver estas reglas en la propia página.

**Desactivar un correo**

Con el interruptor **«Activo»** puedes dejar de enviar un correo (y guardar). Mientras esté desactivado no se envía a nadie. El correo de **recuperar contraseña** y el **pie** no se pueden desactivar.

**Adjuntos**

Debajo del texto, el apartado **«Adjuntos»** muestra los archivos que salen con el correo. En la lista de correos, los que llevan adjuntos tienen un clip 📎.

- **Documento del correo**: «Solicitud recibida», «Convenio disponible» y «Convenio nuevo» llevan siempre **el convenio** de esa empresa. Aparece fijo y no se puede quitar. Si todavía no se ha generado, el correo se envía igualmente, sin él; la variable **«Convenio adjunto»** sirve para que el texto lo diga.
- **PDF propios** («Añadir un PDF»): el mismo archivo para todos, por ejemplo una guía. Solo PDF, hasta 5 MB y 5 por correo. Con el botón de descarga puedes comprobar cuál es; con la papelera lo quitas.
- Añadir o quitar un PDF **se guarda al momento**, como una versión nueva del historial.
- La **vista previa** muestra los adjuntos que llevaría el correo. La **prueba** incluye los PDF subidos, pero no el convenio, porque solo se genera para una solicitud real.

**Probar antes de guardar**

**«Enviarme una prueba»** te manda el texto que estás editando, con datos de ejemplo, a tu propio correo, con el asunto empezado por «[Prueba]». No se envía a ningún alumno ni empresa.

**Historial**

Cada vez que se guarda queda una versión nueva. Pulsa **«Historial»** (junto a la versión, debajo del nombre del correo) para ver quién cambió qué y cuándo, abrir cualquier versión y **«Restaurar»**la. La **versión 1** es el texto original. Restaurar crea una versión nueva con ese texto: no se borra nada. Restaurar solo recupera el texto: los adjuntos se quedan como están.

Si otra persona guarda el mismo correo mientras lo editas, al guardar se avisa y puedes **«Cargar su versión»** antes de seguir, para no pisar sus cambios.

<a id="envios-correo"></a>

**Envíos de correo**

Pestaña **Configuración › Envíos**. Lista cada correo automático que ha enviado el portal, del más reciente al más antiguo: qué correo, a quién, con qué asunto, cuándo y qué pasó.

| Estado | Qué significa |
| --- | --- |
| Enviado | El servidor de correo lo aceptó. |
| Reintentando | Falló por un problema pasajero (sin conexión, servidor ocupado). Se vuelve a intentar solo al minuto, a los 10 minutos y a la hora; se ve cuándo será el próximo intento. |
| Fallido | El servidor lo rechazó (por ejemplo, la dirección no existe) o fallaron todos los intentos. Debajo aparece el motivo. |
| No enviado | No había dirección de correo, o el correo no está configurado en el servidor. |
| Simulado | El servidor está en modo de registro (pruebas): el correo no sale. |

Se puede filtrar por **destinatario**, **estado**, **correo** y **fechas**.

**«Ver correo»** abre el correo tal como le llegó a la persona: asunto, fecha, adjuntos y el texto completo. Los correos enviados antes de esta versión se muestran con el texto actual de la plantilla (la ventana lo indica), porque entonces no se guardaba una copia. El de restablecer la contraseña nunca se guarda, porque su enlace es personal.

Para mandar otra vez uno **fallido**, pulsa **«Reenviar»**. Se compone de nuevo con el texto actual del correo y los documentos de ahora. Si la dirección estaba mal escrita, corrígela en la ventana antes de pulsar **«Reenviar»**: solo cambia ese envío, no los datos del alumno o la empresa. El reenvío aparece como una fila nueva; la fallida queda marcada «ya se reenvió».

El correo para **restablecer la contraseña** no se puede reenviar (su enlace es secreto y caduca): la persona puede pedir otro desde «¿Has olvidado tu contraseña?».

Arriba de la lista está el mismo resumen que en el Panel. Los envíos se guardan **12 meses** y después se borran solos.

---

<a id="tipos-documento"></a>

### 5.12 Documentos que pide el centro — 🔒 Solo Administración

**Configuración › Documentos** muestra los documentos que se piden en cada **solicitud de alumno**, **solicitud de empresa** y **reserva**: quién los firma, si son obligatorios y con qué versión de plantilla se generan. Si a alguno le falta la plantilla, se avisa arriba con un enlace para subirla.

Cada documento forma parte de un paso del proceso (el CV y el Anexo DGA de la solicitud, el convenio de la empresa, el Anexo II o III y el calendario de cada reserva), así que aquí solo se consultan: no se añaden ni se editan. Lo que sí se puede cambiar es su **plantilla**, en [Documentos › Plantillas](#plantillas).

<a id="firma-centro"></a>

### 5.13 Firma del centro — 🔒 Solo Administración

**Configuración › Firma del centro** guarda la imagen con **la firma y el sello** del centro. Es una sola para todo el personal: se coloca en los documentos cuando un administrador o un coordinador pulsa «Firmar» (el registro guarda quién lo hizo). Mientras no haya imagen, el personal no puede firmar.

1. Escanea o fotografía la firma y el sello juntos, como quedan en papel, y recorta la imagen lo más ajustada posible.
2. Pulsa **«Seleccionar imagen (PNG o JPG)»** y elígela.
3. Deja marcado **«Quitar el fondo blanco»** si es una foto o un escaneado: así el texto del documento se ve a través, como con un sello de verdad.
4. Pulsa **«Guardar firma del centro»** (si ya había una, **«Sustituir firma del centro»**).

Los documentos ya firmados conservan la imagen con la que se firmaron.

![Configuración › Firma del centro: a la izquierda la firma actual con el sello; a la derecha el formulario para sustituir la imagen](manual/imagenes/firma-centro.png)
_La firma del centro guardada (imagen de ejemplo) y el formulario para cambiarla._

<a id="ciclos"></a>

### 5.14 Ciclos — 🔒 Solo Administración

**Configuración › Ciclos** muestra los ciclos que ofrece el centro, cada uno con su **código**, su **turno** (diurno o vespertino) y cuántas solicitudes, ofertas y alumnos lo usan. Los ciclos **activos** son los que aparecen en las solicitudes de alumnos y empresas: sin ningún ciclo activo, nadie puede presentar una solicitud.

**Añadir un ciclo**

1. Pulsa **«Nuevo ciclo»**.
2. Escribe el **código** (por ejemplo «DAM»; se guarda en mayúsculas) y el **nombre** completo.
3. Elige el **turno**. Un mismo código puede existir una vez en cada turno.
4. Pulsa **«Añadir ciclo»**.

**Editar.** El nombre se puede cambiar siempre. El código y el turno solo mientras nadie use el ciclo: en cuanto tiene una solicitud, una oferta o un alumno, quedan fijos.

**Desactivar y activar.** Un ciclo no se borra. **«Desactivar»** lo quita de las solicitudes nuevas; las solicitudes, ofertas y reservas que ya lo usan no cambian. **«Activar»** lo vuelve a ofrecer.

<a id="coordinador"></a>

## 6. Manual del coordinador

El perfil de Coordinación hace **el mismo trabajo diario** que Administración: todo lo descrito en el [capítulo 5](#administrador) le sirve, salvo las tareas marcadas con 🔒.

| Tarea | Administración | Coordinación |
| --- | :---: | :---: |
| Panel, Alumnos, Empresas, Reservas y Documentos | ✅ | ✅ |
| Validar y rechazar documentos y solicitudes; reabrir solicitudes | ✅ | ✅ |
| Gestionar reservas: tipo de contrato, firmas, confirmar, cancelar, reasignar | ✅ | ✅ |
| Editar datos de empresas, aprobar o rechazar cambios, cambiar plazas | ✅ | ✅ |
| **Editar datos de alumnos y resolver sus peticiones de corrección** | ✅ | ❌ |
| Rechazar y reabrir solicitudes de empresa | ✅ | ✅ |
| Elegir la convocatoria en el Panel y en los filtros de las listas | ✅ | ✅ |
| Firmar documentos como centro | ✅ | ✅ |
| **Configuración**: convocatorias, ciclos, personal del centro, correos automáticos, tipos de documento y firma del centro | ✅ | ❌ |
| Consultar y descargar plantillas | ✅ | ✅ |
| **Subir o reemplazar plantillas** | ✅ | ❌ |
| **Restablecer contraseñas de empresas y alumnos** | ✅ | ❌ |
| **Dar de baja y reactivar alumnos y empresas** | ✅ | ❌ |

En la práctica, el coordinador:

- No tiene el menú **«Configuración»**. La convocatoria se elige en el selector del **Panel** y en el filtro «Convocatoria» de cada lista. Si abre una dirección de Configuración, ve la página «No tienes acceso a esta sección».
- Sí firma como centro: se inserta la firma que Administración guardó en **Configuración › Firma del centro**.
- En **Documentos › Plantillas** no tiene el botón «Subir plantilla».
- En la pestaña **«Cuenta»** de alumnos y empresas ve el usuario y el estado de la cuenta, pero no los botones «Resetear contraseña» ni «Dar de baja».
- En **Alumnos** no tiene el lápiz de edición ni el recuadro de las peticiones de corrección (sí ve la etiqueta «Cambios pendientes»).

Si necesitas una de estas acciones, pídesela a Administración.

![Documentos › Plantillas visto por Coordinación: cada plantilla con sus campos y el aviso de que solo un administrador puede subirlas](manual/imagenes/plantillas-coordinador.png)
_Plantillas vistas por Coordinación: se consultan y descargan, pero no se suben._

---

<a id="empresa"></a>

## 7. Manual de empresa

Este capítulo es para las empresas que ya han enviado su solicitud. Si todavía no lo habéis hecho, empezad por la [solicitud de empresa](#solicitud-empresa).

<a id="portal-empresa"></a>

### 7.1 El portal de la empresa

Entrad con el **CIF** y vuestra contraseña. Se abre **«Mi empresa»**:

- Arriba, el nombre de la empresa, el CIF y la convocatoria.
- **«Tus próximos pasos»**: arriba, lo siguiente que tenéis que hacer (por ejemplo «Subid el Anexo XIV.») con su botón. Debajo, una línea con los pasos del proceso (solicitud validada, alumnos reservados, anexos firmados, plazas confirmadas) y el resto de avisos: punto amarillo si os toca a vosotros, azul si se espera a otra persona.
- Cuatro pestañas: **«Datos de la empresa»**, **«Tutores»**, **«Reservas»** y **«Documentos»**. Los números junto a las pestañas indican reservas activas o documentos pendientes.

![Portal de la empresa con el bloque Tus próximos pasos y las pestañas](manual/imagenes/portal-empresa.png)
_Portal de la empresa._

**Estado de vuestra solicitud.** «Tus próximos pasos» os dice en qué punto estáis:

| Aviso | Qué significa |
| --- | --- |
| «El centro validará vuestra solicitud cuando el convenio esté firmado.» | Pendiente: firmad y subid el convenio. Todavía no podéis reservar. |
| «Vuestra solicitud está validada: ya podéis reservar alumnos.» | Validada. |
| «Vuestra solicitud ha sido rechazada.» | Se muestra el motivo. Contactad con el centro. |
| «Participad en la convocatoria…» | Vuestra última solicitud es de una convocatoria anterior ([qué hacer](#empresa-reaplicar)). |

<a id="empresa-datos"></a>

### 7.2 Datos de la empresa y solicitud de cambios

En **«Datos de la empresa»** están los **datos vigentes** (los aprobados): coordinador principal, datos de la empresa, responsable legal, puesto de trabajo, ciclos y transportes.

![Pestaña Datos de la empresa con los datos vigentes, el botón Editar datos y los ciclos solicitados](manual/imagenes/portal-empresa-datos.png)
_Pestaña «Datos de la empresa»._

Los cambios de datos **los revisa el centro antes de aplicarse**:

1. Pulsa **«Editar datos»**. Se abre la [ventana de edición](#botones), marcada «Se envía al centro para revisión».
2. Cambia lo necesario (los botones de arriba llevan a cada sección) y pulsa **«Enviar para revisión»**, abajo a la derecha.
3. Aparece el recuadro **«Cambios enviados para revisión»** con lo que has pedido. Mientras tanto, se siguen mostrando los datos aprobados.
4. Si quieres corregir la propuesta, pulsa **«Modificar solicitud pendiente»** y luego **«Actualizar solicitud de cambios»**.

![Ventana Editar datos abierta por la empresa, con el aviso de que se envía al centro para revisión y el botón Enviar para revisión](manual/imagenes/portal-empresa-editar.png)
_La empresa propone cambios; el centro los revisa antes de aplicarlos._

Si el centro la rechaza, verás **«Solicitud de cambios rechazada»** con el motivo.

- El **CIF no se puede cambiar**: es el identificador de acceso.
- Solo se pueden pedir cambios sobre la convocatoria activa.
- Para corregir los datos del **coordinador principal** se usa también «Editar datos». Para que **otra persona** sea el coordinador principal, hacedla tutor y pulsad «Hacer coordinador principal» en «Tutores».

<a id="empresa-plazas"></a>

### 7.3 Ciclos y plazas

En **«Ciclos y plazas solicitados»** cada ciclo es una fila con sus plazas y cuántas están **Ocupadas**, **Confirmadas** y **Disponibles**. Solo se cambian en la convocatoria activa, y como máximo hasta 20 plazas por ciclo.

- **Cambiar el número de plazas**: pulsa el lápiz de la fila, escribe el número y pulsa ✓ (o Enter). La X cancela.
- **Añadir un ciclo**: pulsa **«+ Añadir ciclo»** arriba, elige el ciclo, indica las plazas y pulsa ✓.
- **Quitar un ciclo**: pon sus plazas a **0**. La pantalla lo avisa antes de guardar. Tiene que quedar al menos un ciclo.

**Antes de que el centro valide vuestra solicitud**, todo se aplica al momento.

**Cuando ya está validada:**

- **Bajar plazas** (o quitar un ciclo) se sigue aplicando al momento.
- **Subir plazas** o **añadir un ciclo** se envía al centro como petición: el lápiz y «+ Añadir ciclo» funcionan igual, pero el botón ✓ dice «Pedir al centro». La fila muestra **«Pedidas N · pendiente del centro»**, y un ciclo nuevo aparece como **«Ciclo nuevo · pendiente del centro»**. Con la X de la fila retiráis la petición. Mientras tanto seguís con las plazas de ahora.
- La petición viaja junto con vuestros cambios de datos, si los hay, y el centro la aprueba o la rechaza con un motivo.

**El convenio cubre los ciclos que pedís.** Si añadís un ciclo o quitáis uno y ya tenéis convenio, hará falta firmar **uno nuevo** que lo refleje (os llega un aviso y lo encontraréis en «Mis documentos»). Cambiar solo el número de plazas no afecta al convenio.

Al reducir plazas:

- No se puede bajar por debajo de los alumnos **confirmados**. Para eso hay que hablar con el centro.
- Si bajas por debajo de las reservas **pendientes**, la aplicación te pide **elegir qué reservas cancelar** («Elegir reservas a cancelar» → «Reducir plazas»). Esos alumnos reciben un aviso.

<a id="empresa-tutores"></a>

### 7.4 Tutores

En la pestaña **«Tutores»** gestionáis a las personas que tutelan a los alumnos en la empresa.

- **Añadir**: pulsa **«Añadir tutor»**. En la ventana, rellena nombre, email, teléfono y DNI/NIE (obligatorios: el DNI sale en el Anexo II) y, si queréis, el cargo; pulsa **«Añadir tutor»**. Si algo falta o está mal escrito, el aviso sale debajo de ese campo.
- **Modificar**: pulsa **«Editar»** en el tutor: se abre la misma ventana con sus datos. **«Guardar cambios»** se activa en cuanto cambiáis algo.
- **Dar de baja**: pulsa **«Desactivar»**. El tutor deja de estar disponible, pero sigue apareciendo en las reservas antiguas. No se puede mientras tenga alumnos asignados este curso: asígnales antes otro tutor. **«Reactivar»** lo vuelve a dar de alta.
- No puede haber dos tutores con el mismo email.

El **coordinador principal** aparece marcado y no se edita aquí: sus datos se cambian con «Editar datos» en «Datos de la empresa», y el centro revisa el cambio. El acceso al portal sigue siendo con el CIF.

Para que **otro tutor sea el coordinador principal**, pulsa «Hacer coordinador principal» en su tarjeta (tiene que estar activo y tener email y DNI/NIE). La petición va al centro junto con vuestros otros cambios pendientes; mientras la revisa, la tarjeta muestra «Coordinador principal: pendiente del centro». Cuando la aprueba, esa persona recibe los avisos del portal y su nombre aparece en la cuenta; el anterior sigue como tutor normal y ya podéis editarlo o desactivarlo.

![Pestaña Tutores con dos tutores: el coordinador principal con su etiqueta y otro tutor con los botones Editar, Desactivar y Hacer coordinador principal](manual/imagenes/portal-empresa-tutores.png)
_Pestaña «Tutores». Los datos del coordinador principal se cambian en «Datos de la empresa»._

<a id="empresa-reservar"></a>

### 7.5 Alumnos disponibles y reservas

**Requisito:** vuestra solicitud tiene que estar **validada**. Si no lo está, la página «Alumnos disponibles» os explica por qué no podéis reservar todavía.

**Reservar a un alumno**

1. En el menú, pulsa **«Alumnos disponibles»**. Aparecen los alumnos validados de vuestros ciclos en la convocatoria activa. Podéis buscar por nombre o DNI/NIE y filtrar por especialidad.
2. Despliega la tarjeta para ver los datos de contacto, la movilidad y el CV.
3. Pulsa **«Reservar alumno»**.
4. En la ventana que se abre, elige el **«Tipo de contrato»** y pulsa **«Reservar»**. El tipo decide el anexo: **Beca → Anexo III**; contrato de formación en alternancia u otro → **Anexo II**. La ventana indica cuál corresponde antes de confirmar. Si eliges **«Otro»**, escribe qué contrato es: aparecerá en la reserva y en el Anexo II.

![Alumnos disponibles con el aviso de que la reserva no es definitiva y el botón Reservar alumno](manual/imagenes/alumnos-disponibles.png)
_Alumnos disponibles para la empresa._

> **Una reserva no es definitiva** hasta que el centro la confirma, con el Anexo II o III firmado y validado. Hasta entonces, otras empresas también pueden reservar al mismo alumno.

En lugar de «Reservar alumno» puedes ver:

- **«Cancelar reserva»**: ya lo habéis reservado vosotros.
- **«Sin plazas disponibles»**: no os quedan plazas libres en ese ciclo ([qué hacer](#faq-plazas)).
- **«Plaza confirmada en otra empresa»**: el alumno ya tiene plaza definitiva.

**Gestionar vuestras reservas**

En la pestaña **«Reservas»** del portal aparecen todas, con su estado. Pulsa **«Ver y gestionar»** para abrir el panel de la reserva, donde podéis:

- subir y firmar el **Anexo II o III** y el **Calendario** ([cómo](#empresa-documentos));
- elegir el **«Tutor de empresa»**;
- **cancelar** la reserva mientras esté pendiente («Cancelar reserva», con un motivo). Una reserva cancelada ya no se puede cambiar; si volvéis a reservar al mismo alumno, se crea una reserva nueva.

Lo que **solo hace el centro**: cambiar el tipo de contrato después de reservar, validar el anexo, confirmar la reserva, cancelar una reserva ya confirmada y reasignar al alumno.

![Pestaña Reservas del portal de la empresa](manual/imagenes/portal-empresa-reservas.png)
_Pestaña «Reservas». Las canceladas se muestran con su motivo y el botón «Ver detalle»._

<a id="empresa-documentos"></a>

### 7.6 Documentos y firmas

En la pestaña **«Documentos»** están arriba los **documentos de la empresa** (Convenio y Anexo XIV) y debajo **los de cada alumno** reservado (Anexo II o III y Calendario), un grupo por alumno. Cada grupo dice si os toca algo («1 os toca»), si está «Al día» o cuántos están completados; los grupos con algo pendiente aparecen primero y abiertos. Los botones **«Todos»**, **«Os toca»**, **«En espera»** y **«Completados»** filtran la lista y, con más de cinco alumnos, aparece un buscador por nombre. Los mismos documentos de cada reserva están también en su panel.

![Pestaña Documentos de la empresa con el Anexo XIV pendiente de subir, el Convenio validado y, debajo, el Calendario de un alumno reservado](manual/imagenes/portal-empresa-documentos.png)
_Documentos de la empresa. Cada uno indica quién tiene que actuar: aquí la empresa tiene que subir el Anexo XIV y el Calendario de un alumno. Si el centro todavía no lo ha generado, en su lugar aparece «Convenio: en preparación por el centro», sin opción de subirlo._

**Subir un documento firmado**

1. Si el documento ya existe, ábrelo con **«Ver documento»** y usa **«Descargar»** para guardarlo.
2. Fírmalo y guárdalo en **PDF** (máximo 10 MB).
3. Pulsa **«Seleccionar PDF de…»**, elige el archivo y pulsa **«Subir»** (o **«Reemplazar»** si ya había uno).

Al subir un documento que lleva vuestra firma, **declaráis que el archivo está firmado por la empresa**. El centro lo revisa después.

| Documento | Qué hacer |
| --- | --- |
| **Convenio** | Lo genera el centro y os llega por correo y al portal. Mientras tanto aparece como «Convenio: en preparación por el centro» y todavía no hay nada que subir. Cuando esté, descargadlo, firmadlo y subidlo. Cuando el centro lo valida, vuestra solicitud queda validada. |
| **Anexo XIV** | Subidlo firmado. El centro lo revisa. |
| **Anexo II o III** (en cada reserva) | Aparece cuando el centro indica el tipo de contrato. Si el centro lo ha generado, descargadlo, firmadlo y subidlo; también podéis subirlo vosotros. Después firman el alumno y el centro. |
| **Calendario** (en cada reserva) | Subidlo y firmadlo. Firman los tres. |

**Firmar en la aplicación.** Cuando un documento ya está subido y solo falta vuestra firma, aparece el botón **«Firmar»**. Al pulsarlo queda registrada la firma de la empresa.

**Si el centro rechaza un documento**, veréis el estado **Rechazado** con el **Motivo**. Corregidlo y subid el archivo nuevo con «Reemplazar». Ver [«Documentos rechazados o ya validados»](#faq-documentos).

<a id="empresa-reaplicar"></a>

### 7.7 Participar en una nueva convocatoria

Si vuestra empresa ya participó en una convocatoria anterior, **no tenéis que registraros otra vez**:

1. Entrad en el portal con el **CIF**.
2. Veréis el aviso «Tu empresa todavía no participa en la convocatoria…» y, al final de «Datos de la empresa», el bloque **«Participar en la nueva convocatoria»**. Desplegadlo.
3. Revisad los datos del **coordinador principal**, la **descripción del puesto**, los **ciclos y plazas** y los **transportes**. Vienen rellenados con vuestra última solicitud.
4. Pulsad **«Enviar reaplicación»**.

La nueva solicitud queda **pendiente** hasta que el centro la valida. Este bloque solo aparece cuando hay una convocatoria abierta en la que todavía no participáis.

**El convenio.** Mientras pidáis **los mismos ciclos** que cubre vuestro convenio validado, sigue vigente: no hay que firmar otro (el formulario lo indica en verde). Si cambiáis los ciclos, el formulario avisa de que **tendréis que firmar un convenio nuevo**; lo recibiréis por correo y en «Documentos». Lo mismo pasa si durante el curso añadís un ciclo, o si el centro sustituye el convenio: en «Pendientes» aparece «Tenéis que firmar un convenio nuevo» con el motivo. Vuestra solicitud sigue validada mientras tanto.

---

<a id="alumno"></a>

## 8. Manual del alumno

Si todavía no has presentado tu candidatura, empieza por la [solicitud de alumno](#solicitud-alumno).

<a id="portal-alumno"></a>

### 8.1 El portal del alumno

Entra con tu **DNI/NIE** y tu contraseña. Se abre **«Mi proceso Dual»**:

- **«Tus próximos pasos»**: arriba, lo siguiente que tienes que hacer, con su botón. Debajo, cómo va tu proceso (solicitud enviada, validada, reserva de una empresa, anexo firmado, plaza confirmada) y el resto de avisos: punto amarillo si te toca a ti, azul si se espera a otra persona. Lo ya hecho se agrupa en «Hecho».
- Tres pestañas: **«Mi solicitud»**, **«Mis reservas»** y **«Mis documentos»**.

![Portal del alumno con Tus próximos pasos y la pestaña Mi solicitud](manual/imagenes/portal-alumno.png)
_Portal del alumno. En este ejemplo de prueba, la alumna tiene que firmar el Anexo II de la empresa que la ha reservado._

**¿En qué punto está mi solicitud?**

| Aviso | Qué significa |
| --- | --- |
| «El centro está revisando tu solicitud.» | Pendiente de revisión. Te avisarán por correo. |
| «Tu solicitud está validada.» | Las empresas ya pueden reservarte. |
| «Tu solicitud ha sido rechazada.» | Se muestra el motivo. Ponte en contacto con el centro. |
| «Tienes una reserva pendiente de confirmación.» | Una empresa te ha reservado, pero todavía no es definitivo. |
| «Tu plaza en … está confirmada.» | Ya tienes plaza definitiva. |

En **«Mi solicitud»** ves tus datos (nombre, DNI/NIE, especialidad, convocatoria y fecha) y el estado. Debajo está el bloque **«Mis datos»**, desde el que puedes [pedir que se corrija algún dato](#alumno-datos).

![Portal del alumno en un móvil](manual/imagenes/portal-alumno-movil.png)
_El portal también se puede usar desde el móvil._

<a id="alumno-documentos"></a>

### 8.2 Mis documentos

En **«Mis documentos»** están, arriba, los de **tu solicitud** (tu **CV** y tu **Anexo DGA**) y, debajo, un grupo por cada **empresa que te ha reservado** (el anexo y el calendario). Cada grupo dice si está **al día** o cuántos documentos **te tocan**, y lo que te toca hacer sale primero.

![Pestaña Mis documentos con el CV y el Anexo DGA validados y, debajo, el Anexo II por firmar y el Calendario de la empresa](manual/imagenes/portal-alumno-documentos.png)
_Tus documentos de solicitud y, debajo, los de cada empresa que te ha reservado._

**Subir o sustituir un documento**

1. Pulsa **«Seleccionar PDF de…»** y elige el archivo (solo **PDF**, máximo 10 MB).
2. Pulsa **«Subir»** (o **«Reemplazar»** si ya había uno).

Puedes sustituir un documento mientras está **pendiente de validar** o si ha sido **rechazado**. Una vez **validado**, ya no se puede cambiar ([por qué](#faq-documentos)).

**Si te rechazan un documento**, verás el estado **Rechazado** y el **Motivo**. Corrige lo que se indica y sube el archivo nuevo con «Reemplazar». Recibirás un aviso por correo cuando el centro rechace un documento.

<a id="alumno-reservas"></a>

### 8.3 Mis reservas y firma del anexo

En **«Mis reservas»** aparecen las empresas que te han reservado, cada una en su tarjeta con su estado, tu tutor de empresa (pulsa su email o su teléfono para escribirle o llamarle) y lo que falta. **Tú no eliges empresa**: las empresas eligen candidatos y aquí aparecen sus reservas.

![Pestaña Mis reservas con el historial de reservas canceladas](manual/imagenes/portal-alumno-reservas.png)
_«Mis reservas». Las reservas que ya no están activas se agrupan en «Historial»._

| Estado | Qué significa para ti |
| --- | --- |
| **Reserva pendiente** | Una empresa te ha reservado. **Esta reserva no es la plaza definitiva**: hace falta el anexo firmado y validado, y la confirmación del centro. Puedes tener varias a la vez. |
| **Plaza confirmada** | Es tu plaza definitiva. Tus otras reservas pendientes se cancelan solas. |
| **Reserva cancelada** | Ya no está activa. Si no tienes plaza confirmada, tu solicitud sigue abierta para otras empresas. |

**Firmar el Anexo II o III**

Cuando el anexo de una reserva está listo, en «Tus próximos pasos» aparece «Firma el Anexo… de [empresa].» con el botón **«Firmar el Anexo…»**, que abre el documento para revisarlo y firmarlo. También puedes hacerlo desde la reserva:

1. Pulsa **«Abrir reserva»** (o, en «Mis reservas», **«Ver detalle y documentos»**).
2. En **«Documentos de la reserva»**, abre el anexo con **«Ver documento»** y léelo.
3. Pulsa **«Firmar»**. Aparecerá «Firma registrada.»

El **Calendario** se firma igual, con «Firmar». En el panel también ves el tutor que te ha asignado la empresa.

<a id="alumno-datos"></a>

### 8.4 Corregir datos personales

Si algún dato tuyo es incorrecto (teléfono, domicilio, email, ciclo…), puedes **pedir que se corrija** desde el portal. **Tus datos no cambian hasta que el centro revisa la petición.**

1. En **«Mi solicitud»**, en el bloque **«Mis datos»**, pulsa **«Solicitar corrección»**.
2. Se abre la [ventana de edición](#botones) con tus datos, marcada «Se envía al centro para revisión». Cambia **solo** lo que esté mal.
3. Pulsa **«Enviar para revisión»**. Verás el aviso «Hemos recibido tu petición. El centro la revisará.»

Mientras está pendiente, aparece el recuadro **«Corrección enviada para revisión»** con la tabla de lo que has pedido. Si te has equivocado, pulsa **«Cambiar mi corrección»**, cambia lo necesario y pulsa **«Actualizar petición»**: la nueva sustituye a la anterior.

Cuando el centro la revisa, te llega un correo. Si la aprueba, tus datos ya aparecen corregidos. Si la rechaza, verás **«Petición de corrección rechazada»** con el motivo.

- El **DNI/NIE no se puede cambiar**: es tu usuario. Si está mal, habla con el centro.
- Solo puedes pedir correcciones en la **convocatoria activa**.
- Un cambio de **ciclo** no se puede aplicar mientras tengas reservas pendientes o confirmadas.
- Si es un error en tu CV o en el Anexo DGA y el documento todavía no está validado, no hace falta pedir nada: puedes [sustituirlo tú](#alumno-documentos).

![Bloque Mis datos del portal del alumno con el recuadro Corrección enviada para revisión y la tabla de cambios](manual/imagenes/portal-alumno-correccion.png)
_Una petición de corrección pendiente en el portal del alumno._

---

<a id="situaciones-especiales"></a>

## 9. Situaciones especiales y preguntas frecuentes

<a id="faq-errores"></a>

### Pantallas de aviso: página inexistente, sin acceso, error o sin conexión

| Lo que ves | Qué significa | Qué hacer |
| --- | --- | --- |
| **404 · «Esta página no existe»** | El enlace está mal escrito o es antiguo. | Pulsa «Ir a mi inicio» («Ir al inicio» si no has entrado) o «Volver». Si venía en un correo, cópialo entero. |
| **403 · «No tienes acceso a esta sección»** | Has entrado con un perfil que no puede ver esa página (por ejemplo, una empresa abriendo un enlace del personal). | «Ir a mi inicio». Si crees que deberías verla, escribe al centro desde Ayuda con la dirección. |
| **«No se ha podido mostrar esta página»** | Un error inesperado en esa página. El menú sigue funcionando. | «Reintentar» o «Volver a cargar». Si se repite, avisa al centro con la **referencia del error** que aparece debajo: el botón «Copiar» la copia para pegarla en el mensaje. |
| Barra amarilla **«Sin conexión a internet»** o **«El servidor no responde»** | Se ha cortado la conexión o el servidor no contesta. | Nada: lo que estás haciendo no se pierde y la aplicación vuelve a probar sola. Si no quieres esperar, pulsa «Reintentar ahora». Al recuperarse, la barra se pone verde («Conexión recuperada»). |
| **503 · «El servicio no está disponible ahora mismo»** | La aplicación se está reiniciando o actualizando. | Nada: la página se recarga sola cuando el portal vuelve. También puedes pulsar «Volver a intentarlo». Si dura más de media hora, avisa en secretaría. |

<a id="faq-alumno-existente"></a>

### Ya tengo cuenta de otro curso y quiero presentarme de nuevo (alumnos)

Usa el mismo formulario de [solicitud de alumno](#solicitud-alumno). La diferencia está en el paso **«Cuenta»**: **escribe tu contraseña actual del portal**, no una nueva.

- Si la contraseña no coincide, aparece: «No se ha podido verificar tu identidad con este DNI/NIE. Si ya tienes cuenta en el portal, escribe en «Contraseña» tu contraseña actual. Si no la tienes o no la recuerdas, contacta con el centro.» Así se evita que otra persona pueda presentar una solicitud con tu DNI.
- Al enviar con la contraseña correcta, tus datos se actualizan con los del formulario y sigues entrando con la misma contraseña.
- Los intentos fallidos cuentan igual que en el inicio de sesión: tras varios fallos tendrás que esperar unos minutos.
- Si tu cuenta está desactivada, no podrás presentar la solicitud hasta que el centro la reactive.
- Si el centro ya tenía tus datos pero **nunca habías tenido cuenta**, el formulario no puede comprobar que eres tú: verás el mismo mensaje y no se guardará nada. **Ponte en contacto con el centro** para presentar la solicitud.

### Ya presenté la solicitud en esta convocatoria

Solo se admite **una solicitud por convocatoria**.

- **Alumnos**: verás «Ya tienes una solicitud registrada para la convocatoria activa. Si necesitas corregir documentación, contacta con el centro.» Entra en el portal y sustituye ahí los documentos si todavía no están validados.
- **Empresas**: el formulario público indica «Esta empresa ya está registrada. Inicia sesión con el CIF para gestionar su participación.» Desde el portal, si ya tenéis solicitud en la convocatoria activa, aparece «Ya existe una solicitud para la convocatoria activa.»

### Somos una empresa que ya participó otros años

No uséis el formulario público: el CIF ya está registrado. Entrad en el portal y usad [«Participar en la nueva convocatoria»](#empresa-reaplicar). Todo el historial queda en la misma cuenta.

### No puedo presentar la solicitud: el plazo está cerrado

Las solicitudes solo se admiten mientras hay una **convocatoria activa**, y eso depende de sus fechas. Con el plazo cerrado el formulario no se muestra y se indica cuándo empieza la próxima. Si ya participas, puedes entrar en el portal para consultar tu situación. Fuera de la convocatoria activa tampoco se pueden pedir cambios o correcciones de datos ni cambiar plazas.

<a id="faq-documentos"></a>

### Documentos rechazados o ya validados

| Situación | ¿Se puede subir otro? | Qué hacer |
| --- | --- | --- |
| Sin archivo | Sí: «Subir» | Sube el PDF. |
| Pendiente de validar | Sí: «Reemplazar» | Si te has equivocado, sustitúyelo. Las firmas registradas sobre el archivo anterior se pierden: si alguien ya había firmado, la aplicación te dice quién y pregunta antes. |
| **Rechazado** | Sí: «Reemplazar» | Lee el **Motivo**, corrige y sube el nuevo. Un documento rechazado no se puede firmar ni validar hasta que se sustituya. |
| **Validado** | **No** (salvo el Calendario) | Ya está revisado y aceptado. Si hay que corregir algo, habla con el centro. |

**¿Por qué no puedo cambiar un documento validado?** Porque el centro ya lo ha dado por bueno y otras partes del proceso dependen de él. Para cambiarlo hace falta la intervención del centro.

**¿Por qué un documento rechazado ya no aparece en una reserva?** Si el centro cambia el tipo de contrato y el anexo anterior estaba rechazado, ese anexo pasa al historial y aparece el nuevo.

### Reservas y plazas

- **Reserva pendiente**: la empresa está interesada, pero **no es definitivo**. Un alumno puede tener varias a la vez, de distintas empresas.
- **Reserva confirmada**: plaza definitiva. Solo la confirma el centro, cuando el anexo está firmado por los tres y validado. Al confirmarla, las demás reservas pendientes del alumno se cancelan.
- **¿Por qué no puedo reservar a un alumno?** Puede ser porque vuestra solicitud aún no está validada, porque no os quedan plazas en ese ciclo («Sin plazas disponibles») o porque el alumno ya tiene una «Plaza confirmada en otra empresa».

<a id="faq-plazas"></a>

- **«Sin plazas disponibles»**: todas las plazas del ciclo están ocupadas por reservas. Podéis cancelar alguna reserva pendiente o, si vuestra solicitud aún no está validada, subir el número de plazas en [Ciclos y plazas](#empresa-plazas). Con la solicitud validada, pedid al centro que amplíe las plazas.
- **¿Quién puede cancelar?** La empresa puede cancelar sus reservas **pendientes**. Una reserva **confirmada** solo la puede cancelar el centro.
- **¿Se puede cambiar de empresa?** Sí, pero solo lo hace el centro, con «Reasignar». La reserva nueva empieza **desde cero**, sin los documentos de la anterior, y hay que confirmarla de nuevo.
- **¿Se puede «recuperar» una reserva cancelada?** No: una reserva cancelada es definitiva y se conserva tal cual en el historial. Si la empresa (o el centro) vuelve a reservar al alumno, se crea una reserva nueva que empieza desde cero.
- **El alumno no ve el motivo de cancelación** que escribe la empresa o el centro; ve un texto general: «Esta reserva ya no está activa…».

<a id="faq-anexos"></a>

### Tipo de contrato y anexos

- **¿Quién elige el tipo de contrato?** La **empresa**, al reservar al alumno (beca o contrato). El **centro** puede cambiarlo en el panel de la reserva mientras esté pendiente, e indicarlo en las reservas que crea él; en esas, hasta que lo indique, la empresa y el alumno ven «El centro indicará el tipo de contrato; entonces aparecerá el Anexo II o III.»
- **¿Qué anexo toca?** **Beca → Anexo III.** Contrato de formación en alternancia u Otro → **Anexo II.**
- **¿Por qué no aparece el anexo?** Porque todavía no se ha indicado el tipo de contrato. También puede estar «Pendiente de generar» si el centro tiene que generarlo y aún no lo ha hecho (o no hay plantilla).
- **¿Se puede cambiar el tipo de contrato?** Entre tipos del mismo anexo, sí. Para pasar de Anexo II a Anexo III (o al revés), **no**, cuando el anexo actual ya está subido pendiente de revisión o validado; la aplicación lo indica. En una reserva **confirmada** el tipo ya no se puede cambiar.
- **¿Por qué no se puede confirmar la reserva?** Porque falta algo: el tipo de contrato, el anexo, alguna firma o la validación. Hasta entonces el botón «Confirmar reserva» no aparece; el anexo, en «Documentos de la reserva», indica qué falta y de quién. El Calendario no es necesario para confirmar.

### Subido, firmado y validado no son lo mismo

Son tres pasos distintos:

| Paso | Qué quiere decir | Quién |
| --- | --- | --- |
| **Subido** (o generado) | El archivo PDF está en la aplicación. | Quien corresponda (alumno, empresa o centro). |
| **Firmado** | Cada persona que tiene que firmar lo ha hecho: subiendo el archivo con su firma o pulsando «Firmar» en la aplicación. | Empresa, alumno y centro, según el documento. |
| **Validado** | El centro lo ha revisado y lo acepta. | Solo el centro. |

Un documento puede estar subido y sin firmar, o firmado y pendiente de validar. **El centro no puede validar un documento al que le falta alguna firma.** Por eso, en el Anexo II/III el orden es: subir → firmar los tres → validar → confirmar la reserva.

Las firmas de la aplicación son una **declaración**: «Firmar» deja constancia de que esa persona ha aceptado el documento. El centro revisa igualmente el archivo.

### No puedo ver o cambiar algo

Cada perfil solo ve y cambia lo que le corresponde. Si no ves un botón o te aparece un aviso como «Solo el centro confirma la reserva.» o «No tienes acceso a esta reserva.», es que **esa acción solo puede realizarla el personal autorizado del centro** (o, en algunos casos, solo Administración). Algunos ejemplos:

- Las empresas no ven las reservas de otras empresas ni el Anexo DGA de los alumnos.
- Los alumnos no cambian sus datos personales directamente: piden la corrección y Administración la revisa.
- Las empresas con la solicitud validada no pueden ampliar plazas ni añadir ciclos.
- Coordinación no puede crear convocatorias, subir plantillas, restablecer contraseñas ni dar de baja.

### Me han dado de baja / ya no puedo entrar

Si el centro te ha **dado de baja** del programa, tu cuenta del portal está desactivada y al entrar verás «La cuenta está desactivada. Contacte con el administrador.» Tus reservas activas se han cancelado. Si crees que es un error, ponte en contacto con el centro: Administración puede **reactivar** tu solicitud, pero las reservas canceladas no vuelven solas.

**¿Qué pasa con las reservas de una empresa dada de baja?** Se cancelan todas. Si eres un alumno afectado, recibirás un aviso y **tu solicitud sigue abierta** para otras empresas.

<a id="faq-contrasena"></a>

### He olvidado la contraseña

Pulsa **«¿Has olvidado tu contraseña?»** en la pantalla de acceso y sigue el enlace que te llega por correo ([paso a paso](#recuperar)). Por seguridad, la pantalla responde siempre lo mismo, exista o no la cuenta: «Si la cuenta existe, está activa y tiene un correo asociado, te enviaremos un enlace…».

- **El correo no llega**: espera unos minutos y revisa la carpeta de spam. Después comprueba:
  - que has escrito el identificador de tu perfil (correo, CIF o DNI/NIE) sin errores;
  - que tu cuenta no está desactivada (por ejemplo, tras una baja): en ese caso no se envía el enlace;
  - que el correo de tu solicitud (alumnos) o el del coordinador principal (empresas) es correcto. Los alumnos pueden [pedir que se corrija](#alumno-datos) y las empresas cambiarlo con [«Editar datos»](#empresa-datos); si no puedes entrar, avisa al centro.
- **«El enlace no es válido, ya se ha usado o ha caducado»**: pide uno nuevo. Cada enlace dura 30 minutos y sirve una sola vez.
- **Sigue sin funcionar**: alumnos y empresas pueden pedir al centro que Administración les dé una contraseña temporal.

### Otras dudas habituales

- **¿Puedo usar la aplicación en el móvil?** Sí. Para leer PDFs en el móvil es mejor abrirlos en una pestaña nueva.
- **Solo se admiten PDF** en los documentos (máximo 10 MB). Las plantillas son DOCX.
- **He presentado la solicitud de empresa y el correo no traía el convenio.** El centro todavía no lo ha generado. En el portal aparece «Convenio: en preparación por el centro»; cuando esté listo recibiréis otro correo, «Tu convenio está disponible», con el convenio adjunto.
- **Mi solicitud de empresa sigue pendiente aunque he subido el convenio.** Se valida cuando el centro **valida** el convenio, no al subirlo. Si el centro lo rechaza, veréis el motivo y tendréis que subir uno nuevo.
- **El alumno es menor de edad.** El formulario pide los datos del tutor o tutora legal en el paso «Datos personales».
- **Han regenerado un anexo que ya había firmado.** Al regenerarlo se crea una versión nueva y hay que volver a firmarla.
- **¿Una solicitud rechazada se puede recuperar?** Sí: el centro puede reabrirla durante la convocatoria activa, tanto la de un alumno como la de una empresa. Si es tu caso, contacta con el centro.
