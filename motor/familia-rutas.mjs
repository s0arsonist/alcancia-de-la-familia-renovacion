// Rutas de la alcancía de la familia. El servidor las prueba antes de servir archivos.
// La IA arma la alcancía y lee facturas; si no responde y el caso es un ejemplo, sale la respuesta guardada.

import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { preguntar } from "./ia.mjs";
import { convertir, precios } from "./precios.mjs";
import { diferenciaDelCambio, costoDelCambio } from "./cambio.mjs";
import { pedidoAlcancia, pedidoFactura } from "./familia-ia.mjs";
import { ejemplosFamilia } from "../datos/ejemplos-familia.mjs";

const ruta = (relativa) => fileURLToPath(new URL(relativa, import.meta.url));
const CARPETA_FACTURAS = ruta("../datos/facturas/");
const RUTA_RESPALDO = ruta("../datos/respaldo-familia.json");
// Módulos sin disco ni red propia que el navegador usa tal cual.
const MODULOS_DEL_NAVEGADOR = { "/familia/reglas.js": ruta("./familia.mjs"), "/familia/cambio.js": ruta("./cambio.mjs") };

const LIMITE_TEXTO = 50_000;
const LIMITE_CON_IMAGEN = 8_000_000;
const LIMITE_IMAGEN = 5_000_000;
const NOMBRE_DE_FACTURA = /^\/familia\/facturas\/([a-z0-9-]+)\.png$/;

// Los primeros bytes de cada formato, para no confiar en el tipo que declara el navegador.
const FIRMAS = {
  "image/png": (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  "image/webp": (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP",
  "image/gif": (b) => b.subarray(0, 4).toString("latin1") === "GIF8",
};

function json(res, estado, cuerpo) {
  res.writeHead(estado, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(cuerpo));
}

async function leerCuerpo(req, limite) {
  let datos = "";
  for await (const trozo of req) {
    datos += trozo;
    if (datos.length > limite) throw Object.assign(new Error("Pedido demasiado grande"), { estado: 413 });
  }
  try {
    return JSON.parse(datos || "{}");
  } catch {
    throw Object.assign(new Error("El pedido no se pudo leer"), { estado: 400 });
  }
}

async function guardadas() {
  if (!existsSync(RUTA_RESPALDO)) return {};
  return JSON.parse(await readFile(RUTA_RESPALDO, "utf8"));
}

// Pregunta a la IA y, si falla o se pidió el modo sin internet, responde con lo guardado para ese ejemplo.
async function responder(res, { momento, pedido, imagen, ejemploId, forzarRespaldo }) {
  const respaldo = (await guardadas())[ejemploId];
  const inicio = Date.now();
  if (!forzarRespaldo) {
    try {
      const respuesta = await preguntar(momento, pedido, imagen);
      return json(res, 200, { respuesta, fuente: "ia", ms: Date.now() - inicio });
    } catch (e) {
      console.error(`[ia] ${momento}: ${e.message}`);
      if (!respaldo) return json(res, 503, { error: "La IA no respondió. Intenta de nuevo." });
    }
  }
  if (respaldo) return json(res, 200, { respuesta: respaldo, fuente: "respaldo", ms: Date.now() - inicio });
  return json(res, 404, { error: "No hay respuesta guardada para este caso" });
}

async function convertirMonto(req, res) {
  const q = new URL(req.url, "http://x").searchParams;
  const de = q.get("de");
  const a = q.get("a");
  const monto = Number(q.get("monto"));
  if (!de || !a || !(monto > 0)) return json(res, 400, { error: "Faltan la moneda de origen, la de destino o el monto" });
  try {
    const cambio = await convertir({ de, a, monto });
    const { pares } = await precios();
    json(res, 200, { ...cambio, diferenciaPct: diferenciaDelCambio(pares, cambio.tramos), costoPct: costoDelCambio(pares, cambio.tramos) * 100 });
  } catch (e) {
    json(res, 400, { error: e.message });
  }
}

async function crear(req, res) {
  const { texto, ejemploId, forzarRespaldo } = await leerCuerpo(req, LIMITE_TEXTO);
  if (!String(texto || "").trim()) return json(res, 400, { error: "Cuéntanos para qué es la alcancía" });
  await responder(res, { momento: "familia", pedido: pedidoAlcancia(texto), ejemploId, forzarRespaldo });
}

function imagenSubida(imagen) {
  if (!imagen || typeof imagen.datos !== "string" || !FIRMAS[imagen.tipo]) return { error: "La foto debe ser PNG, JPG, WEBP o GIF" };
  const bytes = Buffer.from(imagen.datos, "base64");
  if (bytes.length === 0 || bytes.length > LIMITE_IMAGEN) return { error: "La foto está vacía o pesa más de 5 MB" };
  if (!FIRMAS[imagen.tipo](bytes)) return { error: "El archivo no es la imagen que dice ser" };
  return { tipo: imagen.tipo, datos: bytes.toString("base64") };
}

async function factura(req, res) {
  const { ejemploId, imagen, alcancia, forzarRespaldo } = await leerCuerpo(req, LIMITE_CON_IMAGEN);
  if (!alcancia || !String(alcancia.para_que || "").trim() || !Array.isArray(alcancia.categorias)) return json(res, 400, { error: "Faltan los datos de la alcancía" });
  const ejemplo = ejemplosFamilia.facturas.find((f) => f.id === ejemploId);
  let foto;
  if (ejemplo) foto = { tipo: "image/png", datos: (await readFile(`${CARPETA_FACTURAS}${ejemplo.archivo}`)).toString("base64") };
  else {
    foto = imagenSubida(imagen);
    if (foto.error) return json(res, 400, { error: foto.error });
  }
  await responder(res, { momento: "factura", pedido: pedidoFactura(alcancia), imagen: foto, ejemploId: ejemplo?.id, forzarRespaldo });
}

async function enviarArchivo(res, archivo, tipo) {
  if (!existsSync(archivo)) {
    res.writeHead(404);
    return res.end("No existe");
  }
  res.writeHead(200, { "content-type": tipo, "cache-control": "no-store" });
  res.end(await readFile(archivo));
}

// Devuelve true si la ruta era de la alcancía de la familia y ya quedó respondida.
export async function rutasFamilia(req, res) {
  const camino = new URL(req.url, "http://x").pathname;
  try {
    if (req.method === "GET" && camino === "/api/convertir") return await convertirMonto(req, res), true;
    if (req.method === "GET" && camino === "/api/familia/ejemplos") return json(res, 200, ejemplosFamilia), true;
    if (req.method === "POST" && camino === "/api/familia/crear") return await crear(req, res), true;
    if (req.method === "POST" && camino === "/api/familia/factura") return await factura(req, res), true;
    if (req.method === "GET" && camino === "/familia") {
      res.writeHead(302, { location: "/familia/" });
      return res.end(), true;
    }
    if (req.method === "GET" && Object.hasOwn(MODULOS_DEL_NAVEGADOR, camino)) return await enviarArchivo(res, MODULOS_DEL_NAVEGADOR[camino], "text/javascript"), true;
    const foto = req.method === "GET" && camino.match(NOMBRE_DE_FACTURA);
    if (foto) return await enviarArchivo(res, `${CARPETA_FACTURAS}${foto[1]}.png`, "image/png"), true;
  } catch (e) {
    if (!e.estado) throw e;
    return json(res, e.estado, { error: e.message }), true;
  }
  return false;
}
