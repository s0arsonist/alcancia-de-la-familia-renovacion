// Cómo se lee el servicio público de precios de Belo y cómo se cambia una moneda por otra:
// por el par directo si existe y, si no, en dos tramos por USDT.
// No toca el disco, así que sirve igual en el servidor y en el navegador (el sitio sin servidor lo recibe como cambio.js).

export const URL_PRECIOS = "https://api.belo.app/public/price";
const LIMITE_MS = 4000;
const PUENTE = "USDT";

const CODIGO_DE_PAR = /^[\w.-]+\/[\w.-]+$/;
const esNumero = (valor) => (typeof valor === "string" || typeof valor === "number") && valor !== "" && Number.isFinite(Number(valor));
const esPrecio = (valor) => esNumero(valor) && Number(valor) > 0;

function formaEsperada(pares) {
  return (
    Array.isArray(pares) &&
    pares.length > 0 &&
    pares.every((p) => typeof p?.pairCode === "string" && CODIGO_DE_PAR.test(p.pairCode) && esPrecio(p.ask) && esPrecio(p.bid) && esNumero(p.spread))
  );
}

function hoy() {
  const d = new Date();
  const dos = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

// Lee los precios del servicio. Lanza un error si no responde a tiempo o si la respuesta no tiene la forma esperada.
export async function enVivo(traer) {
  const r = await traer(URL_PRECIOS, { signal: AbortSignal.timeout(LIMITE_MS) });
  if (!r.ok) throw new Error(`respondió ${r.status}`);
  const pares = await r.json();
  if (!formaEsperada(pares)) throw new Error("respuesta inesperada");
  return { pares, fecha: hoy(), fuente: "en vivo" };
}

// En un par BASE/COTIZADA, vender 1 de la base deja `bid` de la cotizada y comprarlo cuesta `ask`.
function tramo(pares, de, a, entra) {
  const venta = pares.find((p) => p.pairCode === `${de}/${a}`);
  if (venta) return { par: venta.pairCode, lado: "venta", precio: Number(venta.bid), entra, sale: entra * Number(venta.bid) };
  const compra = pares.find((p) => p.pairCode === `${a}/${de}`);
  if (compra) return { par: compra.pairCode, lado: "compra", precio: Number(compra.ask), entra, sale: entra / Number(compra.ask) };
  return null;
}

function camino(pares, de, a, monto) {
  if (de === a) return [];
  const directo = tramo(pares, de, a, monto);
  if (directo) return [directo];
  const ida = tramo(pares, de, PUENTE, monto);
  const vuelta = ida && tramo(pares, PUENTE, a, ida.sale);
  if (!vuelta) throw new Error(`No hay camino para cambiar ${de} por ${a}: no existe el par directo ni se puede pasar por ${PUENTE}.`);
  return [ida, vuelta];
}

export function exigirMonto(monto) {
  if (!Number.isFinite(monto) || monto <= 0) throw new Error("El monto debe ser un número mayor que 0.");
}

// Cambia `monto` de una moneda a otra con una lista de pares ya leída.
export function convertirCon({ pares, de, a, monto }) {
  exigirMonto(monto);
  const monedas = new Set(pares.flatMap((p) => p.pairCode.split("/")));
  for (const moneda of [de, a]) {
    if (!monedas.has(moneda)) throw new Error(`No conozco la moneda "${moneda}". Las que hay son: ${[...monedas].sort().join(", ")}.`);
  }
  const tramos = camino(pares, de, a, monto);
  return { de, a, monto, recibe: tramos.at(-1)?.sale ?? monto, tramos };
}

export function diferenciaPct(par) {
  return Number(par.spread);
}

// La diferencia entre compra y venta de un cambio completo: la suma de la de cada tramo.
export function diferenciaDelCambio(pares, tramos) {
  return tramos.reduce((suma, t) => suma + diferenciaPct(pares.find((p) => p.pairCode === t.par)), 0);
}

// Lo que cuesta un cambio frente al punto medio entre compra y venta de cada par, como proporción del monto (0,0143 es 1,43 %).
// Comprar paga el precio ask y vender recibe el bid; en el punto medio no se perdería nada. Con dos tramos, los costos se encadenan.
export function costoDelCambio(pares, tramos) {
  const queda = tramos.reduce((resto, t) => {
    const p = pares.find((x) => x.pairCode === t.par);
    const ask = Number(p.ask);
    const bid = Number(p.bid);
    const medio = (ask + bid) / 2;
    return resto * (t.lado === "compra" ? medio / ask : bid / medio);
  }, 1);
  return 1 - queda;
}
