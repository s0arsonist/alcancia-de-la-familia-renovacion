// Lee los precios públicos de Belo y convierte montos entre sus monedas: por el par directo si existe y, si no, en dos tramos por USDT.
// Los precios son reales (servicio público, sin clave); si el servicio falla, salen de la copia de datos/precios-belo.json.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export const NOMBRES = {
  ARGt: "pesos argentinos",
  ARS: "pesos argentinos",
  BOLt: "bolivianos",
  BRAt: "reales",
  BRL: "reales",
  BTC: "bitcoin",
  CHLt: "pesos chilenos",
  COLt: "pesos colombianos",
  ETH: "ethereum",
  MEXt: "pesos mexicanos",
  PERt: "soles",
  SOL: "solana",
  USD: "dólares",
  USDC: "dólares digitales (USDC)",
  USDT: "dólares digitales (USD₮)",
  USD_AR: "dólares en Argentina",
  XAUT: "oro digital (XAU₮)",
};

const URL_PRECIOS = "https://api.belo.app/public/price";
const RUTA_GUARDADOS = fileURLToPath(new URL("../datos/precios-belo.json", import.meta.url));
const LIMITE_MS = 4000;
const VIGENCIA_MS = 60 * 1000;
const PUENTE = "USDT";

// Una lectura por cada `traer`, para que una fuente inyectada nunca reciba lo que respondió otra.
const memoria = new WeakMap();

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

async function enVivo(traer) {
  const r = await traer(URL_PRECIOS, { signal: AbortSignal.timeout(LIMITE_MS) });
  if (!r.ok) throw new Error(`respondió ${r.status}`);
  const pares = await r.json();
  if (!formaEsperada(pares)) throw new Error("respuesta inesperada");
  return { pares, fecha: hoy(), fuente: "en vivo" };
}

async function leer(traer) {
  try {
    return await enVivo(traer);
  } catch (e) {
    console.error(`[precios] sin servicio (${e.message}); uso los guardados`);
    const { pares, fecha } = JSON.parse(await readFile(RUTA_GUARDADOS, "utf8"));
    return { pares, fecha, fuente: "guardado" };
  }
}

export async function precios({ traer = fetch } = {}) {
  const previa = memoria.get(traer);
  if (previa && Date.now() < previa.vence) return previa.lectura;
  const lectura = leer(traer);
  memoria.set(traer, { lectura, vence: Date.now() + VIGENCIA_MS });
  return lectura;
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

export async function convertir({ de, a, monto, traer } = {}) {
  if (!Number.isFinite(monto) || monto <= 0) throw new Error("El monto debe ser un número mayor que 0.");
  const { pares, fecha, fuente } = await precios({ traer });
  const monedas = new Set(pares.flatMap((p) => p.pairCode.split("/")));
  for (const moneda of [de, a]) {
    if (!monedas.has(moneda)) throw new Error(`No conozco la moneda "${moneda}". Las que hay son: ${[...monedas].sort().join(", ")}.`);
  }
  const tramos = camino(pares, de, a, monto);
  return { de, a, monto, recibe: tramos.at(-1)?.sale ?? monto, tramos, fecha, fuente };
}

export function diferenciaPct(par) {
  return Number(par.spread);
}
