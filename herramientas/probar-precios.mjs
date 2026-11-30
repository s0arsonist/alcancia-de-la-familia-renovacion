// Prueba motor/precios.mjs sin tocar la red: `traer` siempre se inyecta, así que las cuentas salen de la copia de datos/precios-belo.json.
// Uso: node herramientas/probar-precios.mjs

import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { precios, convertir, diferenciaPct, NOMBRES } from "../motor/precios.mjs";
import { costoDelCambio } from "../motor/cambio.mjs";

const guardados = JSON.parse(await readFile(fileURLToPath(new URL("../datos/precios-belo.json", import.meta.url)), "utf8"));
const par = (codigo) => guardados.pares.find((p) => p.pairCode === codigo);
const sinRed = async () => {
  throw new Error("prueba sin red");
};
const responde = (cuerpo, estado = 200) => async () => Response.json(cuerpo, { status: estado });
const cambiar = (de, a, monto) => convertir({ de, a, monto, traer: sinRed });
const recorrido = (r) => r.tramos.map((t) => `${t.par} ${t.lado}`);
const avisos = mock.method(console, "error", () => {});
const red = mock.method(globalThis, "fetch", async () => {
  throw new Error("las pruebas no salen a la red");
});

test("la copia guardada tiene la forma que describe el servicio", () => {
  assert.equal(guardados.fuente, "https://api.belo.app/public/price");
  assert.equal(guardados.fecha, "2026-11-28");
  assert.equal(guardados.pares.length, 167);
  for (const p of guardados.pares) {
    const ask = Number(p.ask);
    const bid = Number(p.bid);
    assert.match(p.pairCode, /^[^/]+\/[^/]+$/);
    assert.ok(bid > 0 && ask >= bid, `${p.pairCode}: ask debe ser mayor o igual que bid`);
    assert.ok(Math.abs(diferenciaPct(p) - ((ask - bid) / ask) * 100) < 1e-9, `${p.pairCode}: spread debe ser (ask - bid) / ask × 100`);
  }
});

test("los pares repetidos de la copia son idénticos, así que da igual cuál se use", () => {
  const vistos = new Map();
  for (const p of guardados.pares) {
    if (vistos.has(p.pairCode)) assert.deepEqual(p, vistos.get(p.pairCode));
    else vistos.set(p.pairCode, p);
  }
  assert.equal(vistos.size, 122);
});

test("NOMBRES nombra cada moneda de la copia y ninguna más", () => {
  const monedas = new Set(guardados.pares.flatMap((p) => p.pairCode.split("/")));
  assert.deepEqual(Object.keys(NOMBRES).sort(), [...monedas].sort());
  assert.equal(NOMBRES.COLt, "pesos colombianos");
  assert.equal(NOMBRES.USDT, "dólares digitales (USD₮)");
  assert.equal(NOMBRES.USDC, "dólares digitales (USDC)");
  assert.equal(NOMBRES.ARGt, NOMBRES.ARS);
  assert.equal(NOMBRES.BRAt, NOMBRES.BRL);
});

test("diferenciaPct sale del campo spread", () => {
  assert.equal(diferenciaPct(par("USDT/COLt")), Number("2.2246001777777777703"));
  assert.equal(diferenciaPct(par("USD/USDT")), 0);
});

test("200000 COLt a USDT: un tramo de compra, al precio ask", async () => {
  const r = await cambiar("COLt", "USDT", 200000);
  const ask = Number("3519.5355951056729697");
  assert.equal(r.recibe, 200000 / ask);
  assert.equal(r.recibe.toFixed(4), "56.8257");
  assert.deepEqual(r, {
    de: "COLt",
    a: "USDT",
    monto: 200000,
    recibe: 200000 / ask,
    tramos: [{ par: "USDT/COLt", lado: "compra", precio: ask, entra: 200000, sale: 200000 / ask }],
    fecha: "2026-11-28",
    fuente: "guardado",
  });
});

test("100 USDT a COLt: un tramo de venta, al precio bid", async () => {
  const r = await cambiar("USDT", "COLt", 100);
  assert.equal(r.recibe, 344124);
  assert.deepEqual(r.tramos, [{ par: "USDT/COLt", lado: "venta", precio: 3441.24, entra: 100, sale: 344124 }]);
});

