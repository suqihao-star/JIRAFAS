# Manual de usuario
**Aplicación:** Turbine | **Equipo:** Jirafas | **Versión:** 1.0 (Entrega 3)

## 1. Introducción
Turbine es la aplicación web interna de TurbineH para gestionar la facturación de principio a fin: clientes y contactos, suscripciones y descuentos, facturas recurrentes y puntuales, cobros y conciliación, envío de facturas y recordatorios, incidencias, informes y la configuración del sistema.

Va dirigida al personal de TurbineH, con tres perfiles:
- **Usuario operativo:** trabaja con los clientes que tiene asignados.
- **Administrador:** puede hacer todo lo del Usuario operativo y, además, aprobar, rectificar, consultar el dashboard y administrar usuarios, plantillas y alertas.
- **Superadministrador:** puede hacer todo lo del Administrador y, además, configurar la facturación y consultar la auditoría.

En cada operación se indica quién puede hacerla.

Este manual recoge las **operaciones principales** del día a día; el resto de pantallas y configuraciones avanzadas (importación CSV, plantillas, alertas, usuarios, informes, configuración...) se detallan en el **Documento de Diseño de la Interfaz**. Las pantallas que se ilustran en esta guía corresponden a bocetos preliminares con datos de ejemplo, y sus identificadores (UI-01, UI-02...) coinciden con los de dicho documento. Algunas tareas las realiza el sistema de forma automática sin intervención manual: la facturación mensual el día 1, los recordatorios de pago, la recepción de cobros de Stripe y Revolut y el envío de las facturas por correo. En este manual se explica dónde consultar su resultado.

## 2. Primer acceso
- **Requisitos:** un navegador actualizado en ordenador, tablet o móvil (Android o iOS) y una cuenta corporativa de TurbineH. La dirección web de la aplicación la facilita TurbineH.
- **Alta de la cuenta:** no existe el autorregistro. Un Administrador con permiso o el Superadministrador te envía una invitación a tu correo corporativo. Al abrir el enlace de la invitación, defines tu contraseña y la cuenta queda activa.
- **Inicio de sesión:** introduce tu correo corporativo y tu contraseña en la pantalla de inicio de sesión (UI-01). Si tienes activado el doble factor, se te pedirá además el código de verificación.
- **Si olvidas la contraseña:** usa "He olvidado mi contraseña" (apartado 4.1). El enlace de recuperación caduca a la hora de enviarse.
- **Seguridad:** tras varios intentos fallidos el acceso se bloquea un tiempo. La sesión caduca si no la usas. Si un administrador desactiva tu cuenta, se cierran tus sesiones.

## 3. Visión general de la interfaz
Al entrar se abre siempre la pantalla **Trabajo diario** (UI-03), con lo que necesita tu atención hoy.

<img src="../prototipos/UI-03.png" alt="Pantalla inicial: trabajo diario" width="75%">

- **Barra superior:**
  - **Buscador global:** encuentra clientes, contactos, correos o facturas por nombre, NIF o número.
  - **Ayuda (?):** abre la ayuda.
  - **Avisos:** muestra cuántos avisos tienes sin leer.
  - **Tu nombre y tu perfil**, y el botón **"Cerrar sesión"**.
- **Menú lateral:** muestra solo las opciones de tu perfil.
  - Todos los perfiles: Trabajo diario, Clientes, Facturas, Cobros y conciliación, Incidencias e Informes.
  - Administrador, además: Aprobaciones, Dashboard, Objetivos y centros de coste, Alertas, Plantillas, Usuarios y Monitorización.
  - Superadministrador, además: Auditoría y Configuración.
- **Controles habituales:**
  - El botón oscuro es la acción principal de la pantalla.
  - Al hacer clic en una fila de una tabla se abre su detalle.
  - Los estados se muestran como etiquetas con texto (por ejemplo, VENCIDA o PENDIENTE).
  - Los campos obligatorios llevan un asterisco rojo.
  - Los mensajes de error aparecen junto al campo y dicen qué falta.
  - Las operaciones cortas se abren en una ventana sobre la pantalla en la que estás.
- **En el móvil:** el menú lateral pasa a un botón de menú y los bloques se colocan uno debajo de otro.
- **Teclado:** toda la aplicación se puede usar con la tecla Tab y con Intro, y las ventanas se cierran con Escape.

<img src="../prototipos/UI-03_movil.png" alt="Trabajo diario en el móvil" width="220">

