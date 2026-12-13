/*
 * Capa de aplicación · FachadaAdministracion (bloques E y F): CU-08, CU-09, CU-13 (bandeja), CU-22, CU-24, CU-27,
 * CU-28, CU-31, CU-32 (Client de PD-07), CU-33, CU-34, CU-35 y CU-36.
 */
(function (T) {
  'use strict';
  const {
    FachadaBase, Permisos, ErrorNegocio, ErrorPermiso, Dinero, Fecha, ConfiguracionSistema, Usuario, ReglaAlerta, PlantillaComunicacion,
    ObjetivoFacturacion, CentroCoste, ReasignarClientes, EtiquetarClientes, EstadoAccionMasiva, SerieFacturacion, Impuesto, RangoTarifa,
    EstadoUsuario, EstadoDescuento, EstadoRevision, EstadoEjecucion, EstadoComunicacion, TipoEjecucion, CategoriaNotificacion, TipoAlerta, EjecucionTarea,
  } = T;

  const UMBRAL_ALTO_IMPACTO = 10; // acciones masivas sobre más de 10 clientes: aprobación de otra persona (CU-32 FA-2)

  class FachadaAdministracion extends FachadaBase {
    get ejecutor() { return this.ctx.ejecutorAcciones; }
    get facturacion() { return this.ctx.sistema.fachadaFacturacion; }
    get clientes() { return this.ctx.sistema.fachadaClientes; }

    /* =========================================================== UI-10 bandeja de aprobaciones */
    bandejaAprobaciones() {
      const u = this._comprobar('aprobaciones.decidir');
      const item = (o) => {
        let motivoNoPuede = '';
        if (o.idSolicitante && o.idSolicitante === u.id) motivoNoPuede = 'La pediste tú: decide otra persona (BR-12).';
        else if (o.soloSuper && !u.esSuperadministrador()) motivoNoPuede = 'Supera el umbral: decide el Superadministrador (CU-09).';
        return { ...o, solicitante: this.nombreUsuario(o.idSolicitante), cliente: this.nombreCliente(o.idCliente), puedeDecidir: !motivoNoPuede, motivoNoPuede };
      };
      const l = [];
      this.almacen.lista('aprobaciones').filter((a) => a.abierta).forEach((a) => {
        const f = this.almacen.factura(a.idFactura);
        l.push(item({ tipo: 'factura', id: a.id, titulo: 'Factura retenida · ' + f.total.conMoneda(), detalle: a.motivoRetencion, idCliente: f.idCliente, idSolicitante: a.idSolicitante, fecha: a.fechaSolicitud, estado: a.estado, ruta: '#/facturas/' + f.id, acciones: ['aprobar', 'rechazar', 'informacion'] }));
      });
      this.almacen.lista('solicitudesDescuento').filter((d) => d.abierta).forEach((d) => {
        const s = this.almacen.suscripcion(d.idSuscripcion);
        const soloSuper = d.estado === EstadoDescuento.ESCALADA || d.superaUmbral(s && s.precioVigente);
        l.push(item({ tipo: 'descuento', id: d.id, titulo: 'Descuento de ' + d.descripcion() + (s ? ' sobre ' + s.precioVigente.conMoneda() + '/mes' : ''), detalle: d.motivo + ' · desde ' + Fecha.formatear(d.fechaVigencia) + (d.fechaFin ? ' hasta ' + Fecha.formatear(d.fechaFin) : ''), idCliente: d.idCliente, idSolicitante: d.idSolicitante, fecha: d.fechaSolicitud, estado: d.estado, soloSuper, ruta: '#/clientes/' + d.idCliente, acciones: soloSuper && !u.esSuperadministrador() ? [] : ['aprobar', 'condicionar', 'rechazar'].concat(d.estado === EstadoDescuento.PENDIENTE && !u.esSuperadministrador() ? ['escalar'] : []) }));
      });
      this.almacen.lista('clientes').forEach((c) => c.excepciones.filter((x) => x.pendiente).forEach((x) => {
        l.push(item({ tipo: 'excepcion', id: x.id, idCliente: c.id, titulo: 'Excepción comercial «' + x.tipo.toLowerCase().replace(/_/g, ' ') + '»', detalle: 'Cambia el importe del primer periodo (CU-01 FA-4)', idSolicitante: x.idSolicitante, fecha: x.fechaSolicitud, estado: 'PENDIENTE', ruta: '#/clientes/' + c.id, acciones: ['aprobar', 'rechazar'] }));
      }));
      this.almacen.lista('revisionesTarifa').filter((r) => r.estado === EstadoRevision.PENDIENTE).forEach((r) => {
        l.push(item({ tipo: 'tarifa', id: r.id, idCliente: r.idCliente, titulo: 'Cambio de tarifa ' + r.precioAnterior.conMoneda() + ' → ' + r.precioNuevo.conMoneda(), detalle: 'Facturación anual verificada: ' + r.facturacionAnualVerificada.conMoneda() + ' (CU-06)', idSolicitante: r.idSolicitante, fecha: r.fechaRevision, estado: r.estado, ruta: '#/clientes/' + r.idCliente, acciones: ['aprobar', 'rechazar'] }));
      });
      this.almacen.lista('operaciones').filter((o) => o.abierta && o.requiereAprobacion).forEach((o) => {
        const f = this.almacen.factura(o.idFactura);
        l.push(item({ tipo: 'operacion', id: o.id, idCliente: f.idCliente, titulo: o.tipo.charAt(0) + o.tipo.slice(1).toLowerCase() + ' de ' + f.numero + ' (' + f.total.conMoneda() + ')', detalle: o.motivo, idSolicitante: o.idSolicitante, fecha: o.fecha, estado: o.estado, ruta: '#/facturas/' + f.id, acciones: ['aprobar', 'rechazar'] }));
      });
      this.almacen.lista('accionesMasivas').filter((a) => a.estado === EstadoAccionMasiva.PENDIENTE).forEach((a) => {
        l.push(item({ tipo: 'accion', id: a.id, idCliente: null, titulo: 'Acción masiva de alto impacto', detalle: a.descripcion() + ' (CU-32 FA-2)', idSolicitante: a.idSolicitante, fecha: a.fecha, estado: 'PENDIENTE', ruta: '#/accion-masiva', acciones: ['aprobar', 'rechazar'] }));
      });
      return l.sort((a, b) => (b.puedeDecidir - a.puedeDecidir) || String(a.fecha).localeCompare(String(b.fecha)));
    }
    /** Decide una solicitud de la bandeja. decision: aprobar | condicionar | rechazar | informacion | escalar. */
    decidir(tipo, id, decision, texto = '') {
      const u = this._comprobar('aprobaciones.decidir');
      if (['rechazar', 'informacion', 'condicionar'].includes(decision) && !String(texto).trim()) throw new ErrorNegocio(decision === 'condicionar' ? 'Indica la condición.' : 'Indica el motivo.', 'motivo');
      switch (tipo) {
        case 'factura':
          if (decision === 'aprobar') return this.facturacion.aprobarRetenida(id);
          if (decision === 'rechazar') return this.facturacion.rechazarRetenida(id, texto);
          if (decision === 'informacion') return this.facturacion.pedirInformacion(id, texto);
          break;
        case 'descuento': return this._decidirDescuento(u, id, decision, texto);
        case 'excepcion': {
          const c = this.almacen.lista('clientes').find((x) => x.excepciones.some((e) => e.id === id));
          if (!c) throw new ErrorNegocio('Excepción no encontrada.');
          if (decision === 'aprobar') return this.clientes.aprobarExcepcion(c.id, id);
          if (decision === 'rechazar') return this.clientes.rechazarExcepcion(c.id, id, texto);
          break;
        }
        case 'tarifa': {
          const r = this.almacen.buscar('revisionesTarifa', id); if (!r) throw new ErrorNegocio('Revisión no encontrada.');
          if (decision === 'aprobar') {
            const s = this.almacen.suscripcion(r.idSuscripcion);
            r.aprobar(u, this.reloj.ahora(), s);
            this.almacen.cliente(r.idCliente).registrarEvento(this.hoy, 'Tarifa revisada: ' + r.precioAnterior.conMoneda() + ' → ' + r.precioNuevo.conMoneda() + ' (aprobada por ' + u.nombre + ')');
            this._auditar('Aprobar cambio de tarifa', 'Suscripcion', s.id, { precio: r.precioAnterior.aDecimal() }, { precio: r.precioNuevo.aDecimal() });
          } else if (decision === 'rechazar') { r.rechazar(u, texto, this.reloj.ahora()); this._auditar('Rechazar cambio de tarifa', 'RevisionTarifaAnual', r.id, null, { motivo: texto }); }
          this._notificar(r.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Cambio de tarifa de ' + this.nombreCliente(r.idCliente) + ' ' + r.estado.toLowerCase(), { tipo: 'Cliente', id: r.idCliente });
          this._guardar();
          return r;
        }
        case 'operacion':
          if (decision === 'aprobar') return this.facturacion.aprobarOperacion(id);
          if (decision === 'rechazar') return this.facturacion.rechazarOperacion(id, texto);
          break;
        case 'accion':
          if (decision === 'aprobar') return this.aprobarAccionMasiva(id);
          if (decision === 'rechazar') return this.rechazarAccionMasiva(id, texto);
          break;
        default: break;
      }
      throw new ErrorNegocio('Decisión no válida para esta solicitud.');
    }
    _decidirDescuento(u, id, decision, texto) {
      const d = this.almacen.buscar('solicitudesDescuento', id);
      if (!d) throw new ErrorNegocio('Solicitud no encontrada.');
      const s = this.almacen.suscripcion(d.idSuscripcion);
      if ((d.estado === EstadoDescuento.ESCALADA || d.superaUmbral(s.precioVigente)) && decision !== 'escalar') Permisos.comprobar(u, 'descuentos.decidirEscalado'); // CU-09
      const c = this.almacen.cliente(d.idCliente);
      if (decision === 'escalar') {
        d.escalar();
        this._notificarAdministradores(CategoriaNotificacion.APROBACIONES, 'Descuento de ' + c.nombreComercial + ' escalado por ' + u.nombre, { tipo: 'SolicitudDescuento', id: d.id }, u.id, Permisos.SUPER);
      } else if (decision === 'rechazar') d.rechazar(u, texto, this.reloj.ahora());
      else d.aprobar(u, this.reloj.ahora(), s.precioVigente, decision === 'condicionar' ? texto : null); // BR-12 en el dominio
      c.registrarEvento(this.hoy, 'Descuento de ' + d.descripcion() + ': ' + d.estado.toLowerCase().replace(/_/g, ' ') + ' (' + u.nombre + ')');
      this._notificar(d.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Descuento de ' + d.descripcion() + ' para ' + c.nombreComercial + ': ' + d.estado.toLowerCase().replace(/_/g, ' ') + (texto ? ' · ' + texto : ''), { tipo: 'Cliente', id: c.id });
      this._auditar('Descuento ' + decision, 'SolicitudDescuento', d.id, null, { estado: d.estado, valor: d.descripcion(), texto: texto || null });
      this._guardar();
      return d;
    }

    /* =========================================================== UI-20 dashboard financiero (CU-27) */
    dashboard(f = {}) {
      this._comprobar('dashboard.consultar');
      const periodo = f.periodo || Fecha.periodo(this.hoy);
      const ini = Fecha.inicioPeriodo(periodo), fin = Fecha.finPeriodo(periodo);
      const moneda = 'EUR';
      const fs = this.almacen.lista('facturas').filter((x) => x.estaEmitida() && x.moneda === moneda && (!f.idCliente || x.idCliente === f.idCliente));
      const delPeriodo = fs.filter((x) => x.fechaEmision >= ini && x.fechaEmision <= fin);
      const pendientes = fs.filter((x) => x.estaPendienteDeCobro());
      const vencidas = pendientes.filter((x) => x.estaVencida(this.hoy));
      const conc = this.almacen.lista('conciliaciones').filter((c) => !c.revertida && c.fecha.slice(0, 10) >= ini && c.fecha.slice(0, 10) <= fin && fs.some((x) => x.id === c.idFactura));
      const sum = (l) => Dinero.sumarTodos(l, moneda);
      const facturado = sum(delPeriodo.map((x) => x.total));
      const obj = this.almacen.lista('objetivos').find((o) => o.periodo === periodo);
      const tramo = (min, max) => vencidas.filter((x) => { const d = Fecha.diasEntre(x.fechaVencimiento, this.hoy); return d >= min && (max === null || d <= max); });
      const porCentro = this.almacen.lista('centrosCoste').map((cc) => ({ nombre: cc.nombre, facturado: sum(delPeriodo.filter((x) => this.almacen.cliente(x.idCliente).idCentroCoste === cc.id).map((x) => x.total)) }));
      return {
        periodo, nombrePeriodo: Fecha.nombrePeriodo(periodo), moneda,
        cifras: {
          facturado: { valor: facturado, n: delPeriodo.length }, cobrado: { valor: sum(conc.map((c) => c.importeAsignado)), n: conc.length },
          pendiente: { valor: sum(pendientes.map((x) => x.saldoPendiente)), n: pendientes.length }, vencido: { valor: sum(vencidas.map((x) => x.saldoPendiente)), n: vencidas.length },
        },
        objetivo: obj ? { valor: obj.valor, cumplimiento: obj.valor.esPositivo() ? Math.round((facturado.centimos * 100) / obj.valor.centimos) : 0 } : null,
        antiguedad: (() => {
          const t = [['1 a 30 días', tramo(1, 30)], ['31 a 60 días', tramo(31, 60)], ['Más de 60 días', tramo(61, null)]].map(([n, l]) => ({ nombre: n, valor: sum(l.map((x) => x.saldoPendiente)), n: l.length }));
          const max = Math.max(1, ...t.map((x) => x.valor.centimos));
          return t.map((x) => ({ ...x, proporcion: Math.round((x.valor.centimos * 100) / max) })); // ancho relativo de la barra (0-100)
        })(),
        porCentro,
        clientes: this.almacen.lista('clientes').map((c) => ({ id: c.id, nombre: c.nombreComercial })),
      };
    }
    /** UR-04: detalle exacto de cada cifra del dashboard. */
    detalleCifra(clave, f = {}) {
      this._comprobar('dashboard.consultar');
      const periodo = f.periodo || Fecha.periodo(this.hoy);
      const ini = Fecha.inicioPeriodo(periodo), fin = Fecha.finPeriodo(periodo);
      const fs = this.almacen.lista('facturas').filter((x) => x.estaEmitida() && x.moneda === 'EUR' && (!f.idCliente || x.idCliente === f.idCliente));
      const fila = (x, importe) => ({ factura: x, cliente: this.nombreCliente(x.idCliente), importe, estado: x.estadoVisible(this.hoy) });
      if (clave === 'facturado') return fs.filter((x) => x.fechaEmision >= ini && x.fechaEmision <= fin).map((x) => fila(x, x.total));
      if (clave === 'pendiente') return fs.filter((x) => x.estaPendienteDeCobro()).map((x) => fila(x, x.saldoPendiente));
      if (clave === 'vencido') return fs.filter((x) => x.estaVencida(this.hoy)).map((x) => fila(x, x.saldoPendiente));
      if (clave === 'cobrado') return this.almacen.lista('conciliaciones').filter((c) => !c.revertida && c.fecha.slice(0, 10) >= ini && c.fecha.slice(0, 10) <= fin)
        .map((c) => ({ c, x: this.almacen.factura(c.idFactura) })).filter(({ x }) => fs.includes(x)).map(({ c, x }) => fila(x, c.importeAsignado));
      throw new ErrorNegocio('Cifra desconocida.');
    }

    /* =========================================================== UI-21 objetivos y centros de coste (CU-28) */
    objetivosYCentros() {
      this._comprobar('objetivos.gestionar');
      return {
        objetivos: [...this.almacen.lista('objetivos')].sort((a, b) => b.periodo.localeCompare(a.periodo)),
        historial: this.almacen.lista('auditoria').filter((a) => a.entidad === 'ObjetivoFacturacion').map((a) => ({ evento: a, autor: this.nombreUsuario(a.idAutor) })).reverse(),
        centros: this.almacen.lista('centrosCoste').map((cc) => ({ centro: cc, clientes: this.almacen.lista('clientes').filter((c) => c.idCentroCoste === cc.id).length })),
      };
    }
    /** FR-41: cada modificación queda registrada con usuario, fecha y valores anterior y nuevo. */
    guardarObjetivo(periodo, valor) {
      this._comprobar('objetivos.gestionar');
      if (!/^\d{4}-\d{2}$/.test(String(periodo))) throw new ErrorNegocio('Periodo no válido.', 'periodo');
      const v = Dinero.parsear(valor);
      if (!v || !v.esPositivo()) throw new ErrorNegocio('Objetivo mayor que 0.', 'valor');
      let o = this.almacen.lista('objetivos').find((x) => x.periodo === periodo);
      if (o) { const anterior = o.modificar(v); this._auditar('Modificar objetivo ' + periodo, 'ObjetivoFacturacion', o.id, { valor: anterior.aDecimal() }, { valor: v.aDecimal() }); }
      else { o = this.almacen.agregar('objetivos', new ObjetivoFacturacion({ id: this.almacen.nuevoId('ob'), periodo, valor: v })); this._auditar('Crear objetivo ' + periodo, 'ObjetivoFacturacion', o.id, null, { valor: v.aDecimal() }); }
      this._guardar();
      return o;
    }
    crearCentroCoste(nombre, tipo) {
      this._comprobar('objetivos.gestionar');
      if (!String(nombre || '').trim()) throw new ErrorNegocio('Indica el nombre.', 'nombre');
      if (this.almacen.lista('centrosCoste').some((c) => c.nombre.toLowerCase() === String(nombre).trim().toLowerCase())) throw new ErrorNegocio('Ya existe un centro con ese nombre.', 'nombre');
      const c = this.almacen.agregar('centrosCoste', new CentroCoste({ id: this.almacen.nuevoId('cc'), nombre, tipo }));
      this._auditar('Crear centro de coste', 'CentroCoste', c.id, null, { nombre: c.nombre });
      this._guardar();
      return c;
    }
    renombrarCentroCoste(id, nombre) {
      this._comprobar('objetivos.gestionar');
      const c = this.almacen.buscar('centrosCoste', id); if (!c) throw new ErrorNegocio('Centro no encontrado.');
      const antes = c.nombre; c.renombrar(nombre);
      this._auditar('Renombrar centro de coste', 'CentroCoste', c.id, { nombre: antes }, { nombre: c.nombre });
      this._guardar();
    }
    alternarCentroCoste(id) {
      this._comprobar('objetivos.gestionar');
      const c = this.almacen.buscar('centrosCoste', id); if (!c) throw new ErrorNegocio('Centro no encontrado.');
      c.activo = !c.activo; this._auditar((c.activo ? 'Activar' : 'Desactivar') + ' centro de coste', 'CentroCoste', c.id); this._guardar();
    }

    /* =========================================================== UI-22 alertas (CU-24) */
    reglasAlerta() { this._comprobar('alertas.configurar'); return this.almacen.lista('reglasAlerta').map((r) => ({ regla: r, casos: r.evaluar(this.almacen.lista('facturas'), this.almacen.lista('clientes'), this.hoy).length })); }
    guardarReglaAlerta(d) {
      this._comprobar('alertas.configurar');
      const e = ReglaAlerta.validar(d); const campo = Object.keys(e)[0];
      if (campo) throw new ErrorNegocio(e[campo], campo);
      const umbral = d.tipo === TipoAlerta.IMPORTE_PENDIENTE ? Dinero.parsear(d.umbral).aDecimal() : String(Number(d.umbral));
      let r = d.id && this.almacen.buscar('reglasAlerta', d.id);
      if (r) { const antes = { umbral: r.umbral, activa: r.activa }; r.umbral = umbral; r.activa = d.activa !== false; r.avisados = {}; this._auditar('Modificar alerta', 'ReglaAlerta', r.id, antes, { umbral, activa: r.activa }); }
      else { r = this.almacen.agregar('reglasAlerta', new ReglaAlerta({ id: this.almacen.nuevoId('al'), tipo: d.tipo, umbral, activa: d.activa !== false })); this._auditar('Crear alerta', 'ReglaAlerta', r.id, null, { tipo: r.tipo, umbral }); }
      this._guardar();
      return r;
    }
    eliminarReglaAlerta(id) { this._comprobar('alertas.configurar'); const r = this.almacen.buscar('reglasAlerta', id); if (r) { this.almacen.quitar('reglasAlerta', r); this._auditar('Eliminar alerta', 'ReglaAlerta', id); this._guardar(); } }
    /** CU-23: el planificador evalúa las reglas; cada caso se avisa una vez al responsable del cliente. */
    evaluarAlertas() {
      this._comprobar('alertas.configurar');
      let n = 0;
      this.almacen.lista('reglasAlerta').forEach((r) => r.evaluar(this.almacen.lista('facturas'), this.almacen.lista('clientes'), this.hoy).forEach((caso) => {
        if (r.avisados[caso.clave]) return;
        r.avisados[caso.clave] = this.hoy;
        const c = this.almacen.cliente(caso.idCliente);
        this._notificar(c.idResponsable, CategoriaNotificacion.ALERTAS, 'Alerta: ' + caso.texto, caso.idFactura ? { tipo: 'Factura', id: caso.idFactura } : { tipo: 'Cliente', id: caso.idCliente }, true);
        n += 1;
      }));
      this._guardar();
      return n;
    }

    /* =========================================================== UI-23 plantillas (CU-22) */
    plantillas() {
      this._comprobar('plantillas.gestionar');
      return this.almacen.lista('plantillas').filter((p) => p.activa).sort((a, b) => a.tipo.localeCompare(b.tipo) || a.idioma.localeCompare(b.idioma));
    }
    versionesPlantilla(id) {
      this._comprobar('plantillas.gestionar');
      const p = this.almacen.buscar('plantillas', id); if (!p) throw new ErrorNegocio('Plantilla no encontrada.');
      return this.almacen.lista('plantillas').filter((x) => x.tipo === p.tipo && x.idioma === p.idioma).sort((a, b) => b.version - a.version).map((x) => ({ plantilla: x, autor: this.nombreUsuario(x.idAutor) }));
    }
    /** FR-26: la vista previa avisa si falta o sobra alguna variable. */
    previsualizarPlantilla(asunto, contenido) {
      this._comprobar('plantillas.gestionar');
      const tmp = new PlantillaComunicacion({ asunto, contenido });
      return tmp.previsualizar({ empresa: 'Alfa Renovables S.L.', contacto: 'Luis Mora', numero: 'F2026-000123', importe: '1.210,00 EUR', vencimiento: '01/12/2026', responsable: 'Ana Ruiz', emisor: ConfiguracionSistema.obtenerInstancia().datosEmisor });
    }
    guardarPlantilla(id, asunto, contenido) {
      const u = this._comprobar('plantillas.gestionar');
      const p = this.almacen.buscar('plantillas', id); if (!p || !p.activa) throw new ErrorNegocio('Edita la versión vigente de la plantilla.');
      const n = p.nuevaVersion(this.almacen.nuevoId('pl'), asunto, contenido, this.reloj.ahora(), u.id);
      this.almacen.agregar('plantillas', n);
      this._auditar('Nueva versión de plantilla', 'PlantillaComunicacion', n.id, { version: p.version }, { version: n.version, tipo: n.tipo, idioma: n.idioma });
      this._guardar();
      return n;
    }

    /* =========================================================== UI-24 usuarios y asignación (CU-31) */
    usuarios() {
      this._comprobar('usuarios.gestionar');
      return this.almacen.lista('usuarios').map((x) => ({ usuario: x, clientes: this.almacen.lista('clientes').filter((c) => c.idResponsable === x.id).length, token: (this.almacen.lista('tokens').find((t) => t.idUsuario === x.id && t.tipo === 'ACTIVACION' && !t.usado) || {}).token || null }));
    }
    _comprobarGestionUsuarios(u, rolDestino) {
      if (!u.esSuperadministrador() && !u.puedeGestionarUsuarios) throw new ErrorPermiso('tu perfil de Administrador no tiene permiso para gestionar usuarios (UR-06)');
      if (rolDestino === 'Superadministrador' && !u.esSuperadministrador()) throw new ErrorPermiso('solo un Superadministrador puede asignar ese perfil');
    }
    invitarUsuario(nombre, correo, rol) {
      const u = this._comprobar('usuarios.gestionar');
      this._comprobarGestionUsuarios(u, rol);
      if (!String(nombre || '').trim()) throw new ErrorNegocio('Indica el nombre.', 'nombre');
      if (!ConfiguracionSistema.obtenerInstancia().admiteCorreo(correo)) throw new ErrorNegocio('El correo debe ser del dominio corporativo @' + ConfiguracionSistema.obtenerInstancia().dominioCorporativo + ' (FR-06).', 'correo');
      if (this.almacen.usuarioPorCorreo(correo)) throw new ErrorNegocio('Ya existe un usuario con ese correo.', 'correo');
      const n = this.almacen.agregar('usuarios', Usuario.crear(rol, { id: this.almacen.nuevoId('u'), nombre: String(nombre).trim(), correoCorporativo: correo, estado: EstadoUsuario.INVITADO }));
      const token = 'act-' + n.id + '-' + Math.random().toString(36).slice(2, 8);
      this.almacen.agregar('tokens', { id: token, token, tipo: 'ACTIVACION', idUsuario: n.id, caduca: Fecha.sumarDias(this.hoy, 7), usado: false });
      this._auditar('Invitar usuario', 'Usuario', n.id, null, { correo: n.correoCorporativo, rol });
      this._guardar();
      return { usuario: n, enlace: '#/activar/' + token };
    }
    cambiarRol(idUsuario, rol) {
      const u = this._comprobar('usuarios.gestionar');
      const x = this.almacen.usuario(idUsuario); if (!x) throw new ErrorNegocio('Usuario no encontrado.');
      this._comprobarGestionUsuarios(u, rol);
      if (x.id === u.id) throw new ErrorNegocio('No puedes cambiar tu propio perfil.');
      if (x.esSuperadministrador() && !u.esSuperadministrador()) throw new ErrorPermiso('no puedes cambiar el perfil de un Superadministrador');
      const antes = x.rol;
      const nuevo = Usuario.conRol(x, rol);
      this.almacen.reemplazar('usuarios', x, nuevo);
      this._auditar('Cambiar perfil', 'Usuario', x.id, { rol: antes }, { rol });
      this._guardar();
      return nuevo;
    }
    /** FR-07: se desactiva sin borrar el rastro; sus clientes deben reasignarse antes. */
    desactivarUsuario(idUsuario) {
      const u = this._comprobar('usuarios.gestionar');
      const x = this.almacen.usuario(idUsuario); if (!x) throw new ErrorNegocio('Usuario no encontrado.');
      this._comprobarGestionUsuarios(u, x.rol);
      if (x.id === u.id) throw new ErrorNegocio('No puedes desactivar tu propia cuenta.');
      const n = this.almacen.lista('clientes').filter((c) => c.idResponsable === x.id).length;
      if (n) throw new ErrorNegocio('Reasigna antes sus ' + n + ' clientes (UI-25).');
      x.desactivar();
      this._auditar('Desactivar usuario', 'Usuario', x.id);
      this._guardar();
    }
    reactivarUsuario(idUsuario) {
      const u = this._comprobar('usuarios.gestionar');
      const x = this.almacen.usuario(idUsuario); if (!x) throw new ErrorNegocio('Usuario no encontrado.');
      this._comprobarGestionUsuarios(u, x.rol);
      x.reactivar(); this._auditar('Reactivar usuario', 'Usuario', x.id); this._guardar();
    }

    /* =========================================================== UI-25 acción masiva (CU-32, Client de PD-07) */
    /** Crea el comando y muestra el alcance exacto antes de ejecutar (FR-31). FE-2: excluye lo no permitido. */
    prepararAccionMasiva(tipo, idsClientes, parametro) {
      const u = this._comprobar('accionesMasivas.ejecutar');
      const permitidos = [], excluidos = [];
      [...new Set(idsClientes || [])].forEach((id) => {
        const c = this.almacen.cliente(id);
        if (!c) excluidos.push({ id, nombre: id, motivo: 'no existe' });
        else if (!Permisos.veCliente(u, c)) excluidos.push({ id, nombre: c.nombreComercial, motivo: 'sin permiso' });
        else if (tipo === 'REASIGNAR_CLIENTES' && c.idResponsable === parametro) excluidos.push({ id, nombre: c.nombreComercial, motivo: 'ya es su responsable' });
        else permitidos.push(c.id);
      });
      let accion;
      const base = { id: this.almacen.nuevoId('am'), idsElementos: permitidos, idSolicitante: u.id, fecha: this.reloj.ahora(), altoImpacto: permitidos.length > UMBRAL_ALTO_IMPACTO };
      if (tipo === 'REASIGNAR_CLIENTES') {
        const dest = this.almacen.usuario(parametro);
        if (!dest || dest.estado !== EstadoUsuario.ACTIVO) throw new ErrorNegocio('Elige un responsable activo.', 'parametro');
        accion = new ReasignarClientes({ ...base, idNuevoResponsable: dest.id, nombreNuevoResponsable: dest.nombre });
      } else if (tipo === 'ETIQUETAR_CLIENTES') {
        if (!String(parametro || '').trim()) throw new ErrorNegocio('Escribe la etiqueta.', 'parametro');
        accion = new EtiquetarClientes({ ...base, etiqueta: parametro });
      } else throw new ErrorNegocio('Acción no válida.');
      return { accion, alcance: accion.mostrarAlcance(), excluidos, descripcion: accion.descripcion(), altoImpacto: accion.altoImpacto, umbralAltoImpacto: UMBRAL_ALTO_IMPACTO };
    }
    /** Ejecuta (todo o nada) o, si es de alto impacto, la deja pendiente de la aprobación de otra persona. */
    ejecutarAccionMasiva(tipo, idsClientes, parametro, confirmacion) {
      const u = this._comprobar('accionesMasivas.ejecutar');
      const p = this.prepararAccionMasiva(tipo, idsClientes, parametro);
      if (p.alcance === 0) throw new ErrorNegocio('Selecciona al menos un cliente permitido (CU-32 FE-1).');
      if (Number(confirmacion) !== p.alcance) throw new ErrorNegocio('Confirma escribiendo el número exacto de clientes afectados (' + p.alcance + ').', 'confirmacion');
      if (p.altoImpacto) {
        this.almacen.agregar('accionesMasivas', p.accion);
        this._notificarAdministradores(CategoriaNotificacion.APROBACIONES, 'Acción masiva pendiente de aprobar: ' + p.descripcion, { tipo: 'AccionMasiva', id: p.accion.id }, u.id);
        this._auditar('Solicitar acción masiva de alto impacto', 'AccionMasiva', p.accion.id, null, { descripcion: p.descripcion });
        this._guardar();
        return { accion: p.accion, pendiente: true };
      }
      this.ejecutor.ejecutar(p.accion, this._receptores(p.accion), u); // lanza y revierte todo si falla (FE-3)
      this._guardar();
      return { accion: p.accion, pendiente: false };
    }
    aprobarAccionMasiva(id) {
      const u = this._comprobar('accionesMasivas.ejecutar');
      const a = this._accion(id);
      this.ejecutor.ejecutar(a, this._receptores(a), this.almacen.usuario(a.idSolicitante), u);
      this._notificar(a.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Acción masiva aprobada por ' + u.nombre + ' y ejecutada: ' + a.descripcion(), { tipo: 'AccionMasiva', id: a.id });
      this._guardar();
      return a;
    }
    rechazarAccionMasiva(id, motivo) {
      const u = this._comprobar('accionesMasivas.ejecutar');
      const a = this._accion(id);
      if (a.idSolicitante === u.id) throw new ErrorPermiso('no puedes decidir tu propia solicitud (BR-12)');
      a.estado = EstadoAccionMasiva.CANCELADA; a.error = 'Rechazada: ' + motivo;
      this._notificar(a.idSolicitante, CategoriaNotificacion.APROBACIONES, 'Acción masiva rechazada: ' + motivo, { tipo: 'AccionMasiva', id: a.id });
      this._auditar('Rechazar acción masiva', 'AccionMasiva', a.id, null, { motivo });
      this._guardar();
    }
    deshacerAccionMasiva(id) {
      const u = this._comprobar('accionesMasivas.ejecutar');
      const a = this._accion(id);
      this.ejecutor.deshacer(a, this._receptores(a), u);
      this._guardar();
      return a;
    }
    historialAcciones() {
      this._comprobar('accionesMasivas.ejecutar');
      return [...this.almacen.lista('accionesMasivas')].reverse().map((a) => ({ accion: a, solicitante: this.nombreUsuario(a.idSolicitante), aprobador: a.idAprobador ? this.nombreUsuario(a.idAprobador) : '' }));
    }
    _accion(id) { const a = this.almacen.buscar('accionesMasivas', id); if (!a) throw new ErrorNegocio('Acción no encontrada.'); return a; }
    _receptores(a) { return a.idsElementos.map((id) => this.almacen.cliente(id)).filter(Boolean); }

    /* =========================================================== UI-26 monitorización (CU-33) y simulador */
    monitorizacion() {
      this._comprobar('monitorizacion.consultar');
      const ej = [...this.almacen.lista('ejecuciones')].sort((a, b) => b.inicio.localeCompare(a.inicio));
      const coms = this.almacen.lista('comunicaciones');
      const emitidasMes = this.almacen.lista('facturas').filter((f) => f.fechaEmision && Fecha.periodo(f.fechaEmision) === Fecha.periodo(this.hoy));
      return {
        ultimaGeneracion: ej.find((e) => e.tipo === TipoEjecucion.GENERACION_RECURRENTE) || null,
        ultimaCopia: ej.find((e) => e.tipo === TipoEjecucion.COPIA_SEGURIDAD && e.estado === EstadoEjecucion.COMPLETADA) || null,
        ejecuciones: ej.slice(0, 12),
        cola: coms.filter((c) => c.estado === EstadoComunicacion.EN_COLA),
        errores: [...this.almacen.lista('erroresIntegracion')].reverse().slice(0, 10),
        recientes: [...coms].reverse().filter((c) => c.canal === 'EMAIL').slice(0, 10),
        proveedores: { stripe: this.almacen.externos.stripe.disponible !== false, revolut: this.almacen.externos.revolut.disponible !== false, correo: this.almacen.externos.correo.disponible !== false },
        // FR-38: métricas agregadas, sin identificar a los empleados.
        metricas: { facturasEmitidasMes: emitidasMes.length, comunicacionesEnviadas: coms.filter((c) => c.estado !== EstadoComunicacion.EN_COLA).length, rebotes: coms.filter((c) => c.estado === EstadoComunicacion.REBOTADA).length, erroresIntegracion: this.almacen.lista('erroresIntegracion').length },
        periodoActual: Fecha.periodo(this.hoy), periodoSiguiente: Fecha.periodoSiguiente(Fecha.periodo(this.hoy)),
      };
    }
    simularAvisoCorreo(idComunicacion, estadoProveedor) { this._comprobar('monitorizacion.consultar'); return this.facturacion.procesarAvisoCorreo(idComunicacion, estadoProveedor); }
    alternarProveedorCorreo(disponible) { this._comprobar('monitorizacion.consultar'); this.almacen.externos.correo.disponible = !!disponible; this._guardar(); }
    copiaDeSeguridad() {
      this._comprobar('monitorizacion.consultar');
      const e = this.almacen.agregar('ejecuciones', new EjecucionTarea({ id: this.almacen.nuevoId('ej'), tipo: TipoEjecucion.COPIA_SEGURIDAD, inicio: this.reloj.ahora() }));
      e.terminar(this.reloj.ahora(), 'Copia completa (' + Math.round(this.almacen.serializar().length / 1024) + ' KB)');
      this._guardar();
      return e;
    }

    /* =========================================================== UI-27 auditoría (CU-34) */
    auditoria(f = {}) {
      this._comprobar('auditoria.consultar');
      const t = String(f.texto || '').toLowerCase();
      return [...this.almacen.lista('auditoria')].sort((a, b) => b.fechaHora.localeCompare(a.fechaHora))
        .map((e) => ({ evento: e, autor: this.nombreUsuario(e.idAutor) }))
        .filter(({ evento: e, autor }) => (!f.idAutor || e.idAutor === f.idAutor) && (!f.entidad || e.entidad === f.entidad)
          && (!f.desde || e.fechaHora.slice(0, 10) >= f.desde) && (!f.hasta || e.fechaHora.slice(0, 10) <= f.hasta)
          && (!t || (e.accion + ' ' + e.entidad + ' ' + autor + ' ' + JSON.stringify(e.valoresNuevos || '')).toLowerCase().includes(t)));
    }
    exportarAuditoria(f = {}) {
      const filas = this.auditoria(f).map(({ evento: e, autor }) => [e.fechaHora, autor, e.accion, e.entidad, e.idEntidad || '', JSON.stringify(e.valoresAnteriores || ''), JSON.stringify(e.valoresNuevos || ''), e.idError || '']);
      const celda = (c) => { const s = String(c ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      return '﻿' + [['Fecha', 'Usuario', 'Acción', 'Entidad', 'Id', 'Antes', 'Después', 'Error'], ...filas].map((r) => r.map(celda).join(';')).join('\n');
    }

    /* =========================================================== UI-28 configuración (CU-35, CU-36, PD-05) */
    configuracion() {
      this._comprobar('configuracion.modificar');
      return { fila: ConfiguracionSistema.obtenerInstancia().aFila(), series: this.almacen.lista('series'), impuestos: this.almacen.lista('impuestos'), rangos: this.almacen.lista('rangosTarifa') };
    }
    /** Guarda la fila y llama a recargar(): todos los módulos ven los valores nuevos (misma instancia). */
    guardarConfiguracion(fila) {
      this._comprobar('configuracion.modificar');
      const cfg = ConfiguracionSistema.obtenerInstancia();
      const nueva = { ...cfg.aFila(), ...fila };
      if (fila.umbralImporteAlto !== undefined) { const d = Dinero.parsear(fila.umbralImporteAlto); nueva.umbralImporteAlto = d ? d.aDecimal() : String(fila.umbralImporteAlto); }
      if (fila.umbralDescuento !== undefined) nueva.umbralDescuento = String(fila.umbralDescuento).replace(',', '.');
      const e = ConfiguracionSistema.validar(nueva); const campo = Object.keys(e)[0];
      if (campo) throw new ErrorNegocio(e[campo], campo);
      const antes = cfg.aFila();
      this.almacen.configuracion = nueva;
      cfg.recargar(nueva);
      const cambios = Object.keys(nueva).filter((k) => String(antes[k]) !== String(nueva[k]));
      this._auditar('Modificar configuración', 'ConfiguracionSistema', 1, Object.fromEntries(cambios.map((k) => [k, antes[k]])), Object.fromEntries(cambios.map((k) => [k, nueva[k]])));
      this._guardar();
      return cambios;
    }
    guardarSerie(d) {
      this._comprobar('configuracion.modificar');
      if (!/^[A-Z0-9-]{1,12}$/i.test(String(d.prefijo || ''))) throw new ErrorNegocio('Prefijo de hasta 12 letras, números o guiones.', 'prefijo');
      const s = this.almacen.agregar('series', new SerieFacturacion({ id: this.almacen.nuevoId('se'), codigo: d.codigo || d.prefijo, prefijo: d.prefijo }));
      this._auditar('Crear serie', 'SerieFacturacion', s.id, null, { prefijo: s.prefijo });
      this._guardar();
      return s;
    }
    guardarImpuesto(d) {
      this._comprobar('configuracion.modificar');
      let f; try { f = Dinero.fraccion(d.porcentaje); } catch (x) { f = null; }
      if (!f || f.num < 0n || f.num > 100n * f.den || !String(d.nombre || '').trim()) throw new ErrorNegocio('Nombre y porcentaje entre 0 y 100.', 'porcentaje');
      const i = this.almacen.agregar('impuestos', new Impuesto({ id: this.almacen.nuevoId('iv'), nombre: d.nombre, porcentaje: String(d.porcentaje).replace(',', '.') }));
      this._auditar('Crear impuesto', 'Impuesto', i.id, null, { nombre: i.nombre, porcentaje: i.porcentaje });
      this._guardar();
      return i;
    }
    /** FR-17: cambiar la tabla de tarifas no reescribe facturas emitidas (solo se usa en revisiones futuras). */
    guardarRangoTarifa(id, precio) {
      this._comprobar('configuracion.modificar');
      const r = this.almacen.buscar('rangosTarifa', id); if (!r) throw new ErrorNegocio('Rango no encontrado.');
      const p = Dinero.parsear(precio); if (!p || !p.esPositivo()) throw new ErrorNegocio('Precio mayor que 0.', 'precio');
      const antes = r.precio; r.precio = p; r.fechaEfecto = this.hoy;
      this._auditar('Cambiar tabla de tarifas', 'RangoTarifa', r.id, { precio: antes.aDecimal() }, { precio: p.aDecimal() });
      this._guardar();
    }
  }

  T.FachadaAdministracion = FachadaAdministracion;
  void RangoTarifa;
})(typeof module === 'object' ? (module.exports = globalThis.Turbine = globalThis.Turbine || {}) : (window.Turbine = window.Turbine || {}));