test("un par que solo existe en un sentido sirve también para el contrario", async () => {
  assert.ok(par("BTC/USDT") && !par("USDT/BTC"), "la copia debe tener BTC/USDT y no USDT/BTC");
  const compra = await cambiar("USDT", "BTC", 1000);
  assert.equal(compra.recibe, 1000 / Number("59727.259"));
  assert.deepEqual(compra.tramos, [{ par: "BTC/USDT", lado: "compra", precio: 59727.259, entra: 1000, sale: compra.recibe }]);
  const venta = await cambiar("BTC", "USDT", 0.5);
  assert.equal(venta.recibe, 0.5 * Number("58544.5311"));
  assert.deepEqual(venta.tramos, [{ par: "BTC/USDT", lado: "venta", precio: 58544.5311, entra: 0.5, sale: venta.recibe }]);
});

test("sin par directo va en dos tramos por USDT y coincide con hacerlos a mano", async () => {
  assert.ok(!par("BRL/COLt") && !par("COLt/BRL"), "la copia no debe tener un par directo entre BRL y COLt");

  const ida = await cambiar("BRL", "COLt", 1000);
  assert.deepEqual(recorrido(ida), ["BRL/USDT venta", "USDT/COLt venta"]);
  assert.equal(ida.recibe, 1000 * Number(par("BRL/USDT").bid) * Number(par("USDT/COLt").bid));
  const primero = await cambiar("BRL", "USDT", 1000);
  const segundo = await cambiar("USDT", "COLt", primero.recibe);
  assert.equal(ida.recibe, segundo.recibe);
  assert.deepEqual(ida.tramos, [...primero.tramos, ...segundo.tramos]);

  const vuelta = await cambiar("COLt", "BRL", 1000000);
  assert.deepEqual(recorrido(vuelta), ["USDT/COLt compra", "BRL/USDT compra"]);
  assert.equal(vuelta.recibe, 1000000 / Number(par("USDT/COLt").ask) / Number(par("BRL/USDT").ask));
});

test("COLt a BRAt: el par directo comparado con el camino por USDT", async (t) => {
  const directo = await cambiar("COLt", "BRAt", 200000);
  assert.deepEqual(recorrido(directo), ["COLt/BRAt venta"]);
  assert.equal(directo.recibe, 200000 * Number(par("COLt/BRAt").bid));

  const enUsdt = await cambiar("COLt", "USDT", 200000);
  const porUsdt = await cambiar("USDT", "BRAt", enUsdt.recibe);
  assert.equal(porUsdt.recibe, (200000 / Number(par("USDT/COLt").ask)) * Number(par("USDT/BRAt").bid));

  const diferencia = directo.recibe - porUsdt.recibe;
  t.diagnostic(`200000 COLt a BRAt: directo ${directo.recibe}, por USDT ${porUsdt.recibe}, diferencia ${diferencia} BRAt (${(diferencia / porUsdt.recibe) * 100} %)`);
});

test("con la copia, cualquier moneda se cambia por cualquier otra y la ida y vuelta nunca deja ganancia", async () => {
  const monedas = Object.keys(NOMBRES);
  for (const de of monedas) {
    for (const a of monedas.filter((m) => m !== de)) {
      const ida = await cambiar(de, a, 1000);
      const vuelta = await cambiar(a, de, ida.recibe);
      assert.ok(ida.recibe > 0 && Number.isFinite(ida.recibe), `${de} a ${a} da ${ida.recibe}`);
      assert.ok(ida.tramos.length === 1 || ida.tramos.length === 2, `${de} a ${a} va en ${ida.tramos.length} tramos`);
      assert.ok(vuelta.recibe <= 1000 * (1 + 1e-12), `${de} a ${a} y de vuelta deja ${vuelta.recibe}`);
    }
  }
});

test("de una moneda a ella misma devuelve el mismo monto, sin tramos", async () => {
  for (const moneda of ["COLt", "USDT"]) {
    const r = await cambiar(moneda, moneda, 50);
    assert.equal(r.recibe, 50);
    assert.deepEqual(r.tramos, []);
  }
});

