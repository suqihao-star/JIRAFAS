/* UI-27 Registro de auditoría · UI-28 Configuración del sistema */
'use strict';

const audDefault = () => ({ user: '', accion: '', desde: '2026-12-01', hasta: T.TODAY, entidad: '', page: 0 });
T.views.audit = {
  menu: 'audit',
  render(p) {
    const st = (T.ui.aud = T.ui.aud || audDefault());
    const acciones = [...new Set(T.db.audit.map((a) => a.accion))].sort();
    const ents = [...new Set(T.db.audit.map((a) => a.entidad.split(' ')[0]))].sort();
    const list = T.db.audit.filter((a) => (!st.user || (a.user || 'sistema') === st.user) && (!st.accion || a.accion === st.accion) && (!st.desde || a.ts.slice(0, 10) >= st.desde) && (!st.hasta || a.ts.slice(0, 10) <= st.hasta) && (!st.entidad || a.entidad.split(' ')[0] === st.entidad || a.entidad === st.entidad))
      .sort((a, b) => b.ts.localeCompare(a.ts));
    const per = 15;
    const pages = Math.max(1, Math.ceil(list.length / per));
    st.page = Math.min(st.page, pages - 1);
    const sel = p.id ? T.db.audit.find((a) => a.id === p.id) : null;
    return `${T.head('Registro de auditoría', '<button class="btn" data-act="csv">Exportar CSV</button>')}
      <section class="card ${sel ? 'hide-narrow' : ''}"><div class="filters f5">
        ${T.field({ label: 'Usuario', name: 'user', type: 'select', value: st.user, options: [['', 'Todos'], ['sistema', 'Sistema'], ...T.db.users.map((u) => [u.id, u.name])], on: 'f' })}
        ${T.field({ label: 'Acción', name: 'accion', type: 'select', value: st.accion, options: [['', 'Todas'], ...acciones], on: 'f' })}
        ${T.field({ label: 'Desde', name: 'desde', type: 'date', value: st.desde, on: 'f' })}
        ${T.field({ label: 'Hasta', name: 'hasta', type: 'date', value: st.hasta, on: 'f' })}
        ${T.field({ label: 'Entidad', name: 'entidad', type: 'select', value: st.entidad, options: [['', 'Todas'], ...ents, ...(st.entidad && !ents.includes(st.entidad) ? [st.entidad] : [])], on: 'f' })}
      </div><div class="row mt"><button class="btn sm l" data-act="clear">Limpiar filtros</button></div></section>
      <div class="split">
        <section class="card ${sel ? 'hide-narrow' : ''}">${T.table([{ h: 'Fecha y hora' }, { h: 'Usuario' }, { h: 'Acción' }, { h: 'Entidad' }], list.slice(st.page * per, st.page * per + per).map((a) => `<tr class="${sel && sel.id === a.id ? 'sel' : ''}"><td class="nowrap">${T.dmHm(a.ts)}</td><td>${T.esc(T.uname(a.user))}</td><td><a href="#/auditoria/${a.id}" ${sel && sel.id === a.id ? 'aria-current="true"' : ''}>${T.esc(a.accion)}</a></td><td>${T.esc(a.entidad)}</td></tr>`), 'No hay eventos con estos filtros. <button class="btn sm l" data-act="clear">Limpiar filtros</button>')}
          <div class="row mt"><span class="small" role="status">${list.length} eventos</span><span class="row" style="margin-left:auto"><button class="btn sm" data-act="pg" data-d="-1" ${st.page ? '' : 'disabled'}>Anterior</button><span class="small">Página ${st.page + 1} de ${pages}</span><button class="btn sm" data-act="pg" data-d="1" ${st.page < pages - 1 ? '' : 'disabled'}>Siguiente</button></span></div></section>
        ${sel ? `<section class="card" aria-labelledby="ev-h"><div class="card-h"><h2 id="ev-h">Evento seleccionado</h2><div class="r"><a class="btn sm" href="#/auditoria">Volver al registro</a></div></div><p><b>${T.dmyHm(sel.ts)}</b> · ${T.esc(T.uname(sel.user))} · ${T.esc(sel.accion)}</p>
          <p class="small">Entidad: ${T.esc(sel.entidad)}${sel.detalle ? ' (' + T.esc(sel.detalle) + ')' : ''}</p>
          ${T.table([{ h: 'Campo' }, { h: 'Valor anterior' }, { h: 'Valor nuevo' }], sel.cambios.map((c) => `<tr><td>${T.esc(c.campo)}</td><td>${c.antes ? '<span class="diff-old"><span class="sr">antes: </span>' + T.esc(c.antes) + '</span>' : '—'}</td><td><span class="diff-new"><span class="sr">después: </span>${T.esc(c.despues)}</span></td></tr>`), 'Sin cambios de campos registrados.')}
          <button class="btn sm l mt" data-act="hist" data-e="${T.esc(sel.entidad)}">Ver historial de esta entidad</button>
          <div class="alert i"><div>El registro no se puede editar ni borrar (NFR-09). Se conserva aunque se restablezcan los datos de demostración.</div></div></section>` : '<section class="card hide-narrow"><p class="muted">Elige un evento para ver sus cambios.</p></section>'}
      </div>`;
  },
  acts: {
    f(el) { T.ui.aud[el.name] = el.value; T.ui.aud.page = 0; if (location.hash !== '#/auditoria') T.go('#/auditoria'); else T.refresh(); },
    clear() { T.ui.aud = audDefault(); T.ui.aud.desde = ''; T.ui.aud.hasta = ''; if (location.hash !== '#/auditoria') T.go('#/auditoria'); else T.refresh(); },
    pg(el) { T.ui.aud.page += Number(el.dataset.d); T.refresh(); },
    hist(el) { Object.assign(T.ui.aud, { user: '', accion: '', desde: '', hasta: '', entidad: el.dataset.e, page: 0 }); T.go('#/auditoria'); },
    csv() {
      T.download('auditoria_' + T.TODAY + '.csv', T.csv([['Fecha', 'Usuario', 'Accion', 'Entidad', 'Detalle', 'Cambios'], ...T.db.audit.map((a) => [T.dmyHm(a.ts), T.uname(a.user), a.accion, a.entidad, a.detalle, a.cambios.map((c) => c.campo + ': ' + c.antes + ' -> ' + c.despues).join(' | ')])]), 'text/csv;charset=utf-8');
      T.audit('Exportar auditoría', 'RegistroAuditoria', '', []); T.save();
    },
  },
};

