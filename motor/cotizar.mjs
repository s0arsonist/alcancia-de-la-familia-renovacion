// Calcula cuánto llega y cuándo en un envío entre países, por cada ruta.
// La tasa de mercado es real (servicio público). Comisiones, margen de cambio y plazos son de ejemplo.

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const MONEDA_DE = {
  Argentina: "ARS",
  Bolivia: "BOB",
  Brasil: "BRL",
  Chile: "CLP",
  Colombia: "COP",
  Ecuador: "USD",
  México: "MXN",
  Paraguay: "PYG",
  Perú: "PEN",
  "República Dominicana": "DOP",
  Uruguay: "UYU",
  Venezuela: "VES",
};
export const PAISES = Object.keys(MONEDA_DE);
// Dónde pueden vivir quienes aportan a una cajita: los países de destino y dos más con muchos migrantes.
export const MONEDA_DE_PARTICIPANTE = { ...MONEDA_DE, "Estados Unidos": "USD", España: "EUR" };
export const MONEDAS_ORIGEN = ["USD", "ARS", "BRL", "COP", "MXN"];

const RUTAS = [
  { id: "tag", nombre: "Por $tag", detalle: "Si la otra persona usa la billetera", comisionPct: 0, plazo: "Al instante" },
  { id: "banco", nombre: "A su cuenta de banco", detalle: "Transferencia local en el país de destino", comisionPct: 1.5, plazo: "De minutos a 24 horas hábiles" },
];
const MARGEN_CAMBIO_PCT = 0.5;
const MONTO_ALTO_USD = 250;

const URL_TASAS = "https://open.er-api.com/v6/latest/USD";
const RUTA_GUARDADAS = fileURLToPath(new URL("../datos/tasas.json", import.meta.url));
const VIGENCIA_MS = 6 * 60 * 60 * 1000;
const REINTENTO_MS = 5 * 60 * 1000;

let memoria = null;

export async function tasas() {
  if (memoria && Date.now() < memoria.vence) return memoria;
  try {
    const r = await fetch(URL_TASAS, { signal: AbortSignal.timeout(4000) });
    const d = await r.json();
    if (d.result !== "success") throw new Error("respuesta inesperada");
    const fecha = new Date(d.time_last_update_unix * 1000).toISOString().slice(0, 10);
    memoria = { porUsd: d.rates, fecha, fuente: "en_vivo", vence: Date.now() + VIGENCIA_MS };
  } catch (e) {
    console.error(`[tasas] sin servicio (${e.message}); uso las guardadas`);
    const guardadas = JSON.parse(await readFile(RUTA_GUARDADAS, "utf8"));
    memoria = { ...guardadas, fuente: "guardada", vence: Date.now() + REINTENTO_MS };
  }
  return memoria;
}

export async function cotizar({ monto, moneda, pais, destinatarioNuevo }) {
  const monedaDestino = MONEDA_DE[pais];
  const t = await tasas();
  const origenPorUsd = t.porUsd[moneda];
  const destinoPorUsd = t.porUsd[monedaDestino];
  if (!origenPorUsd || !destinoPorUsd) return null;

  const tasaMercado = destinoPorUsd / origenPorUsd;
  const margenPct = moneda === monedaDestino ? 0 : MARGEN_CAMBIO_PCT;
  const tasaAplicada = tasaMercado * (1 - margenPct / 100);

  const rutas = RUTAS.map((r) => {
    const queda = (1 - r.comisionPct / 100) * (1 - margenPct / 100);
    return {
      id: r.id,
      nombre: r.nombre,
      detalle: r.detalle,
      plazo: r.plazo,
      comisionPct: r.comisionPct,
      costoPct: (1 - queda) * 100,
      costo: monto * (1 - queda),
      llega: monto * (1 - r.comisionPct / 100) * tasaAplicada,
    };
  });

  return {
    origen: { monto, moneda },
    destino: { pais, moneda: monedaDestino },
    tasaMercado,
    tasaAplicada,
    margenPct,
    tasaFecha: t.fecha,
    tasaFuente: t.fuente,
    rutas,
    puedeQuedarEnEspera: Boolean(destinatarioNuevo) && monto / origenPorUsd >= MONTO_ALTO_USD,
  };
}