test("moneda desconocida, monto 0, negativo o no numérico lanzan un error claro", async () => {
  await assert.rejects(cambiar("VES", "USDT", 100), /No conozco la moneda "VES"/);
  await assert.rejects(cambiar("USDT", "VES", 100), /No conozco la moneda "VES"/);
  for (const monto of [0, -5, "abc", "100", NaN, Infinity, null, undefined]) {
    await assert.rejects(cambiar("USDT", "COLt", monto), /El monto debe ser un número mayor que 0/, `debería rechazar el monto ${monto}`);
  }
});

test("si no hay par directo ni paso por USDT, dice que no hay camino", async () => {
  const sueltos = [
    { ask: "2", bid: "1", baseId: "6", quoteId: "140", pairCode: "USDT/COLt", spread: "50" },
    { ask: "2", bid: "1", baseId: "3", quoteId: "4", pairCode: "BTC/ETH", spread: "50" },
  ];
  await assert.rejects(convertir({ de: "BTC", a: "COLt", monto: 1, traer: responde(sueltos) }), /No hay camino para cambiar BTC por COLt/);
});

test("si traer falla, la fuente es «guardado» y la fecha es la de la copia", async () => {
  assert.deepEqual(await precios({ traer: sinRed }), { pares: guardados.pares, fecha: "2026-11-28", fuente: "guardado" });
});

test("si traer devuelve un arreglo válido, la fuente es «en vivo» y la fecha es la de hoy", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2027, 0, 5, 23, 30) });
  const traer = t.mock.fn(responde(guardados.pares));
  assert.deepEqual(await precios({ traer }), { pares: guardados.pares, fecha: "2027-01-05", fuente: "en vivo" });
  const [direccion, opciones] = traer.mock.calls[0].arguments;
  assert.equal(direccion, "https://api.belo.app/public/price");
  assert.ok(opciones.signal instanceof AbortSignal);
});

test("sin traer se usa fetch, que aquí está sustituido para no salir a la red", async (t) => {
  const sustituto = t.mock.method(globalThis, "fetch", responde(guardados.pares));
  const r = await convertir({ de: "USDT", a: "COLt", monto: 100 });
  assert.equal(r.recibe, 344124);
  assert.equal(r.fuente, "en vivo");
  assert.equal(sustituto.mock.callCount(), 1);
  assert.equal(sustituto.mock.calls[0].arguments[0], "https://api.belo.app/public/price");
});

test("convertir usa los precios en vivo cuando el servicio responde", async () => {
  const enVivo = [{ ask: 4000, bid: 3900, baseId: "6", quoteId: "140", pairCode: "USDT/COLt", spread: 2.5 }];
  const r = await convertir({ de: "USDT", a: "COLt", monto: 100, traer: responde(enVivo) });
  assert.equal(r.recibe, 390000);
  assert.equal(r.fuente, "en vivo");
});

test("si el servicio responde 429, la fuente es «guardado»", async () => {
  const r = await precios({ traer: async () => new Response("Too Many Requests", { status: 429 }) });
  assert.equal(r.fuente, "guardado");
  assert.equal(r.pares.length, 167);
  assert.match(avisos.mock.calls.at(-1).arguments[0], /respondió 429/);
  const conPrecios = await precios({ traer: responde(guardados.pares, 429) });
  assert.equal(conPrecios.fuente, "guardado");
});

test("si el JSON no tiene la forma esperada, la fuente es «guardado»", async () => {
  const bueno = par("USDT/COLt");
  const raros = [
    { pares: guardados.pares },
    [],
    null,
    [{ ...bueno, pairCode: "USDTCOLt" }],
    [{ ...bueno, pairCode: "<b>USDT/COLt" }],
    [{ ...bueno, ask: "caro" }],
    [{ ...bueno, bid: "0" }],
    [{ ...bueno, spread: null }],
    [bueno, { pairCode: "USDT/COLt" }],
  ];
  for (const cuerpo of raros) {
    const r = await precios({ traer: responde(cuerpo) });
    assert.equal(r.fuente, "guardado", `debería descartar ${JSON.stringify(cuerpo).slice(0, 80)}`);
  }
  const pagina = await precios({ traer: async () => new Response("<html>En mantenimiento</html>") });
  assert.equal(pagina.fuente, "guardado");
});