## 4. Operaciones principales
Se recogen las operaciones más frecuentes. Las cinco primeras las hace cualquier perfil (el Usuario operativo, sobre sus clientes asignados); las dos últimas, solo el Administrador y el Superadministrador.

### Todos los perfiles

### 4.1. Iniciar sesión y recuperar la contraseña
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** tener una cuenta activa (apartado 2).

**Pasos:**
1. En la pantalla de inicio de sesión (UI-01), escribe tu correo corporativo y tu contraseña.
2. Pulsa "Entrar". Si tienes el doble factor activado, escribe el código de verificación.
3. Si no recuerdas la contraseña, pulsa "He olvidado mi contraseña", escribe tu correo y pulsa "Enviar enlace" (UI-02).
4. Abre el enlace que recibes por correo, escribe la nueva contraseña dos veces y pulsa "Guardar contraseña".

<img src="../prototipos/UI-01.png" alt="Inicio de sesión" width="75%">

**Resultado esperado:** se abre la pantalla Trabajo diario. Tras cambiar la contraseña, vuelves al inicio de sesión y se cierran tus sesiones anteriores.

**Si algo sale mal:**
- "Correo o contraseña incorrectos": revisa lo que has escrito. El mensaje no dice cuál de los dos falla, por seguridad.
- "Acceso bloqueado temporalmente": espera a la hora indicada o recupera la contraseña.
- "Esta cuenta no tiene acceso": tu cuenta está desactivada o el correo no es corporativo; habla con un administrador.
- "El enlace ha caducado": pide uno nuevo; solo dura una hora.

### 4.2. Revisar el trabajo del día
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** haber iniciado sesión.

**Pasos:**
1. Al entrar se abre Trabajo diario (UI-03). También puedes abrirlo desde el menú lateral.
2. Revisa los bloques: facturas que vencen pronto o vencidas, pagos pendientes de conciliar, problemas de entrega, aprobaciones pendientes y tus tareas.
3. Pulsa "Abrir", "Conciliar" o "Ver" en el elemento que quieras atender. Abrir un elemento no cambia su estado.

**Resultado esperado:** se abre el elemento en su pantalla (factura, cobro, incidencia, aprobación o cliente).

**Si algo sale mal:**
- "Este elemento ya no está asignado a ti": otro usuario es ahora el responsable; el elemento desaparece de tu lista.
- "Este asunto ya ha sido resuelto": alguien lo ha atendido antes; la lista se actualiza sola.
- Si la pantalla no se actualiza, pulsa "Actualizar" o "Reintentar". El mensaje de error incluye un identificador para dárselo al administrador.

### 4.3. Buscar un cliente o una factura
**Quién puede realizarla:** todos los perfiles. El Usuario operativo solo ve sus clientes asignados y sus facturas.

**Antes de empezar:** nada.

**Pasos:**
1. Escribe en el buscador global de la barra superior el nombre, la razón social, el NIF, el contacto, el correo o el número de factura.
2. Para filtrar más, abre "Clientes" (UI-04) o "Facturas" (UI-11) y usa los filtros: sector, estado de la factura, etiqueta, fechas o tipo.
3. Si vas a repetir la búsqueda, pulsa "Guardar filtro" y ponle un nombre. Para ir directo a tus clientes más usados, márcalos con la estrella de favorito.
4. Pulsa la fila del cliente o de la factura para abrir su detalle. En las facturas emitidas puedes descargar el PDF con el icono de descarga.

<img src="../prototipos/UI-04.png" alt="Listado de clientes" width="75%">

**Resultado esperado:** se abre la ficha del cliente (UI-05) o el detalle de la factura (UI-14).

**Si algo sale mal:**
- "No hay clientes que coincidan" o "No hay facturas con estos filtros": revisa los filtros o pulsa "Limpiar filtros".
- "No tienes acceso a este cliente": el cliente no está asignado a ti.
- "El documento no está disponible": avisa a un administrador; el fallo queda registrado.

### 4.4. Dar de alta o editar un cliente
**Quién puede realizarla:** Usuario operativo y perfiles superiores. Para editar, el cliente tiene que estar asignado a ti (o ser Administrador).

**Antes de empezar:** tener los datos fiscales del cliente (si falta el NIF, puedes guardarlo igualmente, pero no se le podrá facturar).