const PARAMS = ['umbralDescuento', 'umbralImporte', 'impuestos', 'vencimientoGeneral', 'recordatorioPrevio', 'recordatorioVencimiento', 'impagoCada', 'ia', 'retencionInformes', 'tarifas', 'planes'];
const PLABEL = { umbralDescuento: 'Umbral de descuento', umbralImporte: 'Umbral de importe alto', impuestos: 'Impuestos', vencimientoGeneral: 'Vencimiento general', recordatorioPrevio: 'Recordatorio previo', recordatorioVencimiento: 'Recordatorio de vencimiento', impagoCada: 'Avisos de impago cada', ia: 'Funciones inteligentes', retencionInformes: 'Conservación de informes', tarifas: 'Tabla de tarifas', planes: 'Planes' };
const showVal = (k, v) => (k === 'tarifas' ? v.map((t) => (t.hasta === null ? '∞' : T.money(t.hasta).replace(',00', '')) + ': ' + T.money(t.precio)).join(' · ') : k === 'impuestos' ? v.join(', ') + ' %' : k === 'ia' ? (v ? 'activadas' : 'desactivadas') : String(v));
T.views.config = {
  menu: 'config',
  render() {
    const tab = T.ui.cfgTab || 'fact';
    const cfg = (T.ui.cfg = T.ui.cfg || { ...JSON.parse(JSON.stringify(T.db.configPending ? { ...T.db.config, ...T.db.configPending.cfg, series: T.db.config.series } : T.db.config)), fechaEfecto: T.db.configPending ? T.db.configPending.desde : T.db.config.fechaEfecto });
    const used = (code) => T.db.invoices.some((i) => i.serie === code && i.numero);
    const pend = T.db.configPending;
    return `${T.head('Configuración del sistema', '<button class="btn" data-act="discard" id="cfg-discard" hidden>Descartar</button><button class="btn p" data-act="save" id="cfg-save" disabled>Guardar cambios</button>')}
      ${pend ? '<div class="alert w"><div><b>Cambios programados para el ' + T.dmy(pend.desde) + '</b> (por ' + T.esc(T.uname(pend.por)) + '): ' + PARAMS.filter((k) => JSON.stringify(pend.cfg[k]) !== JSON.stringify(T.db.config[k])).map((k) => PLABEL[k] + ' ' + T.esc(showVal(k, T.db.config[k])) + ' → ' + T.esc(showVal(k, pend.cfg[k]))).join('; ') + '. Hasta entonces se aplica la configuración vigente.<div class="acts"><button class="btn sm" data-act="cancelPend">Cancelar cambios programados</button></div></div></div>' : ''}
      ${T.tabs([['fact', 'Facturación y tarifas'], ['rec', 'Recordatorios e IA']], tab, 'tab', 'Secciones de configuración')}
      <div class="alert i"><div>Los cambios se aplican solo a facturas y revisiones futuras; las facturas emitidas no cambian (BR-11). Si la fecha de efecto es posterior a hoy, quedan programados. ${T.field({ label: 'Fecha de efecto', name: 'fechaEfecto', type: 'date', value: cfg.fechaEfecto, on: 'set', attrs: ' min="' + T.TODAY + '"' }).replace('class="f "', 'class="f" style="margin:8px 0 0;max-width:220px"')}</div></div>
      <div class="alert w" id="cfg-dirty" hidden><div>Hay cambios sin guardar.</div></div>
      ${tab === 'fact' ? `<div class="grid3">
        <section class="card"><h2>Series de facturación</h2>${T.table([{ h: 'Código' }, { h: 'Prefijo' }, { h: 'Tipo' }, { h: 'Último nº' }, { h: '' }], cfg.series.map((s, i) => {
          const only = cfg.series.filter((x) => x.tipo === s.tipo).length === 1;
          return `<tr><td>${s.codigo}</td><td>${s.prefijo}</td><td>${s.tipo === 'RECTIFICATIVA' ? 'Rectificativa' : 'Ordinaria'}</td><td>${T.pad((T.db.config.series.find((x) => x.codigo === s.codigo) || s).ultimo)}</td><td class="r">${used(s.codigo) ? '<span class="small">en uso</span>' : only ? '<span class="small">única de su tipo</span>' : '<button class="btn sm l d" data-act="delSerie" data-i="' + i + '">Eliminar</button>'}</td></tr>`;
        }))}
          <button class="btn sm l mt" data-act="newSerie">+ Crear serie</button><p class="small">Una serie con facturas emitidas, o la única de su tipo, no se puede eliminar. Los cambios de series se aplican al guardar.</p></section>
        <section class="card"><h2>Tabla de tarifas</h2><div class="tw keep"><table><thead><tr><th scope="col">Facturación anual hasta (EUR)</th><th scope="col" class="r">Precio</th><th scope="col"><span class="sr">Quitar</span></th></tr></thead><tbody>
          ${cfg.tarifas.map((t, i) => `<tr><td>${t.hasta === null ? 'Más de ' + T.money(cfg.tarifas[i - 1].hasta).replace(',00', '') : '<input type="text" data-input="tar" data-i="' + i + '" data-k="hasta" value="' + T.money(t.hasta).replace(',00', '') + '" aria-label="Límite del tramo ' + (i + 1) + '" inputmode="decimal">'}</td><td><input type="text" data-input="tar" data-i="${i}" data-k="precio" value="${T.money(t.precio)}" aria-label="Precio del tramo ${i + 1}" inputmode="decimal"></td><td>${t.hasta !== null && cfg.tarifas.length > 2 ? '<button class="iconbtn sm" data-act="rmTar" data-i="' + i + '" aria-label="Quitar el tramo ' + (i + 1) + '">' + T.icon('close') + '</button>' : ''}</td></tr>`).join('')}
          </tbody></table></div><div id="tar-err" aria-live="polite"></div><button class="btn sm l mt" data-act="addTar">+ Añadir rango</button></section>
        <section class="card"><h2>Umbrales e impuestos</h2>
          ${T.field({ label: 'Umbral de descuento (%)', name: 'umbralDescuento', value: cfg.umbralDescuento, on: 'set', hint: 'Por encima, decide el Superadministrador.', attrs: ' inputmode="decimal"' })}
          ${T.field({ label: 'Umbral de importe alto (EUR)', name: 'umbralImporte', value: T.money(cfg.umbralImporte), on: 'set', hint: 'Las facturas por encima quedan retenidas.', attrs: ' inputmode="decimal"' })}
          ${T.field({ label: 'Impuestos (%)', name: 'impuestos', value: cfg.impuestos.join(', '), on: 'set', hint: 'Separados por comas. Por ejemplo, 21, 10' })}
          ${T.field({ label: 'Vencimiento general (días)', name: 'vencimientoGeneral', type: 'number', value: cfg.vencimientoGeneral, on: 'set', hint: 'El vencimiento pactado con un cliente prevalece (BR-16).', attrs: ' inputmode="numeric"' })}
        </section></div>` : `<section class="card" style="max-width:760px"><div class="formgrid">
          ${T.field({ label: 'Recordatorio previo (días antes del vencimiento)', name: 'recordatorioPrevio', type: 'number', value: cfg.recordatorioPrevio, on: 'set', attrs: ' inputmode="numeric"' })}
          ${T.field({ label: 'Recordatorio de vencimiento (días después)', name: 'recordatorioVencimiento', type: 'number', value: cfg.recordatorioVencimiento, on: 'set', attrs: ' inputmode="numeric"' })}
          ${T.field({ label: 'Avisos de impago cada (días)', name: 'impagoCada', type: 'number', value: cfg.impagoCada, on: 'set', attrs: ' inputmode="numeric"' })}
          ${T.field({ label: 'Conservación de informes (horas)', name: 'retencionInformes', type: 'number', value: cfg.retencionInformes, on: 'set', attrs: ' inputmode="numeric"' })}
          </div>
          ${T.field({ label: 'Funciones inteligentes (sugerencias de conciliación y redacción)', name: 'ia', type: 'switch', value: cfg.ia, on: 'set' })}
          <p class="small">El vencimiento pactado con un cliente prevalece sobre el general (BR-16).</p></section>`}`;
  },
  mount() { T.views.config.markDirty(); },
  base() { const p = T.db.configPending; return { ...JSON.parse(JSON.stringify(p ? { ...T.db.config, ...p.cfg, series: T.db.config.series } : T.db.config)), fechaEfecto: p ? p.desde : T.db.config.fechaEfecto }; },
  markDirty() {
    const strip = (c) => JSON.stringify({ ...c, series: c.series.map((s) => ({ codigo: s.codigo, prefijo: s.prefijo, tipo: s.tipo })) });
    const dirty = strip(T.ui.cfg) !== strip(T.views.config.base());
    const s = document.getElementById('cfg-save'); if (!s) return;
    s.disabled = !dirty;
    document.getElementById('cfg-discard').hidden = !dirty;
    document.getElementById('cfg-dirty').hidden = !dirty;
  },
  acts: {
    tab(el) { T.ui.cfgTab = el.dataset.k; T.refresh(); },
    set(el) {
      const c = T.ui.cfg;
      const k = el.name;
      if (el.type === 'checkbox') c[k] = el.checked;
      else if (k === 'impuestos') c[k] = el.value.split(',').map((x) => T.num(x)).filter((x) => Number.isFinite(x));
      else if (k === 'fechaEfecto') c[k] = el.value;
      else c[k] = T.num(el.value);
      T.views.config.markDirty();
    },
    tar(el) { const t = T.ui.cfg.tarifas[el.dataset.i]; t[el.dataset.k] = T.num(el.value); T.views.config.markDirty(); },
    addTar() { const t = T.ui.cfg.tarifas; const last = t[t.length - 2]; t.splice(t.length - 1, 0, { hasta: (last ? last.hasta : 0) * 2 || 1000000, precio: t[t.length - 1].precio }); T.refresh(); },
    rmTar(el) { T.ui.cfg.tarifas.splice(Number(el.dataset.i), 1); T.refresh(); },
    cancelPend() {
      T.confirm({ title: 'Cancelar cambios programados', text: 'Se descartarán los cambios programados para el ' + T.dmy(T.db.configPending.desde) + '.', ok: 'Cancelar cambios programados', danger: true, onOk: () => {
        T.audit('Cancelar configuración programada', 'ConfiguracionSistema', 'Prevista para ' + T.dmy(T.db.configPending.desde), []);
        T.db.configPending = null; T.ui.cfg = null; T.save(); T.refresh();
      } });
    },
    newSerie() {
      T.modal({
        title: 'Crear serie', body: '<div class="formgrid">' + T.field({ label: 'Código', name: 'codigo', req: true, ph: 'F2027' }) + T.field({ label: 'Prefijo', name: 'prefijo', req: true, ph: 'F2027-' }) + '</div>' + T.field({ label: 'Tipo', name: 'tipo', type: 'select', options: [['ORDINARIA', 'Ordinaria'], ['RECTIFICATIVA', 'Rectificativa']], hint: 'Se usa automáticamente la serie del año en curso de cada tipo.' }),
        foot: '<button class="btn" data-act="close">Cancelar</button><button class="btn p" data-act="ok">Crear serie</button>',
        acts: { ok(b) {
          const m = b.closest('.modal'); T.clearErrors(m); const d = T.formData(m);
          const code = d.codigo.trim().toUpperCase();
          if (!/^[A-Z0-9]{2,10}$/.test(code)) return T.fieldError(m.querySelector('[name=codigo]'), 'Solo letras y números (2 a 10).');
          if (T.ui.cfg.series.find((s) => s.codigo === code)) return T.fieldError(m.querySelector('[name=codigo]'), 'Ya existe esa serie.');
          if (!d.prefijo.trim()) return T.fieldError(m.querySelector('[name=prefijo]'), 'Escribe el prefijo.');
          if (T.ui.cfg.series.find((s) => s.prefijo === d.prefijo.trim())) return T.fieldError(m.querySelector('[name=prefijo]'), 'Ese prefijo ya se usa en otra serie.');
          T.ui.cfg.series.push({ codigo: code, prefijo: d.prefijo.trim(), ultimo: 0, tipo: d.tipo });
          T.closeModal(); T.refresh();
        } },
      });
    },
    delSerie(el) {
      const s = T.ui.cfg.series[Number(el.dataset.i)];
      if (T.db.invoices.some((i) => i.serie === s.codigo && i.numero)) return T.toast('La serie tiene facturas emitidas.', 'err');
      if (T.ui.cfg.series.filter((x) => x.tipo === s.tipo).length === 1) return T.toast('Es la única serie de su tipo.', 'err');
      T.ui.cfg.series.splice(Number(el.dataset.i), 1); T.refresh();
    },
    discard() { T.ui.cfg = null; T.refresh(); },
    save() {
      const c = T.ui.cfg, o = T.db.config;
      const err = (name, msg, tab) => { if (tab && T.ui.cfgTab !== tab) { T.ui.cfgTab = tab; T.refresh(); } const i = document.querySelector('[name=' + name + ']'); if (i) T.fieldError(i, msg); else T.toast(msg, 'err'); return false; };
      T.clearErrors(document.getElementById('main'));
      if (!(c.umbralDescuento > 0 && c.umbralDescuento <= 100)) return err('umbralDescuento', 'Entre 0 y 100.', 'fact');
      if (!(c.umbralImporte > 0 && c.umbralImporte <= 1e9)) return err('umbralImporte', 'Debe ser mayor que cero.', 'fact');
      if (!c.impuestos.length || c.impuestos.some((x) => x < 0 || x > 50)) return err('impuestos', 'Indica al menos un impuesto válido (0 a 50).', 'fact');
      const lim = c.tarifas.filter((t) => t.hasta !== null).map((t) => t.hasta);
      if (lim.some((x, i) => !Number.isFinite(x) || x <= 0 || (i && x <= lim[i - 1])) || c.tarifas.some((t) => !Number.isFinite(t.precio) || t.precio < 0)) {
        if (T.ui.cfgTab === 'rec') { T.ui.cfgTab = 'fact'; T.refresh(); }
        document.getElementById('tar-err').innerHTML = '<div class="alert e"><div>Los límites de los tramos deben ser crecientes y los precios, válidos.</div></div>';
        return;
      }
      for (const k of ['recordatorioPrevio', 'recordatorioVencimiento', 'impagoCada', 'retencionInformes', 'vencimientoGeneral']) {
        if (!(Number.isInteger(c[k]) && c[k] >= (k === 'impagoCada' || k === 'retencionInformes' ? 1 : 0) && c[k] <= 365)) return err(k, 'Número entero entre ' + (k === 'impagoCada' || k === 'retencionInformes' ? 1 : 0) + ' y 365.', k === 'vencimientoGeneral' ? 'fact' : 'rec');
      }
      if (!c.fechaEfecto || c.fechaEfecto < T.TODAY) return err('fechaEfecto', 'Elige una fecha de hoy en adelante.');
      // Series: se aplican ya y conservan el contador real (nunca se rebobina la numeración).
      const series = c.series.map((s) => { const live = o.series.find((x) => x.codigo === s.codigo); return { codigo: s.codigo, prefijo: s.prefijo, tipo: s.tipo, ultimo: live ? live.ultimo : 0 }; });
      const seriesChanged = JSON.stringify(series) !== JSON.stringify(o.series);
      const target = { ...o };
      PARAMS.forEach((k) => { target[k] = JSON.parse(JSON.stringify(c[k])); });
      const changes = PARAMS.filter((k) => JSON.stringify(target[k]) !== JSON.stringify(o[k])).map((k) => ({ campo: k, antes: showVal(k, o[k]), despues: showVal(k, target[k]) }));
      if (seriesChanged) changes.push({ campo: 'series', antes: o.series.map((s) => s.codigo).join(', '), despues: series.map((s) => s.codigo).join(', ') });
      o.series = series;
      if (c.fechaEfecto > T.TODAY && PARAMS.some((k) => JSON.stringify(target[k]) !== JSON.stringify(o[k]))) {
        T.db.configPending = { desde: c.fechaEfecto, cfg: { ...target, series: undefined, fechaEfecto: c.fechaEfecto }, por: T.me().id, ts: T.now() };
        T.audit('Programar configuración', 'ConfiguracionSistema', 'Vigente desde ' + T.dmy(c.fechaEfecto), changes);
        T.save(); T.ui.cfg = null; T.refresh(); T.toast('Cambios programados para el ' + T.dmy(c.fechaEfecto) + '.');
      } else {
        PARAMS.forEach((k) => { o[k] = target[k]; });
        o.fechaEfecto = c.fechaEfecto;
        T.db.configPending = null;
        T.audit('Modificar configuración', 'ConfiguracionSistema', 'Vigente desde ' + T.dmy(T.TODAY), changes);
        T.save(); T.ui.cfg = null; T.refresh(); T.toast('Configuración guardada (' + changes.length + ' cambios).');
      }
    },
  },
};

T.route('#/auditoria', 'audit', 'SUPERADMIN');
T.route('#/auditoria/:id', 'audit', 'SUPERADMIN');
T.route('#/configuracion', 'config', 'SUPERADMIN');
