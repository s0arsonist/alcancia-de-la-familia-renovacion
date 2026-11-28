// Le pide la respuesta a Claude desde la terminal del Mac (sin claves en el código)
// y revisa que tenga la forma esperada antes de devolverla.

import { spawn } from "node:child_process";
import * as esquemas from "./esquemas.mjs";
import * as instrucciones from "./instrucciones.mjs";
import { esquemaAlcancia, esquemaFactura, instruccionesAlcancia, instruccionesFactura } from "./familia-ia.mjs";

const MODELO = process.env.OJO_MODELO || "claude-sonnet-5-5";
const ESPERA_MAXIMA_MS = 45_000;

export const MOMENTOS = {
  mandar: { instrucciones: instrucciones.mandar, esquema: esquemas.revision },
  soporte: { instrucciones: instrucciones.soporte, esquema: esquemas.revision },
  pausa: { instrucciones: instrucciones.pausa, esquema: esquemas.pausa },
  cajita: { instrucciones: instrucciones.cajita, esquema: esquemas.cajita },
  familia: { instrucciones: instruccionesAlcancia, esquema: esquemaAlcancia },
  factura: { instrucciones: instruccionesFactura, esquema: esquemaFactura },
};

// `imagen` es opcional: { tipo: "image/png", datos: "<base64>" }. Con imagen, el pedido viaja como un mensaje con dos partes.
export async function preguntar(momento, pedido, imagen = null) {
  const { instrucciones, esquema } = MOMENTOS[momento];
  const salida = await correrClaude(instrucciones, esquema, pedido, imagen);
  const respuesta = imagen ? resultadoDelFlujo(salida) : JSON.parse(salida).structured_output;
  const errores = validar(respuesta, esquema);
  if (errores.length) throw new Error(`La IA devolvió una respuesta incompleta: ${errores.join("; ")}`);
  return respuesta;
}

function mensajeConImagen(pedido, imagen) {
  const contenido = [
    { type: "image", source: { type: "base64", media_type: imagen.tipo, data: imagen.datos } },
    { type: "text", text: pedido },
  ];
  return `${JSON.stringify({ type: "user", message: { role: "user", content: contenido } })}\n`;
}

// Con imagen la terminal responde renglón por renglón; la respuesta final es el renglón de tipo «result».
function resultadoDelFlujo(salida) {
  for (const renglon of salida.split("\n").reverse()) {
    if (!renglon.trim()) continue;
    const evento = JSON.parse(renglon);
    if (evento.type === "result") return evento.structured_output;
  }
  throw new Error("La IA no devolvió un resultado");
}

function correrClaude(instrucciones, esquema, pedido, imagen = null) {
  const args = [
    "-p",
    "--model", MODELO,
    "--tools", "",
    "--setting-sources", "",
    "--no-session-persistence",
    ...(imagen ? ["--input-format", "stream-json", "--output-format", "stream-json", "--verbose"] : ["--output-format", "json"]),
    "--json-schema", JSON.stringify(esquema),
    "--system-prompt", instrucciones,
  ];
  return new Promise((resolver, rechazar) => {
    const proceso = spawn("claude", args, { stdio: ["pipe", "pipe", "pipe"] });
    let salida = "";
    let errores = "";
    const reloj = setTimeout(() => {
      proceso.kill("SIGKILL");
      rechazar(new Error("La IA tardó demasiado"));
    }, ESPERA_MAXIMA_MS);
    proceso.stdout.on("data", (d) => (salida += d));
    proceso.stderr.on("data", (d) => (errores += d));
    proceso.on("error", (e) => {
      clearTimeout(reloj);
      rechazar(e);
    });
    proceso.on("close", (codigo) => {
      clearTimeout(reloj);
      if (codigo === 0) resolver(salida);
      else rechazar(new Error(`claude terminó con código ${codigo}: ${errores.slice(0, 300)}`));
    });
    proceso.stdin.end(imagen ? mensajeConImagen(pedido, imagen) : pedido);
  });
}

function validar(valor, esquema, ruta = "respuesta") {
  if (esquema.enum) return esquema.enum.includes(valor) ? [] : [`${ruta} no es uno de ${esquema.enum.join(", ")}`];
  if (esquema.type === "string") return typeof valor === "string" ? [] : [`${ruta} no es texto`];
  if (esquema.type === "number") return typeof valor === "number" ? [] : [`${ruta} no es un número`];
  if (esquema.type === "boolean") return typeof valor === "boolean" ? [] : [`${ruta} no es sí/no`];
  if (esquema.type === "array") {
    if (!Array.isArray(valor)) return [`${ruta} no es una lista`];
    return valor.flatMap((v, i) => validar(v, esquema.items, `${ruta}[${i}]`));
  }
  if (esquema.type === "object") {
    if (!valor || typeof valor !== "object") return [`${ruta} falta`];
    const faltan = esquema.required.filter((k) => !(k in valor)).map((k) => `${ruta}.${k} falta`);
    const malos = Object.entries(esquema.properties)
      .filter(([k]) => k in valor)
      .flatMap(([k, sub]) => validar(valor[k], sub, `${ruta}.${k}`));
    return [...faltan, ...malos];
  }
  return [];
}