**Pasos:**
1. En "Clientes" (UI-04), pulsa "Añadir cliente". Para editar uno existente, ábrelo y pulsa "Editar".
2. Rellena los datos fiscales y la ficha comercial (UI-06). El país, la moneda, el vencimiento y la tarifa se rellenan solos cuando es posible.
3. Añade al menos un contacto e indica su tipo: contratación, facturación o impagos.
4. Si se ha pactado una excepción (inicio futuro, primer mes gratis o sin prorrateo), márcala en "Excepción comercial".
5. Revisa el cálculo de la primera factura, que aparece si el alta es a mitad de mes.
6. Pulsa "Guardar cliente".

<img src="../prototipos/UI-06.png" alt="Formulario de cliente" width="75%">

**Resultado esperado:** se abre la ficha del cliente con el aviso "Cliente creado" y el alta aparece en su línea temporal. Si marcaste inicio futuro, el cliente queda "pendiente de activación".

**Si algo sale mal:**
- Aviso "Ya existe un cliente con el NIF" seguido del número: puede ser un duplicado. Pulsa "Abrir ficha existente" o corrige el formulario. El sistema nunca fusiona clientes por sí solo.
- Campos en rojo: corrige el dato que indica el mensaje.
- Las excepciones con efecto económico quedan pendientes de aprobación y no se aplican hasta que se aprueben.

En la misma ficha (UI-05) se añaden o inactivan contactos, se ponen etiquetas y se crean y completan tareas del cliente; en el menú Clientes, "Importar CSV" (UI-07) permite dar de alta muchos clientes a la vez revisando antes los errores.

### 4.5. Preparar y emitir una factura puntual
**Quién puede realizarla:** Usuario operativo (clientes asignados) y perfiles superiores. Las mensualidades de las suscripciones no se preparan a mano: el sistema las genera y emite cada mes.

**Antes de empezar:** que el cliente tenga completos sus datos fiscales.

**Pasos:**
1. En "Facturas" (UI-11), pulsa "Nuevo borrador". También puedes hacerlo desde la ficha del cliente con "Nueva factura puntual".
2. Elige el cliente. La moneda y el vencimiento se rellenan solos.
3. Añade las líneas: concepto, cantidad, precio unitario, descuento si lo hay, e impuesto. Los totales se calculan solos.
4. Pulsa "Guardar borrador" si quieres terminarla más tarde.
5. Pulsa "Vista previa y emitir" (UI-13), revisa el documento y las comprobaciones y pulsa "Confirmar emisión".

<img src="../prototipos/UI-12.png" alt="Borrador de factura" width="75%">

<img src="../prototipos/UI-13.png" alt="Vista previa y emisión" width="75%">

**Resultado esperado:** la factura recibe su número, se genera el PDF y se envía por correo al contacto de facturación. Se abre su detalle (UI-14). Si la factura tiene un cambio sensible (importe muy alto, descuento extraordinario, importe cambiado a mano o vencimiento poco habitual), queda "pendiente de aprobación" con el motivo, y se envía cuando un administrador la aprueba.

**Si algo sale mal:**
- Aviso de dato fiscal que falta (por ejemplo, "Falta el domicilio fiscal del cliente"): la emisión se bloquea. Pulsa "Completar en la ficha", corrige el dato y vuelve a emitir.
- "Otro usuario ha cambiado este borrador": revisa sus cambios antes de guardar los tuyos.
- "No se ha podido generar el PDF" o fallo de envío: la factura conserva su número y se reintenta sin crear otra factura.
- Un borrador que nunca se ha emitido se puede borrar con "Eliminar borrador". Una factura emitida no se puede modificar (apartado 4.10).

### 4.6. Conciliar un cobro con sus facturas
**Quién puede realizarla:** Usuario operativo (clientes asignados) y perfiles superiores.

**Antes de empezar:** que haya cobros pendientes de conciliar. Son los que el sistema no ha podido asociar solo porque la referencia no era clara.

**Pasos:**
1. Abre "Cobros y conciliación" (UI-16) o pulsa "Conciliar" en el Trabajo diario.
2. Selecciona el movimiento y busca el cliente o la factura.
3. Marca la factura o facturas y el importe que asignas a cada una.
4. Pulsa "Asociar".

<img src="../prototipos/UI-16.png" alt="Cobros y conciliación" width="75%">

**Resultado esperado:** cada factura pasa a PAGADA si queda saldada o a PARCIALMENTE_CONCILIADA si falta dinero. Queda registrado quién hizo la conciliación.