test("le da 4 segundos al servicio; si no responde, usa la copia guardada", async (t) => {
  t.mock.timers.enable({ apis: ["AbortSignal.timeout"] });
  let limite;
  const lento = (direccion, { signal }) => {
    limite = signal;
    return new Promise((_, rechazar) => signal.addEventListener("abort", () => rechazar(signal.reason)));
  };
  const lectura = precios({ traer: lento });
  t.mock.timers.tick(3999);
  assert.equal(limite.aborted, false);
  t.mock.timers.tick(1);
  assert.equal(limite.aborted, true);
  assert.equal((await lectura).fuente, "guardado");
});

test("dos llamadas seguidas, o varias a la vez, hacen una sola petición", async (t) => {
  const seguidas = t.mock.fn(responde(guardados.pares));
  const primera = await precios({ traer: seguidas });
  const segunda = await precios({ traer: seguidas });
  assert.equal(seguidas.mock.callCount(), 1);
  assert.equal(segunda, primera);

  const aLaVez = t.mock.fn(responde(guardados.pares));
  await Promise.all([precios({ traer: aLaVez }), convertir({ de: "USDT", a: "COLt", monto: 1, traer: aLaVez }), precios({ traer: aLaVez })]);
  assert.equal(aLaVez.mock.callCount(), 1);
});

test("si el servicio falló, tampoco le insiste antes de 60 segundos", async (t) => {
  const caido = t.mock.fn(sinRed);
  assert.equal((await precios({ traer: caido })).fuente, "guardado");
  assert.equal((await precios({ traer: caido })).fuente, "guardado");
  assert.equal(caido.mock.callCount(), 1);
});

test("a los 60 segundos vuelve a pedir", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date(2026, 10, 28, 12, 0) });
  const traer = t.mock.fn(responde(guardados.pares));
  await precios({ traer });
  t.mock.timers.tick(59_999);
  await precios({ traer });
  assert.equal(traer.mock.callCount(), 1);
  t.mock.timers.tick(1);
  await precios({ traer });
  assert.equal(traer.mock.callCount(), 2);
});

test("costoDelCambio: comprar USDT con CLP cuesta lo que va del ask al punto medio", async () => {
  const r = await cambiar("CHLt", "USDT", 155428);
  const { ask, bid } = par("USDT/CHLt");
  const medio = (Number(ask) + Number(bid)) / 2;
  const costo = costoDelCambio(guardados.pares, r.tramos);
  assert.ok(Math.abs(costo - (1 - medio / Number(ask))) < 1e-12);
  assert.ok(Math.abs(155428 * costo - (155428 - r.recibe * medio)) < 1e-6, "el costo en pesos es lo que se pone menos lo que valdría al punto medio");
});

test("costoDelCambio: vender USDT por COP cuesta lo que va del bid al punto medio; USD a USDT no cuesta nada", async () => {
  const r = await cambiar("USDT", "COLt", 100);
  const { ask, bid } = par("USDT/COLt");
  const medio = (Number(ask) + Number(bid)) / 2;
  assert.ok(Math.abs(costoDelCambio(guardados.pares, r.tramos) - (1 - Number(bid) / medio)) < 1e-12);
  assert.equal(costoDelCambio(guardados.pares, (await cambiar("USD", "USDT", 452.15)).tramos), 0);
  assert.equal(costoDelCambio(guardados.pares, []), 0);
});

test("costoDelCambio: con dos tramos los costos se encadenan y quedan por debajo de la diferencia entre compra y venta", async () => {
  const r = await cambiar("BRL", "COLt", 1000);
  assert.equal(r.tramos.length, 2);
  const esperado = 1 - r.tramos.reduce((resto, t) => {
    const p = par(t.par);
    const medio = (Number(p.ask) + Number(p.bid)) / 2;
    return resto * (t.lado === "compra" ? medio / Number(p.ask) : Number(p.bid) / medio);
  }, 1);
  const costo = costoDelCambio(guardados.pares, r.tramos);
  assert.ok(Math.abs(costo - esperado) < 1e-12);
  assert.ok(costo > 0 && costo * 100 < r.tramos.reduce((s, t) => s + diferenciaPct(par(t.par)), 0));
});

test("ninguna prueba intentó salir a la red", () => {
  assert.equal(red.mock.callCount(), 0);
});
