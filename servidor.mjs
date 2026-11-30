// Servidor local de la demo: sirve las pantallas y le pasa cada revisión a la IA.
// Si la IA no responde y el caso es uno de los ejemplos, usa la respuesta guardada.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { preguntar, MOMENTOS } from "./motor/ia.mjs";
import { armarPedido, revisarEntrada } from "./motor/pedidos.mjs";
import { cotizar, tasas, PAISES, MONEDAS_ORIGEN, MONEDA_DE_PARTICIPANTE } from "./motor/cotizar.mjs";
import { ejemplos } from "./datos/ejemplos.mjs";
import { rutasFamilia } from "./motor/familia-rutas.mjs";

const RAIZ = fileURLToPath(new URL(".", import.meta.url));
const PUBLICO = join(RAIZ, "publico");
const RUTA_RESPALDO = join(RAIZ, "datos", "respaldo.json");
const PUERTO = Number(process.env.PORT || 4173);

const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".json": "application/json", ".png": "image/png", ".woff2": "font/woff2" };

async function respaldo() {
  if (!existsSync(RUTA_RESPALDO)) return {};
  return JSON.parse(await readFile(RUTA_RESPALDO, "utf8"));
}

function json(res, estado, cuerpo) {
  res.writeHead(estado, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(cuerpo));
}

async function leerCuerpo(req) {
  let datos = "";
  for await (const trozo of req) {
    datos += trozo;
    if (datos.length > 50_000) throw new Error("Pedido demasiado grande");
  }
  return JSON.parse(datos || "{}");
}

async function revisar(req, res) {
  const { momento, ejemploId, forzarRespaldo, ...datos } = await leerCuerpo(req);
  if (!MOMENTOS[momento]) return json(res, 400, { error: "Momento desconocido" });
  const problema = revisarEntrada(momento, datos);
  if (problema) return json(res, 400, { error: problema });

  const guardadas = await respaldo();
  const inicio = Date.now();
  if (!forzarRespaldo) {
    try {
      const respuesta = await preguntar(momento, armarPedido(momento, datos));
      return json(res, 200, { respuesta, fuente: "ia", ms: Date.now() - inicio });
    } catch (e) {
      console.error(`[ia] ${momento}: ${e.message}`);
      if (!guardadas[ejemploId]) return json(res, 503, { error: "La IA no respondió. Intenta de nuevo." });
    }
  }
  if (guardadas[ejemploId]) return json(res, 200, { respuesta: guardadas[ejemploId], fuente: "respaldo", ms: Date.now() - inicio });
  return json(res, 404, { error: "No hay respuesta guardada para este caso" });
}

async function cotizacion(req, res) {
  const q = new URL(req.url, "http://x").searchParams;
  const monto = Number(q.get("monto"));
  const moneda = q.get("moneda");
  const pais = q.get("pais");
  if (!(monto > 0) || !MONEDAS_ORIGEN.includes(moneda) || !PAISES.includes(pais)) return json(res, 400, { error: "Faltan el monto, la moneda o el país" });
  const resultado = await cotizar({ monto, moneda, pais, destinatarioNuevo: q.get("nuevo") === "1" });
  if (!resultado) return json(res, 404, { error: "No hay tasa para ese par de monedas" });
  json(res, 200, resultado);
}

async function archivo(req, res) {
  const ruta = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  const destino = join(PUBLICO, ruta.endsWith("/") ? `${ruta}index.html` : ruta);
  if (!destino.startsWith(PUBLICO) || !existsSync(destino)) {
    res.writeHead(404);
    return res.end("No existe");
  }
  res.writeHead(200, { "content-type": TIPOS[extname(destino)] || "application/octet-stream", "cache-control": "no-store" });
  res.end(await readFile(destino));
}

createServer(async (req, res) => {
  try {
    if (await rutasFamilia(req, res)) return;
    if (req.method === "GET" && req.url === "/api/ejemplos") return json(res, 200, ejemplos);
    if (req.method === "GET" && req.url === "/api/opciones") return json(res, 200, { paises: PAISES, monedas: MONEDAS_ORIGEN, monedaDe: MONEDA_DE_PARTICIPANTE });
    if (req.method === "GET" && req.url === "/api/tasas") {
      const t = await tasas();
      return json(res, 200, { porUsd: t.porUsd, fecha: t.fecha, fuente: t.fuente });
    }
    if (req.method === "GET" && req.url.startsWith("/api/cotizar?")) return await cotizacion(req, res);
    if (req.method === "POST" && req.url === "/api/revisar") return await revisar(req, res);
    if (req.method === "GET") return await archivo(req, res);
    json(res, 405, { error: "Método no permitido" });
  } catch (e) {
    console.error(e);
    json(res, 500, { error: "Algo falló en el servidor" });
  }
}).listen(PUERTO, "127.0.0.1", () => console.log(`Ojo corriendo en http://localhost:${PUERTO}`));
