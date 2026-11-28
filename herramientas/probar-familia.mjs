// Prueba las reglas de la alcancía de la familia (motor/familia.mjs). No toca la red ni la IA.
// Uso: node herramientas/probar-familia.mjs

import { test } from "node:test";
import assert from "node:assert/strict";
import { proponerAportes, revisarGasto, aprobadoresNecesarios, faltanPorAprobar, resumen, categoriaPermitida, MONEDA_DE_PAIS, MONEDA_DE_FACTURA } from "../motor/familia.mjs";

const cerca = (a, b, margen = 1e-6) => assert.ok(Math.abs(a - b) <= margen, `${a} no está cerca de ${b}`);

const alcancia = {
  categorias: ["materiales de construcción", "mano de obra", "transporte"],
  tope: 400,
  duenia: "laura",
  miembros: [
    { id: "laura", nombre: "Laura", rol: "aporta" },
    { id: "andres", nombre: "Andrés", rol: "aporta" },
    { id: "rosa", nombre: "Rosa", rol: "gasta" },
  ],
};

const ferreteria = {
  es_factura: true,
  legible: "bien",
  comercio: "Ferretería El Alero S.A.S.",
  fecha: "2026-11-27",
  items: [
    { descripcion: "Teja ondulada", cantidad: 14, valor: 544600 },
    { descripcion: "Cemento gris", cantidad: 6, valor: 207000 },
    { descripcion: "Caballete", cantidad: 3, valor: 65400 },
    { descripcion: "Manto asfáltico", cantidad: 2, valor: 192000 },
    { descripcion: "Tornillos", cantidad: 1, valor: 27000 },
  ],
  subtotal: 870588,
  impuestos: 165412,
  total: 1036000,
  moneda: "COP",
  categoria: "Materiales de construccion",
  coincide: "si",
};

const revisar = (cambios = {}, extra = {}) => revisarGasto({ lectura: { ...ferreteria, ...cambios }, alcancia, costo: 301, saldo: 600, ...extra });
const chequeo = (r, id) => r.chequeos.find((c) => c.id === id);

test("el aporte justo pide el mismo porcentaje del ingreso a todos y suma la meta", () => {
  const p = proponerAportes({
    meta: 600,
    miembros: [
      { id: "laura", nombre: "Laura", ingreso: 3200, ingresoEnBase: 3200 },
      { id: "andres", nombre: "Andrés", ingreso: 1100000, ingresoEnBase: 1046.34 },
    ],
  });
  cerca(p.proporcion, 600 / 4246.34);
  cerca(p.aportes[0].aporte / 3200, p.aportes[1].aporte / 1100000);
  cerca(p.aportes[0].llega + p.aportes[1].llega, 600);
  assert.equal(p.alcanza, true);
});

test("el aporte justo muestra cuánto pesaría poner partes iguales", () => {
  const p = proponerAportes({
    meta: 600,
    miembros: [
      { id: "a", ingreso: 3000, ingresoEnBase: 3000 },
      { id: "b", ingreso: 1000, ingresoEnBase: 1000 },
    ],
  });
  cerca(p.aportes[0].proporcionSiIguales, 0.1);
  cerca(p.aportes[1].proporcionSiIguales, 0.3);
  cerca(p.proporcion, 0.15);
});

test("el aporte justo avisa cuando la meta no cabe en los ingresos", () => {
  const p = proponerAportes({ meta: 5000, miembros: [{ id: "a", ingreso: 1000, ingresoEnBase: 1000 }] });
  assert.equal(p.alcanza, false);
});

test("el aporte justo rechaza metas e ingresos que no son números positivos", () => {
  assert.throws(() => proponerAportes({ meta: 0, miembros: [{ id: "a", ingreso: 1, ingresoEnBase: 1 }] }), /meta/);
  assert.throws(() => proponerAportes({ meta: 100, miembros: [] }), /al menos una persona/);
  assert.throws(() => proponerAportes({ meta: 100, miembros: [{ id: "a", nombre: "Andrés", ingreso: 0, ingresoEnBase: 0 }] }), /Andrés/);
});

test("una factura de materiales que cabe en lo acordado cumple y puede pagarse", () => {
  const r = revisar();
  assert.equal(r.veredicto, "cumple");
  assert.equal(r.puedePagarse, true);
  assert.equal(r.requiereSegunda, false);
  assert.equal(chequeo(r, "proposito").estado, "ok");
  assert.equal(chequeo(r, "suma").estado, "ok");
  assert.equal(chequeo(r, "saldo").estado, "ok");
});

test("la categoría se compara sin tildes ni mayúsculas", () => {
  assert.equal(categoriaPermitida("MANO DE OBRA", alcancia.categorias), "mano de obra");
  assert.equal(categoriaPermitida("Materiales de construccion", alcancia.categorias), "materiales de construcción");
  assert.equal(categoriaPermitida("electrodomésticos", alcancia.categorias), null);
});

