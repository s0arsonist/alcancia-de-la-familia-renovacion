// Corre los ejemplos de la alcancía de la familia por la IA y guarda las respuestas en datos/respaldo-familia.json,
// para que la demo funcione en «Modo sin internet» o si la IA falla durante la presentación.
// Primero arma la alcancía del ejemplo y, con ese propósito y esas categorías, lee cada factura.
// Uso: node herramientas/generar-respaldo-familia.mjs

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { preguntar } from "../motor/ia.mjs";
import { pedidoAlcancia, pedidoFactura } from "../motor/familia-ia.mjs";
import { ejemplosFamilia } from "../datos/ejemplos-familia.mjs";

const destino = fileURLToPath(new URL("../datos/respaldo-familia.json", import.meta.url));
const carpeta = fileURLToPath(new URL("../datos/facturas/", import.meta.url));
const guardadas = {};

async function medir(id, tarea) {
  const inicio = Date.now();
  const respuesta = await tarea();
  console.log(`${id}: ${respuesta.nombre || `${respuesta.comercio} · ${respuesta.total} ${respuesta.moneda} · coincide: ${respuesta.coincide}`} (${Date.now() - inicio} ms)`);
  guardadas[id] = respuesta;
  return respuesta;
}

const { crear, facturas } = ejemplosFamilia;
const alcancia = await medir(crear.id, () => preguntar("familia", pedidoAlcancia(crear.texto)));

await Promise.all(
  facturas.map(async (f) => {
    const datos = (await readFile(`${carpeta}${f.archivo}`)).toString("base64");
    await medir(f.id, () => preguntar("factura", pedidoFactura(alcancia), { tipo: "image/png", datos }));
  }),
);

const enOrden = Object.fromEntries([crear.id, ...facturas.map((f) => f.id)].map((id) => [id, guardadas[id]]));
await writeFile(destino, JSON.stringify(enOrden, null, 2) + "\n");
console.log(`Quedan ${Object.keys(enOrden).length} respuestas en datos/respaldo-familia.json`);
