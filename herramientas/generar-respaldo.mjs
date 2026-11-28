// Corre los ejemplos por la IA y guarda las respuestas en datos/respaldo.json,
// para que la demo funcione aunque falle internet durante la presentación.
// Uso: node herramientas/generar-respaldo.mjs            (todos)
//      node herramientas/generar-respaldo.mjs id1 id2    (solo esos; el resto se conserva)

import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { preguntar } from "../motor/ia.mjs";
import { armarPedido } from "../motor/pedidos.mjs";
import { ejemplos } from "../datos/ejemplos.mjs";

const destino = fileURLToPath(new URL("../datos/respaldo.json", import.meta.url));
const pedidos = process.argv.slice(2);
const elegidos = pedidos.length ? ejemplos.filter((e) => pedidos.includes(e.id)) : ejemplos;
const guardadas = pedidos.length && existsSync(destino) ? JSON.parse(await readFile(destino, "utf8")) : {};

async function correr(e) {
  const inicio = Date.now();
  const respuesta = await preguntar(e.momento, armarPedido(e.momento, { ...e, texto: e.texto || e.relato }));
  console.log(`${e.id}: ${respuesta.nivel || respuesta.decision_sugerida || respuesta.nombre} (${Date.now() - inicio} ms)`);
  return [e.id, respuesta];
}

const DE_A = 3;
for (let i = 0; i < elegidos.length; i += DE_A) {
  const tanda = await Promise.allSettled(elegidos.slice(i, i + DE_A).map(correr));
  for (const [j, r] of tanda.entries()) {
    if (r.status === "fulfilled") guardadas[r.value[0]] = r.value[1];
    else console.error(`${elegidos[i + j].id}: falló (${r.reason.message})`);
  }
}

await writeFile(destino, JSON.stringify(guardadas, null, 2) + "\n");
console.log(`Quedan ${Object.keys(guardadas).length} respuestas en datos/respaldo.json`);
