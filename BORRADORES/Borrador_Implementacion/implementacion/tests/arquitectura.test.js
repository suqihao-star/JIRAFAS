/* Separación de capas (requisito 2) e importes sin coma flotante (NFR-06), comprobados sobre el código fuente. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const raiz = path.join(__dirname, '..');
const leer = (dir) => fs.readdirSync(path.join(raiz, dir), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => ({ ruta: path.join(dir, f), texto: fs.readFileSync(path.join(raiz, dir, f), 'utf8') }));
// Quita comentarios y la envoltura común de los módulos (export para Node o window.Turbine en el navegador).
const sinComentarios = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/^\}\)\(typeof module.*$/m, '');

test('Las vistas no tocan localStorage ni el dominio: solo llaman a las fachadas (V.F.*)', () => {
  for (const { ruta, texto } of leer('views')) {
    const t = sinComentarios(texto);
    assert.ok(!/localStorage|sessionStorage/.test(t), ruta + ' usa el almacenamiento');
    const usos = t.match(/Turbine\.[A-Za-z]+/g) || [];
    assert.deepEqual([...new Set(usos)].filter((u) => !['Turbine.ErrorNegocio', 'Turbine.ErrorPermiso'].includes(u)), [], ruta + ' usa clases del dominio');
    assert.ok(!/\.almacen\b|\.ctx\b/.test(t), ruta + ' accede al almacén o al contexto');
  }
});

test('localStorage solo aparece en la clase de almacenamiento (AlmacenLocal)', () => {
  const con = leer('src').filter(({ texto }) => /localStorage/.test(sinComentarios(texto))).map((f) => f.ruta);
  assert.deepEqual(con, [path.join('src', 'almacenamiento', 'Almacen.js')]);
});

test('El dominio no usa el almacenamiento ni la interfaz', () => {
  for (const { ruta, texto } of leer('src/dominio')) {
    const t = sinComentarios(texto);
    assert.ok(!/localStorage|document\.|window\.|Fachada/.test(t), ruta);
  }
});

test('Los importes no se calculan con decimales en coma flotante (NFR-06)', () => {
  for (const { ruta, texto } of [...leer('src'), ...leer('views')]) {
    const t = sinComentarios(texto);
    assert.ok(!/parseFloat|toFixed\(/.test(t), ruta + ' usa parseFloat o toFixed');
  }
});
