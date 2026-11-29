// Lee los precios públicos de Belo y convierte montos entre sus monedas: por el par directo si existe y, si no, en dos tramos por USDT.
// Los precios son reales (servicio público, sin clave); si el servicio falla, salen de la copia de datos/precios-belo.json.
// La lectura del servicio y la regla del cambio viven en cambio.mjs, que también usa el navegador.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { enVivo, convertirCon, exigirMonto } from "./cambio.mjs";

export { diferenciaPct } from "./cambio.mjs";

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

const RUTA_GUARDADOS = fileURLToPath(new URL("../datos/precios-belo.json", import.meta.url));
const VIGENCIA_MS = 60 * 1000;

// Una lectura por cada `traer`, para que una fuente inyectada nunca reciba lo que respondió otra.
const memoria = new WeakMap();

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

export async function convertir({ de, a, monto, traer } = {}) {
  exigirMonto(monto);
  const { pares, fecha, fuente } = await precios({ traer });
  return { ...convertirCon({ pares, de, a, monto }), fecha, fuente };
}
