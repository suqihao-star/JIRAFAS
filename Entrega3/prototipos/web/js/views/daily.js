/* UI-03 Trabajo diario (y versión móvil) · UI-18 Avisos */
'use strict';

T.views.daily = {
  menu: 'daily',
  render() {
    const me = T.me();
    const soon = T.addDays(T.TODAY, 7);
    const mine = (i) => !T.isAdmin() || T.client(i.clientId).responsable === me.id;
    const pend = T.visibleInvoices().filter((i) => T.isEmitted(i) && T.pending(i) > 0);
    const vencidas = pend.filter((i) => T.isOverdue(i)).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
    const pronto = pend.filter((i) => !T.isOverdue(i) && i.vencimiento <= soon && mine(i)).sort((a, b) => a.vencimiento.localeCompare(b.vencimiento));
    const movs = T.db.movements.filter((m) => ['PENDIENTE_CONCILIACION', 'DIFERENCIA_PENDIENTE'].includes(m.estado) && (T.isAdmin() || T.canTouchMov(m)));
    const rebotes = [];
    T.visibleInvoices().forEach((i) => i.comms.forEach((c) => {
      if (c.resultado !== 'ENTREGADA' && !c.resuelta) {
        const inc = T.db.incidents.find((x) => (x.commId === c.id || (!x.commId && x.invoiceId === i.id)) && x.tipo === 'ENTREGA' && ['ABIERTA', 'EN_CURSO'].includes(x.estado));
        if (inc) rebotes.push({ i, c, inc });
      }
    }));
    const apprs = T.isAdmin() ? T.db.approvals.filter((a) => T.allowedActions(a).length) : T.db.approvals.filter((a) => a.solicitante === me.id && (T.isOpenAppr(a) || a.fecha >= T.addDays(T.TODAY, -7)));
    const tasks = T.myTasks();
    const invRows = (list) => list.slice(0, 8).map((i) => `<tr><td>${T.invLink(i)}<div class="small">${T.esc(T.cname(i.clientId))}</div></td><td>${T.dm(i.vencimiento)}</td><td class="r">${T.money(T.pending(i))}</td><td>${T.badge(T.invState(i))}</td></tr>`);
    const block = (id, title, n, body, more = '') => `<details class="card block" id="${id}" open><summary><h2>${title} <span class="tcount">${n}</span></h2>${more ? '<span class="r">' + more + '</span>' : ''}${T.icon('down', 'chev')}</summary><div class="block-b">${body}</div></details>`;
    const cols = [{ h: 'Factura y cliente' }, { h: 'Vence' }, { h: 'Pendiente', r: 1 }, { h: 'Estado' }];
    return `
      <div class="eyebrow">Hoy, ${T.longDate(T.TODAY)}</div>
      ${T.head('Trabajo diario', '<button class="btn" data-act="refresh">Actualizar</button>')}
      ${T.isAdmin() ? '<p class="small mb">Como ' + T.ROLES[me.role] + ' ves las facturas vencidas de toda la cartera y las de tus clientes que vencen en 7 días.</p>' : ''}
      <div class="grid2">
        ${block('b-venc', 'Facturas vencidas', vencidas.length, T.table(cols, invRows(vencidas), 'No hay facturas vencidas.'), vencidas.length > 8 ? '<a href="#/facturas">Ver todas</a>' : '')}
        ${block('b-pronto', 'Vencen en los próximos 7 días', pronto.length, T.table(cols, invRows(pronto), 'Nada vence en los próximos 7 días.'))}
        ${block('b-mov', 'Pagos pendientes de conciliar', movs.length, T.table([{ h: 'Fecha y fuente' }, { h: 'Importe', r: 1 }, { h: 'Referencia' }, { h: '' }],
          movs.map((m) => `<tr><td>${T.dm(m.fecha)}<div class="small">${m.fuente}</div></td><td class="r nowrap">${T.money(m.estado === 'DIFERENCIA_PENDIENTE' ? T.movLeft(m) : m.importe)} EUR${m.estado === 'DIFERENCIA_PENDIENTE' ? ' <span class="small">sin asignar</span>' : ''}</td><td>${T.esc(m.referencia || 'sin referencia')}</td><td class="r"><a class="btn sm" href="#/cobros/${m.id}">Conciliar</a></td></tr>`), 'No hay movimientos pendientes.'))}
        ${block('b-rebote', 'Problemas de entrega', rebotes.length, T.table([{ h: 'Comunicación y cliente' }, { h: 'Resultado' }, { h: '' }],
          rebotes.map(({ i, c, inc }) => `<tr><td>${T.TPL_LABEL[c.tipo]} ${T.esc(T.invLabel(i))}<div class="small">${T.esc(T.cname(i.clientId))}</div></td><td>${T.badge(c.resultado)}</td><td class="r"><a class="btn sm" href="#/incidencias/${inc.id}">Ver incidencia</a></td></tr>`), 'Todas las comunicaciones se han entregado.'))}
        ${block('b-apr', T.isAdmin() ? 'Aprobaciones que puedes decidir' : 'Mis solicitudes', apprs.length, T.table([{ h: 'Solicitud y cliente' }, { h: 'Estado' }, { h: '' }],
          apprs.map((a) => `<tr><td>${T.esc(a.resumen)}<div class="small">${T.esc(T.cname(a.clientId))}</div></td><td>${T.badge(a.estado)}</td><td class="r"><a class="btn sm" href="${T.isAdmin() ? '#/aprobaciones/' : '#/solicitudes/'}${a.id}">${a.estado === 'INFO_SOLICITADA' && !T.isAdmin() ? 'Responder' : 'Ver'}</a></td></tr>`), T.isAdmin() ? 'No tienes solicitudes por decidir.' : 'No tienes solicitudes recientes.'))}
        ${block('b-tareas', 'Mis tareas', tasks.length, T.table([{ h: 'Tarea y cliente' }, { h: 'Fecha' }, { h: '' }],
          tasks.map((t) => `<tr><td>${T.esc(t.texto)}<div class="small">${T.clientLink(t.clientId)}</div></td><td class="nowrap">${T.dm(t.fecha)} ${t.fecha < T.TODAY ? T.badge('VENCIDA') : t.fecha === T.TODAY ? '<span class="badge w">HOY</span>' : ''}</td><td class="r nowrap"><button class="btn sm" data-act="done" data-id="${t.id}">Completar</button></td></tr>`), 'No tienes tareas pendientes.'))}
      </div>`;
  },
  mount(root) {
    // En móvil se muestran desplegados los dos primeros bloques; el resto, plegados (boceto UI-03 móvil).
    if (window.matchMedia('(max-width: 700px)').matches) root.querySelectorAll('details.block').forEach((d, i) => { if (i > 1) d.open = false; });
  },
  acts: {
    refresh() { T.refresh(); T.toast('Datos actualizados.'); },
    done(el) {
      const t = T.db.tasks.find((x) => x.id === el.dataset.id);
      T.completeTask(t);
      T.save(); T.refresh(); T.toast('Tarea completada.');
    },
  },
};