**Si algo sale mal:**
- "El importe del movimiento supera lo adeudado": la factura no se marca como pagada de más. Corrige la asociación o pulsa "Dejar diferencia pendiente" para que se revise.
- "Este movimiento ya está conciliado": lo hizo otra persona o el sistema.
- Si te equivocaste, en "Conciliaciones realizadas" pulsa "Deshacer" y escribe el motivo. La conciliación no se borra: queda constancia de quién la hizo y quién la deshizo.

### 4.7. Resolver un correo rebotado
**Quién puede realizarla:** Usuario operativo (clientes asignados) y perfiles superiores.

**Antes de empezar:** haber recibido el aviso de rebote. Cuando un correo rebota, el sistema crea una incidencia de entrega y te avisa.

**Pasos:**
1. Abre la incidencia desde el aviso, desde "Problemas de entrega" del Trabajo diario o desde "Incidencias" (UI-17).
2. Consulta el destinatario y el motivo del rebote.
3. Corrige el correo o elige otro contacto del cliente.
4. Pulsa "Reenviar comunicación". Se envía el mismo documento, con el mismo número de factura.

<img src="../prototipos/UI-17.png" alt="Incidencias" width="75%">

**Resultado esperado:** cuando el proveedor confirma la entrega, la comunicación queda ENTREGADA y la incidencia RESUELTA.

**Si algo sale mal:**
- Si vuelve a rebotar, la incidencia sigue abierta y recibes un aviso nuevo.
- Si el cliente no tiene ningún contacto con correo válido, queda marcado como "contacto pendiente de corregir". Añade un contacto en su ficha.
- Si lo resuelves por otra vía (por ejemplo, por teléfono), pulsa "Cerrar sin reenviar" y explica el motivo en un comentario.

### 4.8. Atender las notificaciones y elegir cómo recibirlas
**Quién puede realizarla:** todos los perfiles.

**Antes de empezar:** nada.

**Pasos:**
1. Pulsa "Avisos" en la barra superior (UI-18).
2. Pulsa "Abrir" para ir al elemento del aviso. Usa "Marcar como leída" y, cuando hayas atendido el asunto, "Marcar como resuelta".
3. En la pestaña "Preferencias", elige para cada tipo de aviso si lo quieres en la aplicación, por correo o en el resumen diario, y pulsa "Guardar preferencias".

<img src="../prototipos/UI-18.png" alt="Notificaciones" width="75%">

**Resultado esperado:** el contador de "Avisos" baja y los avisos llegan por los canales elegidos. "Leída" y "resuelta" son estados distintos: un aviso puede estar leído y seguir pendiente de resolver.

**Si algo sale mal:**
- "Este aviso ya está resuelto": lo resolvió otra persona.
- Si no se guardan las preferencias, aparece un mensaje con un identificador de error. Vuelve a intentarlo.

### Administrador (y Superadministrador)

### 4.9. Aprobar o rechazar solicitudes
**Quién puede realizarla:** Administrador y Superadministrador.

**Antes de empezar:** tener solicitudes pendientes: descuentos, facturas retenidas, revisiones anuales de tarifa u operaciones sobre facturas.

**Pasos:**
1. Abre "Aprobaciones" (UI-10) y elige la pestaña del tipo de solicitud.
2. Selecciona una solicitud y lee el detalle y el motivo de la retención.
3. Elige la decisión:
   - "Aprobar".
   - "Aprobar con condición", si el descuento solo se aplica cuando se cumpla una condición.
   - "Rechazar".
   - "Solicitar información", solo en facturas retenidas.
   - "Escalar al Superadministrador", si el descuento supera el umbral.
4. Escribe el motivo de la decisión (obligatorio para rechazar, condicionar o pedir información) y confirma.

<img src="../prototipos/UI-10.png" alt="Aprobaciones" width="75%">

**Resultado esperado:** la decisión queda registrada con quién la tomó y cuándo, y el solicitante recibe un aviso. Una factura retenida que se aprueba se emite y se envía. Un descuento aprobado se aplica en la facturación.

**Si algo sale mal:**
- Los botones de aprobar están deshabilitados porque la solicitud la hiciste tú: en importes sensibles tiene que aprobarla otra persona.
- "Esta solicitud ya ha sido resuelta": la resolvió otro administrador.
- "Aprobar" está deshabilitado y aparece una lista de datos: falta información para decidir (por ejemplo, en una revisión de tarifa).

### 4.10. Rectificar, anular o declarar incobrable una factura
**Quién puede realizarla:** Administrador y Superadministrador.

