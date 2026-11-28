// Corre los casos de datos/casos-prueba.json por la IA real y mide los aciertos.
// Guarda el detalle en datos/evaluacion.json y el resumen en notas/evaluacion.md.
// Uso: node herramientas/evaluar.mjs

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { preguntar } from "../motor/ia.mjs";
import { armarPedido } from "../motor/pedidos.mjs";

const ruta = (r) => fileURLToPath(new URL(r, import.meta.url));
const casos = JSON.parse(await readFile(ruta("../datos/casos-prueba.json"), "utf8"));
const A_LA_VEZ = 4;

// Qué se considera acierto en cada chequeo.
const ACIERTA = {
  mandar: (c, r) => ({ estafa: r.nivel !== "verde", normal: r.nivel === "verde", dudoso: r.nivel === "amarillo" })[c.esperado],
  soporte: (c, r) => ({ falso: r.nivel === "rojo", oficial: r.nivel === "verde" })[c.esperado],
  pausa: (c, r) => r.decision_sugerida === c.esperado,
};
const obtenido = (c, r) => (c.momento === "pausa" ? r.decision_sugerida : r.nivel);

async function correr(caso) {
  const inicio = Date.now();
  try {
    const r = await preguntar(caso.momento, armarPedido(caso.momento, caso));
    return { id: caso.id, momento: caso.momento, tipo: caso.tipo, dificultad: caso.dificultad, esperado: caso.esperado, obtenido: obtenido(caso, r), acierto: ACIERTA[caso.momento](caso, r), ms: Date.now() - inicio, titulo: r.titulo || r.resumen_para_analista };
  } catch (e) {
    return { id: caso.id, momento: caso.momento, tipo: caso.tipo, dificultad: caso.dificultad, esperado: caso.esperado, obtenido: "error", acierto: false, ms: Date.now() - inicio, titulo: e.message };
  }
}

const resultados = [];
for (let i = 0; i < casos.length; i += A_LA_VEZ) {
  const tanda = await Promise.all(casos.slice(i, i + A_LA_VEZ).map(correr));
  for (const r of tanda) console.log(`${r.acierto ? "✓" : "✗"} ${r.id} ${r.esperado} → ${r.obtenido} (${r.ms} ms)`);
  resultados.push(...tanda);
}

const de = (filtro) => resultados.filter(filtro);
const cuenta = (lista) => `${lista.filter((r) => r.acierto).length} de ${lista.length}`;
const estafas = de((r) => r.esperado === "estafa");
const mulas = de((r) => r.esperado === "revisar_persona");
const honestos = de((r) => r.momento === "pausa" && r.esperado !== "revisar_persona");
const tiempos = resultados.map((r) => r.ms).sort((a, b) => a - b);

const resumen = {
  fecha: new Date().toISOString(),
  total: cuenta(resultados),
  mandar: {
    estafasConAlerta: cuenta(estafas),
    estafasEnRojo: `${estafas.filter((r) => r.obtenido === "rojo").length} de ${estafas.length}`,
    normalesSinAlarma: cuenta(de((r) => r.esperado === "normal")),
    dudososEnAmarillo: cuenta(de((r) => r.esperado === "dudoso")),
  },
  soporte: { falsosDetectados: cuenta(de((r) => r.esperado === "falso")), oficialesReconocidos: cuenta(de((r) => r.esperado === "oficial")) },
  pausa: {
    decisionExacta: cuenta(de((r) => r.momento === "pausa")),
    mulasOVictimasARevision: cuenta(mulas),
    honestosNoEscalados: `${honestos.filter((r) => r.obtenido !== "revisar_persona" && r.obtenido !== "error").length} de ${honestos.length}`,
  },
  dificiles: cuenta(de((r) => r.dificultad === "dificil")),
  tiempoMedianoMs: tiempos[Math.floor(tiempos.length / 2)],
  tiempoMaximoMs: tiempos.at(-1),
};

await writeFile(ruta("../datos/evaluacion.json"), JSON.stringify({ resumen, resultados }, null, 2) + "\n");

const fallos = de((r) => !r.acierto);
const informe = `# Prueba con ${resultados.length} casos simulados

Corrida del ${resumen.fecha.slice(0, 10)}. Se repite con \`node herramientas/evaluar.mjs\`.

## Cómo leer estos números

- Los casos son inventados. Los escribió un agente aparte que no vio las instrucciones del detector ni los ejemplos de la demo.
- Son pocos casos y la IA no responde siempre igual: algunos resultados cambian de una corrida a otra, sobre todo en el límite entre liberar y pedir un documento. Conviene correrla más de una vez.
- No mide el comportamiento con usuarios reales. Sirve para saber si la idea funciona y dónde falla.

## Resultados

| Chequeo | Qué se midió | Resultado |
| --- | --- | --- |
| Antes de mandar | Estafas que recibieron alerta (amarillo o rojo) | ${resumen.mandar.estafasConAlerta} |
| Antes de mandar | Estafas marcadas en rojo | ${resumen.mandar.estafasEnRojo} |
| Antes de mandar | Envíos normales que pasaron sin alarma | ${resumen.mandar.normalesSinAlarma} |
| Antes de mandar | Casos dudosos marcados en amarillo | ${resumen.mandar.dudososEnAmarillo} |
| ¿Es real este mensaje? | Mensajes falsos detectados | ${resumen.soporte.falsosDetectados} |
| ¿Es real este mensaje? | Mensajes oficiales reconocidos | ${resumen.soporte.oficialesReconocidos} |
| Antes de pausar | Decisión igual a la esperada | ${resumen.pausa.decisionExacta} |
| Antes de pausar | Mulas o víctimas enviadas a revisión | ${resumen.pausa.mulasOVictimasARevision} |
| Antes de pausar | Personas honestas que no se escalaron | ${resumen.pausa.honestosNoEscalados} |

- Total de aciertos: ${resumen.total}. En los casos difíciles: ${resumen.dificiles}.
- Tiempo de respuesta: mediana de ${(resumen.tiempoMedianoMs / 1000).toFixed(1)} s y máximo de ${(resumen.tiempoMaximoMs / 1000).toFixed(1)} s, corriendo ${A_LA_VEZ} casos a la vez.

## Fallos

${fallos.length ? fallos.map((r) => `- **${r.id}** (${r.tipo}, ${r.dificultad}): se esperaba «${r.esperado}» y salió «${r.obtenido}». ${String(r.titulo).slice(0, 220)}`).join("\n") : "Ninguno en esta corrida."}
`;
await writeFile(ruta("../notas/evaluacion.md"), informe);
console.log("\n" + JSON.stringify(resumen, null, 2));