T.views.notifications = {
  menu: 'notifications',
  render(p) {
    const me = T.me();
    let tab = ['global', 'preferencias'].includes(p.tab) ? p.tab : 'mias';
    if (tab === 'global' && !T.isAdmin()) tab = 'mias';
    const sel = (T.ui.nsel = T.ui.nsel || new Set());
    const mine = T.db.notifications.filter((n) => n.userId === me.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const tabs = [['mias', 'Mis avisos', mine.filter((n) => !n.leida).length]];
    if (T.isAdmin()) tabs.push(['global', 'Bandeja global']);
    tabs.push(['preferencias', 'Preferencias']);
    let body = '';
    if (tab === 'mias') {
      const all = mine.length && mine.every((n) => sel.has(n.id));
      const some = !all && mine.some((n) => sel.has(n.id));
      body = `<div class="toolbar"><label class="check"><input type="checkbox" data-change="all" ${all ? 'checked' : ''} ${some ? 'data-indet="1"' : ''}> Seleccionar todos</label>
        <span class="small">${sel.size} seleccionados</span>
        <span class="toolbar-r"><button class="btn sm" data-act="mark" data-k="leida" ${sel.size ? '' : 'disabled'}>Marcar como leído</button><button class="btn sm" data-act="mark" data-k="resuelta" ${sel.size ? '' : 'disabled'}>Marcar como resuelto</button><button class="btn sm l" data-act="markAll">Marcar todos como leídos</button></span></div>` +
        '<div class="card list">' + (mine.length ? mine.map((n) => `<div class="li ${n.leida ? '' : 'unread'}">
          <input type="checkbox" data-change="pick" data-id="${n.id}" ${sel.has(n.id) ? 'checked' : ''} aria-label="Seleccionar: ${T.esc(n.texto)}">
          <span class="dot" aria-hidden="true"></span>
          <div class="li-b"><a href="${n.link || '#/trabajo'}" data-act="openN" data-id="${n.id}">${T.esc(n.texto)}</a><small>${T.dmHm(n.fecha)} · ${n.leida ? 'Leído' : 'No leído'}${n.resuelta ? ' · resuelto' : n.accion ? ' · requiere acción' : ''}</small></div>
          ${T.icon('chevron', 'chev')}</div>`).join('') : '<div class="tempty">No tienes avisos.</div>') + '</div>';
    } else if (tab === 'global') {
      const all = T.db.notifications.slice().sort((a, b) => b.fecha.localeCompare(a.fecha));
      body = '<p class="small">Todos los avisos del sistema (solo Administrador). Sirve para detectar avisos sin atender.</p>' +
        '<div class="card">' + T.table([{ h: 'Destinatario' }, { h: 'Aviso' }, { h: 'Fecha' }, { h: 'Estado' }],
          all.map((n) => `<tr><td>${T.esc(T.uname(n.userId))}</td><td>${T.esc(n.texto)}</td><td class="nowrap">${T.dmHm(n.fecha)}</td><td>${n.leida ? 'Leído' : T.badge('PENDIENTE')}${n.resuelta ? ' · resuelto' : ''}</td></tr>`)) + '</div>';
    } else {
      const pr = T.db.prefs[me.id];
      body = `<section class="card" style="max-width:760px"><h2>Preferencias de recepción</h2>
        <div class="tw keep"><table><thead><tr><th scope="col">Tipo de aviso</th><th scope="col">En la aplicación</th><th scope="col">Por correo</th><th scope="col">Resumen diario</th></tr></thead><tbody>
        ${Object.keys(pr).map((k) => `<tr><th scope="row">${k}</th>${['app', 'correo', 'resumen'].map((c) => `<td><input type="checkbox" role="switch" class="sw" name="${k}|${c}" ${pr[k][c] || (k === 'Aprobaciones' && c === 'app') ? 'checked' : ''} ${k === 'Aprobaciones' && c === 'app' ? 'disabled' : ''} aria-label="${k}: ${{ app: 'en la aplicación', correo: 'por correo', resumen: 'resumen diario' }[c]}"></td>`).join('')}</tr>`).join('')}
        </tbody></table></div>
        <p class="small">Los avisos de aprobaciones siempre se muestran en la aplicación. Si desactivas «En la aplicación», esos avisos dejan de aparecer aquí.</p><div class="btnbar end"><button class="btn p" data-act="savePrefs">Guardar preferencias</button></div></section>`;
    }
    return T.head('Avisos') + T.tabs(tabs, tab, 'tab', 'Bandejas de avisos') + body;
  },
  mount(root) { root.querySelectorAll('[data-indet]').forEach((c) => { c.indeterminate = true; }); },
  acts: {
    tab(el) { T.ui.nsel = new Set(); T.go(el.dataset.k === 'mias' ? '#/notificaciones' : '#/notificaciones/' + el.dataset.k); },
    pick(el) { const s = T.ui.nsel; el.checked ? s.add(el.dataset.id) : s.delete(el.dataset.id); T.refresh(); },
    all(el) { const me = T.me(); T.ui.nsel = new Set(el.checked ? T.db.notifications.filter((n) => n.userId === me.id).map((n) => n.id) : []); T.refresh(); },
    mark(el) {
      const s = T.ui.nsel;
      if (!s.size) return T.toast('Selecciona al menos un aviso.', 'err');
      T.db.notifications.forEach((n) => { if (s.has(n.id)) { n.leida = true; if (el.dataset.k === 'resuelta') n.resuelta = true; } });
      T.ui.nsel = new Set(); T.save(); T.refresh();
    },
    markAll() { const me = T.me(); T.db.notifications.forEach((n) => { if (n.userId === me.id) n.leida = true; }); T.save(); T.refresh(); },
    openN(el) { const n = T.db.notifications.find((x) => x.id === el.dataset.id); n.leida = true; T.save(); T.go(n.link || '#/trabajo'); },
    savePrefs(el) {
      const me = T.me();
      el.closest('.card').querySelectorAll('input[type=checkbox]').forEach((i) => { const [k, c] = i.name.split('|'); T.db.prefs[me.id][k][c] = i.checked || i.disabled; });
      T.save(); T.toast('Preferencias guardadas.');
    },
  },
};

T.route('#/trabajo', 'daily');
T.route('#/notificaciones', 'notifications');
T.route('#/notificaciones/:tab', 'notifications');