**Antes de empezar:** que la factura esté emitida. Una factura emitida nunca se edita ni se borra.

**Pasos:**
1. Abre la factura (UI-14) y pulsa "Rectificar, anular o declarar incobrable" (UI-15).
2. Elige la operación: rectificar, anular, declarar incobrable o cancelar la deuda.
3. En una rectificación, revisa los importes propuestos y ajústalos.
4. Escribe el motivo y pulsa "Confirmar", o "Enviar a aprobación" si el importe exige otra aprobación.

<img src="../prototipos/UI-15.png" alt="Operación excepcional" width="75%">

**Resultado esperado:**
- En una rectificación, se emite una factura rectificativa vinculada a la original, y la original se conserva tal cual.
- En una anulación, la factura queda ANULADA.
- En una declaración de incobrable, queda INCOBRABLE.
- En una cancelación de la deuda, queda CANCELADA.
- Ninguna de estas operaciones cuenta como "pagada". Si hace falta otra aprobación, la operación queda pendiente y no tiene efecto hasta que se apruebe.

**Si algo sale mal:**
- "Esta factura ya tiene una operación registrada": ya se rectificó o se anuló antes.
- Sin motivo no se puede confirmar.

## 5. Problemas frecuentes y ayuda
| Problema | Qué puede hacer el usuario |
|---|---|
| No puedo entrar y el mensaje dice "Acceso bloqueado temporalmente" | Esperar a la hora indicada o recuperar la contraseña (4.1) |
| No me llega el correo de recuperación | Revisar la carpeta de correo no deseado y que el correo sea el corporativo; el enlace caduca en una hora, así que puede ser necesario pedir otro |
| No encuentro un cliente | Comprobar los filtros; si el cliente no está asignado a ti, no aparece. Pide a un administrador que te lo asigne |
| No puedo emitir una factura | Leer las comprobaciones de la vista previa: suele faltar un dato fiscal del cliente. Completarlo en su ficha (4.4) |
| La factura dice "pendiente de aprobación" | Tiene un cambio sensible; se enviará cuando la apruebe un administrador. El motivo aparece en la factura |
| Una factura está VENCIDA aunque el cliente dice que ha pagado | Buscar el cobro en "Cobros y conciliación" y asociarlo (4.6); si no ha llegado, esperar a la siguiente consulta de pagos |
| El cliente no recibe las facturas | Revisar la incidencia de entrega y corregir el contacto (4.7) |
| Quiero dejar de recibir correos de un tipo de aviso | Cambiar las preferencias de notificación (4.8) |
| No veo "Aprobaciones", "Dashboard" o "Configuración" en el menú | Esas opciones dependen del perfil; consultar con un administrador |
| Me he equivocado al conciliar | Deshacer la conciliación indicando el motivo (4.6) |
| Un mensaje de error muestra un código como E-20261208-0007 | Copiar el código y dárselo a un administrador; con él se localiza el error en la monitorización y la auditoría |

## 6. Cobertura (anexo técnico breve)
| Apartado del manual | Caso de uso | Pantallas |
|---|---|---|
| 2, 4.1 | CU-30 | UI-01, UI-02 |
| 4.2 | CU-29 | UI-03 |
| 4.3 | CU-15 | UI-04, UI-11, UI-14 |
| 4.4 | CU-01 (también FA-2, FA-3), CU-03, CU-04 | UI-04, UI-05, UI-06, UI-07 |
| 4.5 | CU-10, CU-12 (y CU-11, CU-18 como procesos automáticos) | UI-11, UI-12, UI-13, UI-14 |
| 4.6 | CU-17, CU-16 FA-2 | UI-03, UI-16 |
| 4.7 | CU-19, CU-18 FA-1 | UI-03, UI-17 |
| 4.8 | CU-23 | UI-18 |
| 4.9 | CU-06, CU-08, CU-09, CU-13, CU-14 FA-3 | UI-10 |
| 4.10 | CU-14 | UI-14, UI-15 |

El resto de funcionalidades y pantallas del sistema (correspondientes a los casos de uso CU-05, CU-07, CU-21, CU-22, CU-24 a CU-28 y CU-31 a CU-36) se detallan pantalla a pantalla en el **Documento de Diseño de la Interfaz**. Las integraciones automáticas con sistemas externos (CU-37) no requieren intervención del usuario y se especifican en la sección de integraciones de dicho documento.
