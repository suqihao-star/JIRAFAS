/* UI-03 Trabajo diario (CU-29) · UI-18 Notificaciones (CU-23) */
(function () {
  'use strict';
  const V = window.V;

  /** Ruta de la pantalla relacionada con un aviso (solo navegación). */
  V.rutaElemento = (e) => {
    if (!e) return '#/trabajo';
    const base = { Factura: '#/facturas/', Cliente: '#/clientes/', Incidencia: '#/incidencias/', MovimientoCobro: '#/cobros/' }[e.tipo];
    return base ? base + e.id : '#/aprobaciones';
  };

  V.vistas.trabajo = {
    render() {
      const d = V.F.seguimiento.trabajoDiario();
      const admin = d.usuario.rango > 1;
      const bloque = (id, titulo, n, cuerpo) => `<details class="card block" id="${id}" open><summary><h2>${titulo} <span class="tcount">${n}</span></h2>${V.icono('down', 'chev')}</summary><div class="block-b">${cuerpo}</div></details>`;
      const cols = [{ h: 'Factura y cliente' }, { h: 'Vence' }, { h: 'Pendiente', r: 1 }, { h: 'Estado' }];
      const filasFactura = (l) => l.slice(0, 8).map((x) => `<tr><td>${V.enlaceFactura(x.factura)}<div class="small">${V.esc(x.cliente.nombreComercial)}</div></td><td>${V.dm(x.factura.fechaVencimiento)}</td><td class="r nowrap">${V.din(x.factura.saldoPendiente)}</td><td>${V.insignia(x.estado)}</td></tr>`);
      return `<div class="eyebrow">Hoy, ${V.fechaLarga(d.hoy)}</div>
        ${V.cabecera('Trabajo diario', '<button class="btn" data-act="actualizar">Actualizar</button>')}
        ${admin ? '<p class="small mb">Como ' + d.usuario.rol + ' ves las facturas vencidas de toda la cartera y las de tus clientes que vencen en 7 días.</p>' : ''}
        <div class="grid2">
          ${bloque('b-venc', 'Facturas vencidas', d.vencidas.length, V.tabla(cols, filasFactura(d.vencidas), 'No hay facturas vencidas.') + (d.vencidas.length > 8 ? '<p class="small"><a href="#/facturas">Ver todas</a></p>' : ''))}
          ${bloque('b-pronto', 'Vencen en los próximos 7 días', d.vencenPronto.length, V.tabla(cols, filasFactura(d.vencenPronto), 'Nada vence en los próximos 7 días.'))}
          ${bloque('b-mov', 'Pagos pendientes de conciliar', d.cobrosPendientes.length, V.tabla([{ h: 'Fecha y fuente' }, { h: 'Importe', r: 1 }, { h: 'Referencia' }, { h: '' }],
            d.cobrosPendientes.map(({ movimiento: m }) => `<tr><td>${V.dm(m.fecha)}<div class="small">${V.texto(m.fuente)}</div></td><td class="r nowrap">${V.din(m.disponible, true)}</td><td>${V.esc(m.referencia || 'sin referencia')}</td><td class="r"><a class="btn sm" href="#/cobros/${m.id}">Conciliar</a></td></tr>`), 'No hay movimientos pendientes.'))}
          ${bloque('b-rebote', 'Problemas de entrega', d.problemasEntrega.length, V.tabla([{ h: 'Comunicación y cliente' }, { h: 'Resultado' }, { h: '' }],
            d.problemasEntrega.map(({ incidencia: i, cliente: c, comunicacion: cm }) => `<tr><td>${cm ? V.texto(cm.tipo) + ' ' + V.esc(cm.numeroFactura || '') : V.esc(i.descripcion)}<div class="small">${V.esc(c ? c.nombreComercial : '')}</div></td><td>${cm ? V.insignia(cm.estado) : ''}</td><td class="r"><a class="btn sm" href="#/incidencias/${i.id}">Ver ${V.esc(i.codigo)}</a></td></tr>`), 'Todas las comunicaciones se han entregado.'))}
          ${bloque('b-apr', admin ? 'Aprobaciones que puedes decidir' : 'Mis solicitudes', d.aprobaciones.length, V.tabla([{ h: 'Solicitud y cliente' }, { h: 'Estado' }, { h: '' }],
            d.aprobaciones.map((a) => `<tr><td>${V.esc(a.titulo || a.texto)}<div class="small">${V.esc(a.cliente || a.tipo)}</div></td><td>${V.insignia(a.estado)}</td><td class="r"><a class="btn sm" href="${admin ? '#/aprobaciones' : a.ruta}">Ver</a></td></tr>`), admin ? 'No tienes solicitudes por decidir.' : 'No tienes solicitudes abiertas.'))}
          ${bloque('b-tareas', 'Mis tareas', d.tareas.length, V.tabla([{ h: 'Tarea y cliente' }, { h: 'Fecha' }, { h: '' }],
            d.tareas.map(({ tarea: t, cliente: c }) => `<tr><td>${V.esc(t.descripcion)}<div class="small">${V.enlaceCliente(c)}</div></td><td class="nowrap">${V.dm(t.fechaPrevista)} ${t.fechaPrevista < d.hoy ? V.insignia('VENCIDA') : t.fechaPrevista === d.hoy ? '<span class="badge w">Hoy</span>' : ''}</td><td class="r"><button class="btn sm" data-act="completar" data-c="${c.id}" data-id="${t.id}">Completar</button></td></tr>`), 'No tienes tareas pendientes.'))}
        </div>`;
    },
    mount(raiz) { if (V.mqEstrecha.matches) raiz.querySelectorAll('details.block').forEach((d, i) => { if (i > 1) d.open = false; }); },
    acts: {
      actualizar() { V.refrescar(); V.aviso('Datos actualizados.'); },
      completar(el) { if (V.ejecutar(() => V.F.clientes.completarTarea(el.dataset.c, el.dataset.id)).ok) { V.refrescar(); V.aviso('Tarea completada.'); } },
    },
  };

  V.vistas.notificaciones = {
    menu: 'notifications',
    render(p) {
      const pest = p.tab === 'preferencias' ? 'preferencias' : V.ui.filtroAvisos || 'todas';
      const sinLeer = V.F.seguimiento.notificaciones('sinLeer').length;
      const tabs = V.pestanas([['todas', 'Todos'], ['sinLeer', 'Sin leer', sinLeer], ['accion', 'Requieren acción'], ['preferencias', 'Preferencias']], pest, 'tab', 'Avisos');
      let cuerpo;
      if (pest === 'preferencias') {
        const NOMBRES = { ENTREGA: 'Problemas de entrega', COBROS: 'Cobros', APROBACIONES: 'Aprobaciones', MENCIONES: 'Menciones', ALERTAS: 'Alertas', TAREAS: 'Tareas e incidencias', SISTEMA: 'Sistema' };
        cuerpo = `<section class="card" style="max-width:760px"><h2>Preferencias de recepción</h2>
          <div class="tw keep"><table><thead><tr><th scope="col">Tipo de aviso</th><th scope="col">En la aplicación</th><th scope="col">Por correo</th><th scope="col">Resumen diario</th></tr></thead><tbody>
          ${V.F.seguimiento.preferencias().map(({ categoria: k, canales: c }) => `<tr><th scope="row">${NOMBRES[k] || k}</th>${['app', 'email', 'resumen'].map((x) => `<td><input type="checkbox" role="switch" class="sw" name="${k}|${x}" ${c[x] ? 'checked' : ''} aria-label="${NOMBRES[k] || k}: ${x}"></td>`).join('')}</tr>`).join('')}
          </tbody></table></div><p class="small">FR-24: cada usuario elige qué avisos ve en la aplicación, cuáles recibe por correo y cuáles en el resumen diario.</p>
          <div class="btnbar end"><button class="btn p" data-act="guardarPrefs">Guardar preferencias</button></div></section>`;
      } else {
        const l = V.F.seguimiento.notificaciones(pest);
        cuerpo = `<div class="toolbar"><span class="small">${l.length} avisos</span><span class="toolbar-r"><button class="btn sm l" data-act="todasLeidas" ${sinLeer ? '' : 'disabled'}>Marcar todos como leídos</button></span></div>
          <div class="card list">${l.length ? l.map((n) => `<div class="li ${n.leida ? '' : 'unread'}"><span class="dot" aria-hidden="true"></span>
            <div class="li-b"><a href="${V.rutaElemento(n.elementoRelacionado)}" data-act="abrir" data-id="${n.id}">${V.esc(n.mensaje)}</a><small>${V.dmyHm(n.fecha)} · ${V.texto(n.categoria)} · ${n.leida ? 'Leído' : 'No leído'}${n.resuelta ? ' · resuelto' : n.requiereAccion ? ' · requiere acción' : ''}</small></div>
            ${n.requiereAccion && !n.resuelta ? '<button class="btn sm" data-act="resolver" data-id="' + n.id + '">Marcar como resuelto</button>' : ''}</div>`).join('') : '<div class="tempty">No hay avisos.</div>'}</div>`;
      }
      return V.cabecera('Notificaciones') + tabs + cuerpo;
    },
    acts: {
      tab(el) { if (el.dataset.k === 'preferencias') return V.ir('#/notificaciones/preferencias'); V.ui.filtroAvisos = el.dataset.k; V.ir('#/notificaciones'); },
      abrir(el) { V.F.seguimiento.marcarLeida(el.dataset.id); V.ir(el.getAttribute('href')); },
      resolver(el) { V.F.seguimiento.marcarResuelta(el.dataset.id); V.refrescar(); },
      todasLeidas() { V.F.seguimiento.marcarTodasLeidas(); V.refrescar(); },
      guardarPrefs(el) {
        const p = {};
        el.closest('.card').querySelectorAll('input[type=checkbox]').forEach((i) => { const [k, c] = i.name.split('|'); (p[k] = p[k] || {})[c] = i.checked; });
        if (V.ejecutar(() => V.F.seguimiento.guardarPreferencias(p)).ok) V.aviso('Preferencias guardadas.');
      },
    },
  };

  V.ruta('#/trabajo', 'trabajo', 'UI-03');
  V.ruta('#/notificaciones', 'notificaciones', 'UI-18');
  V.ruta('#/notificaciones/:tab', 'notificaciones', 'UI-18');
})();
