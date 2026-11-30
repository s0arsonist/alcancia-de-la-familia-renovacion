// De dónde salen los datos de la alcancía de la familia.
// Con servidor, de sus rutas: ahí la IA responde en vivo. Sin servidor (el sitio en línea), de las respuestas guardadas
// y de los precios públicos de Belo, leídos desde el navegador con la misma regla de cambio que usa el servidor.
// El modo no se adivina: herramientas/armar-sitio.mjs marca el HTML que genera con data-modo="sin-servidor".

import { enVivo, convertirCon, diferenciaDelCambio, costoDelCambio } from "./cambio.js";

const raiz = document.documentElement;
export const SIN_SERVIDOR = raiz.dataset.modo === "sin-servidor";
// Dirección del repositorio, si se dio al generar el sitio. Solo se acepta una dirección https.
export const REPOSITORIO = /^https:\/\/[^\s"'<>]+$/.test(raiz.dataset.repositorio || "") ? raiz.dataset.repositorio : "";

const aqui = (relativa) => new URL(relativa, import.meta.url).href;
export const RUTA_BELO = aqui("marca/belo-blanco.svg");
export const RUTA_ICONO = aqui("marca/belo-icono.svg");
// La página del video del pitch. Solo existe en el sitio en línea.
export const RUTA_VIDEO = aqui("../pitch/");
export const rutaFoto = (archivo) => aqui(`facturas/${archivo}`);
export const rutaBandera = (codigo) => aqui(`banderas/${codigo}.svg`);

const VIGENCIA_PRECIOS_MS = 60 * 1000;

// Algo que la versión en línea no hace. Se le explica a la persona; no es una falla.
class Explicacion extends Error {
  amable = true;
}

async function pedir(url, cuerpo) {
  const r = await fetch(url, cuerpo ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) } : undefined);
  const datos = await r.json();
  if (!r.ok) throw new Error(datos.error || "Algo falló. Intenta de nuevo.");
  return datos;
}

const conServidor = {
  ejemplos: () => pedir("/api/familia/ejemplos"),
  crear: (cuerpo) => pedir("/api/familia/crear", cuerpo),
  factura: (cuerpo) => pedir("/api/familia/factura", cuerpo),
  convertir: (de, a, monto) => pedir(`/api/convertir?${new URLSearchParams({ de, a, monto })}`),
};

const archivos = new Map();
function guardado(nombre) {
  if (!archivos.has(nombre)) {
    archivos.set(
      nombre,
      fetch(aqui(`guardado/${nombre}.json`)).then((r) => {
        if (!r.ok) throw new Error("No se pudo cargar la demo. Recarga la página.");
        return r.json();
      }),
    );
  }
  return archivos.get(nombre);
}

let precios = null;
function preciosDeHoy() {
  if (precios && Date.now() < precios.vence) return precios.lectura;
  const lectura = enVivo((url, opciones) => fetch(url, opciones)).catch(async () => {
    const { pares, fecha } = await guardado("precios");
    return { pares, fecha, fuente: "guardado" };
  });
  precios = { lectura, vence: Date.now() + VIGENCIA_PRECIOS_MS };
  return lectura;
}

async function respuestaGuardada(ejemploId, explicacion) {
  const respuesta = (await guardado("respuestas"))[ejemploId];
  if (!respuesta) throw new Explicacion(explicacion);
  return { respuesta: structuredClone(respuesta), fuente: "respaldo", ms: 0 };
}

const sinServidor = {
  ejemplos: () => guardado("ejemplos"),
  crear: ({ ejemploId }) =>
    respuestaGuardada(ejemploId, "En esta versión en línea la IA solo responde al ejemplo. Para escribir tu propio caso, corre el proyecto en tu computador. Aquí puedes seguir con el ejemplo."),
  factura: ({ ejemploId }) =>
    respuestaGuardada(ejemploId, "En esta versión en línea la IA solo lee las fotos de ejemplo. Para leer tu propia foto, corre el proyecto en tu computador."),
  async convertir(de, a, monto) {
    const { pares, fecha, fuente } = await preciosDeHoy();
    const cambio = convertirCon({ pares, de, a, monto: Number(monto) });
    return { ...cambio, fecha, fuente, diferenciaPct: diferenciaDelCambio(pares, cambio.tramos), costoPct: costoDelCambio(pares, cambio.tramos) * 100 };
  },
};

export const datos = SIN_SERVIDOR ? sinServidor : conServidor;
