# TurbineH - PROTOTIPO WEB INTERACTIVO

Prototipo interactivo construido a partir de los bocetos de la Entrega 3 (UI-01 a UI-28 y la versión móvil de UI-03), en HTML, CSS y JavaScript, sin dependencias ni servidor. Sirve para recorrer las pantallas con datos de ejemplo.
No es la implementación. Aquí las reglas de negocio están todas juntas en `js/store.js`, sin seguir el diagrama de clases y sin pruebas. La implementación opcional (`implementacion/`, descrita en `report/ImplementacionOpcional.md`) separa el código en capas, usa las clases del diagrama de clases y los patrones de diseño, y tiene pruebas automáticas. Reutiliza el aspecto de este prototipo.

Haz doble clic en `web/index.html`, o desde la terminal:

```
open web/index.html
```

Funciona en Chrome, Safari, Firefox y Edge actuales. Los datos se guardan en el navegador (localStorage). Para volver a los datos iniciales: menú de usuario (arriba a la derecha) → «Restablecer datos de demostración».

## Usuarios de demostración

Contraseña de todos: `Turbine2026!`

| Usuario | Correo | Perfil |
|---|---|---|
| Ana Ruiz | ana.ruiz@turbineh.com | Usuario operativo |
| Marta Gil | marta.gil@turbineh.com | Administrador |
| Jorge Peña | jorge.pena@turbineh.com | Superadministrador (doble factor, código `123456`) |

La pantalla de inicio de sesión tiene botones para rellenarlos. La fecha de trabajo es el 8/12/2026, como en los bocetos.

## Fecha de la demostración

Desde **Ayuda** (icono «?» o menú de usuario) se puede avanzar la fecha. Al hacerlo se ejecutan las tareas de cada día:
- **Generación mensual (día 1):** prorrateo único (BR-17), excepciones aprobadas y descuentos vigentes.
- **Recordatorios:** previo, aviso al vencer y repetición, según la política vigente.
- **Programaciones:** pausas, bajas, tarifas y configuración programadas (BR-11, BR-14/15).
- **Alertas:** generan avisos.

## Diseño

Inspirado en iOS:
- **Superficies:** fondo agrupado, barras translúcidas con desenfoque y títulos grandes.
- **Controles:** controles segmentados, interruptores y casillas redondas.
- **Menú:** iconos de colores como en Ajustes.
- **Móvil:** barra de pestañas inferior, menú «Más» en cajón y diálogos como hojas inferiores.

Las tablas que no caben se muestran como tarjetas. Es usable con teclado y lector de pantalla (WCAG 2.2 AA) y respeta «reducir movimiento».

## Pantallas

| Boceto | Dirección | Qué se puede hacer |
|---|---|---|
| UI-01, UI-02 | `#/login`, `#/recuperar` | Entrar con bloqueo tras 5 intentos, doble factor, recuperar contraseña (el enlace del correo se simula) |
| UI-03 | `#/trabajo` | Resumen del día calculado con los datos; completar tareas |
| UI-04, UI-25 | `#/clientes` | Filtros, filtros guardados, favoritos, acción masiva (Administrador) |
| UI-05, UI-08, UI-09 | `#/clientes/:id` | Ficha con pestañas, contactos, tareas, etiquetas, baja o pausa, solicitud de descuento |
| UI-06 | `#/clientes/nuevo` | Alta y edición con validación de NIF, duplicados, prorrateo y excepciones |
| UI-07 | `#/clientes/importar` | Importar un CSV real (hay uno de ejemplo), corregir o excluir filas |
| UI-11 a UI-15 | `#/facturas` | Borrador con totales en vivo, comprobaciones, retención, emisión con número, PDF, recordatorios, rectificar o anular |
| UI-16 | `#/cobros` | Conciliar movimientos (con propuesta automática), dejar diferencia, deshacer |
| UI-17 | `#/incidencias` | Crear, asignar, corregir el destinatario y reenviar, comentarios con @menciones |
| UI-18 | `#/notificaciones` | Avisos, marcar como leída o resuelta, preferencias |
| UI-19 | `#/informes` | Generar, exportar CSV o PDF |
| UI-10 | `#/aprobaciones` | Aprobar, condicionar, rechazar, escalar; aplica BR-12 y el umbral de descuento |
| UI-20 a UI-24, UI-26 | Administración | Dashboard, objetivos y centros de coste, alertas, plantillas con versiones, usuarios, monitorización |
| UI-27, UI-28 | Sistema | Auditoría de todas las acciones y configuración (solo Superadministrador) |

## Estructura

- `index.html`: punto de entrada.
- `css/app.css`: estilos, adaptados a móvil (NFR-04).
- `js/data.js`: datos iniciales, coherentes con los bocetos.
- `js/store.js`: reglas de negocio (emisión, aprobaciones, conciliación, avisos, auditoría).
- `js/ui.js`: enrutador, barra superior, menú, diálogos.
- `js/views/*.js`: una vista por pantalla.

Los correos, los PDF (vista de impresión en la propia página) y las integraciones con Stripe y Revolut se simulan. Si el navegador no puede guardar datos, aparece un aviso con la opción de descargar una copia. Varias pestañas abiertas se mantienen sincronizadas.
