/* Utilidades generales: formato, fechas, escape y descargas. */
'use strict';
const T = (window.T = {});

// Fecha de trabajo de la demostración. Por defecto, la de los bocetos (martes 8 de diciembre de 2026);
// se puede avanzar desde la Ayuda para ver la generación mensual, las pausas y los recordatorios programados.
T.DEMO_START = '2026-12-08';
Object.defineProperty(T, 'TODAY', { get: () => (T.db && T.db.today) || T.DEMO_START });

T.esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

T.r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// 1234.5 -> "1.234,50"
T.money = (n, cur) => {
  const v = T.r2(n || 0);
  const neg = v < 0;
  let [i, d] = Math.abs(v).toFixed(2).split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (neg ? '-' : '') + i + ',' + d + (cur ? ' ' + cur : '');
};

// "1.234,50" | "1234.5" | "1.500" -> número
// Solo admite números finitos con formato español (1.234,56) o con punto decimal (1234.56).
T.num = (s) => {
  if (typeof s === 'number') return Number.isFinite(s) ? s : NaN;
  s = String(s ?? '').trim().replace(/\s|EUR|€|%/gi, '');
  if (!s) return NaN;
  if (/^-?\d{1,3}(\.\d{3})*(,\d+)?$/.test(s) || /^-?\d+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (!/^-?\d+(\.\d+)?$/.test(s)) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};
// Número dentro de un rango; NaN si no cumple.
T.numIn = (s, min, max) => { const n = T.num(s); return Number.isFinite(n) && n >= min && n <= max ? n : NaN; };

T.pad = (n, w = 6) => String(n).padStart(w, '0');

/* Fechas en formato ISO (AAAA-MM-DD), siempre en UTC para evitar saltos de zona horaria. */
T.date = (iso) => new Date(iso.slice(0, 10) + 'T00:00:00Z');
T.iso = (d) => d.toISOString().slice(0, 10);
T.addDays = (iso, n) => { const d = T.date(iso); d.setUTCDate(d.getUTCDate() + Number(n)); return T.iso(d); };
T.addMonths = (iso, n) => { const d = T.date(iso); d.setUTCMonth(d.getUTCMonth() + Number(n)); return T.iso(d); };
T.daysBetween = (a, b) => Math.round((T.date(b) - T.date(a)) / 86400000);
T.dm = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) : '');
T.dmy = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '');
T.dmHm = (ts) => (ts ? T.dm(ts) + ' ' + ts.slice(11, 16) : '');
T.dmyHm = (ts) => (ts ? T.dmy(ts) + ' ' + ts.slice(11, 16) : '');
T.now = () => {
  const d = new Date();
  return T.TODAY + 'T' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};
T.MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
T.DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
T.longDate = (iso) => {
  const d = T.date(iso);
  return T.DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + T.MONTHS[d.getUTCMonth()];
};
T.monthName = (ym) => { const m = T.MONTHS[Number(ym.slice(5, 7)) - 1]; return m[0].toUpperCase() + m.slice(1) + ' ' + ym.slice(0, 4); };
T.daysInMonth = (iso) => { const d = T.date(iso); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); };

T.uid = (p = 'id') => p + '-' + Math.random().toString(36).slice(2, 9);

T.initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

T.norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

T.isEmail = (s) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(s).trim());
// NIF/CIF español sencillo: letra + 8 dígitos o 8 dígitos + letra (o NIE X/Y/Z).
T.isNif = (s) => /^([A-HJ-NP-SUVW]\d{8}|\d{8}[A-Z]|[XYZ]\d{7}[A-Z])$/i.test(String(s).trim());

T.download = (name, content, mime = 'text/plain;charset=utf-8') => {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
};

T.csv = (rows) =>
  '﻿' + rows.map((r) => r.map((c) => {
    const s = String(c ?? '');
    return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(';')).join('\n');

// Lee CSV con comillas. Lanza un error si hay comillas sin cerrar.
T.parseCsv = (text) => {
  text = text.replace(/^﻿/, '');
  const sep = (text.split('\n')[0].match(/;/g) || []).length >= (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  if (q) { const e = new Error('Hay unas comillas sin cerrar a partir de la fila ' + (rows.length + 1) + '. Revisa el archivo.'); e.row = rows.length + 1; throw e; }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows;
};

// Plantillas: sustituye {variable}
T.fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
T.varsIn = (tpl) => [...new Set((String(tpl).match(/\{(\w+)\}/g) || []).map((m) => m.slice(1, -1)))];