test("un gasto que no cabe en lo acordado queda para revisar, pero la persona todavía puede decidir", () => {
  const r = revisar({ categoria: "otra", coincide: "no" });
  assert.equal(r.veredicto, "revisar");
  assert.equal(r.coincide, false);
  assert.equal(r.puedePagarse, true);
  assert.equal(chequeo(r, "proposito").estado, "aviso");
});

test("si la IA dice que coincide pero la categoría no está en la lista, el código no lo da por bueno", () => {
  const r = revisar({ categoria: "electrodomésticos", coincide: "si" });
  assert.equal(r.coincide, false);
  assert.equal(r.veredicto, "revisar");
});

test("un gasto dudoso queda con aviso", () => {
  const r = revisar({ coincide: "dudoso" });
  assert.equal(chequeo(r, "proposito").estado, "aviso");
  assert.equal(r.veredicto, "revisar");
});

test("avisa cuando los renglones no suman el total", () => {
  const r = revisar({ total: 1500000 });
  assert.equal(chequeo(r, "suma").estado, "aviso");
  assert.equal(r.veredicto, "revisar");
});

test("acepta facturas donde el total es la suma de los renglones más los impuestos", () => {
  const r = revisar({ items: [{ descripcion: "Teja", cantidad: 1, valor: 870588 }] });
  assert.equal(chequeo(r, "suma").estado, "ok");
});

test("sin renglones no opina sobre la suma", () => {
  const r = revisar({ items: [] });
  assert.equal(chequeo(r, "suma"), undefined);
  assert.equal(r.veredicto, "cumple");
});

test("no deja pagar más de lo que hay en la alcancía y dice cuánto falta", () => {
  const r = revisar({}, { costo: 443, saldo: 298.95 });
  assert.equal(r.veredicto, "sin_saldo");
  assert.equal(r.puedePagarse, false);
  cerca(r.falta, 144.05);
  assert.equal(chequeo(r, "saldo").estado, "falla");
});

test("por encima del tope pide una segunda aprobación", () => {
  const r = revisar({}, { costo: 443.44, saldo: 600 });
  assert.equal(r.requiereSegunda, true);
  assert.equal(r.veredicto, "cumple");
  assert.equal(chequeo(r, "tope").estado, "aviso");
});

test("avisa si la misma factura ya se había pedido, salvo que la anterior se haya rechazado", () => {
  const previa = { estado: "aprobado", lectura: { comercio: "ferreteria el alero s.a.s.", fecha: "2026-11-27", total: 1036000 } };
  assert.equal(revisar({}, { gastosPrevios: [previa] }).repetido, true);
  assert.equal(revisar({}, { gastosPrevios: [{ ...previa, estado: "rechazado" }] }).repetido, false);
});

test("una foto que no es factura no se puede pagar", () => {
  const r = revisar({ es_factura: false, total: 0, items: [] });
  assert.equal(r.veredicto, "ilegible");
  assert.equal(r.puedePagarse, false);
  assert.equal(chequeo(r, "lectura").estado, "falla");
});

test("sin costo calculado no se puede pagar", () => {
  const r = revisar({}, { costo: null });
  assert.equal(r.puedePagarse, false);
  assert.equal(chequeo(r, "saldo").estado, "falla");
});

test("aprueba la dueña y, si pasa el tope, también otra persona que aporta; quien gasta no aprueba", () => {
  assert.deepEqual(aprobadoresNecesarios({ alcancia, requiereSegunda: false, pide: "rosa" }), ["laura"]);
  assert.deepEqual(aprobadoresNecesarios({ alcancia, requiereSegunda: true, pide: "rosa" }), ["laura", "andres"]);
  assert.deepEqual(aprobadoresNecesarios({ alcancia, requiereSegunda: true, pide: "laura" }), ["andres"]);
  assert.deepEqual(faltanPorAprobar({ aprobadores: ["laura", "andres"], aprobaciones: ["laura"] }), ["andres"]);
});

test("el resumen separa lo aportado, lo pagado, lo que espera y el gasto por categoría", () => {
  const r = resumen({
    meta: 1200,
    movimientos: [
      { tipo: "aporte", llega: 452.14 },
      { tipo: "aporte", llega: 147.86 },
      { tipo: "gasto", estado: "aprobado", costo: 301.05, categoria: "materiales de construcción" },
      { tipo: "gasto", estado: "aprobado", costo: 174.36, categoria: "mano de obra" },
      { tipo: "gasto", estado: "espera", costo: 50, categoria: "transporte" },
      { tipo: "gasto", estado: "rechazado", costo: 578.22, categoria: "otra" },
    ],
  });
  cerca(r.aportado, 600);
  cerca(r.gastado, 475.41);
  cerca(r.saldo, 124.59);
  cerca(r.enEspera, 50);
  cerca(r.avance, 0.5);
  assert.deepEqual(Object.keys(r.porCategoria), ["materiales de construcción", "mano de obra"]);
});

test("las tablas de monedas usan los códigos del servicio de precios", () => {
  assert.equal(MONEDA_DE_PAIS.Colombia, "COLt");
  assert.equal(MONEDA_DE_PAIS["Estados Unidos"], "USD");
  assert.equal(MONEDA_DE_FACTURA.CLP, "CHLt");
});
