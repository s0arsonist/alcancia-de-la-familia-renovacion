// Arma docs/: la alcancía de la familia como sitio sin servidor, lista para un servicio de páginas estáticas (GitHub Pages).
// Borra la carpeta y la crea de nuevo. En ese sitio la IA responde con las respuestas guardadas de los ejemplos
// y las rutas son relativas, así que funciona bajo cualquier subcamino.
// Uso: node herramientas/armar-sitio.mjs [--repositorio https://github.com/usuario/repositorio]

import { copyFile, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { ejemplosFamilia } from "../datos/ejemplos-familia.mjs";

const origen = (relativa) => fileURLToPath(new URL(`../${relativa}`, import.meta.url));
const DESTINO = origen("docs");
const destino = (relativa) => `${DESTINO}/${relativa}`;

const args = process.argv.slice(2);
const repositorio = args.includes("--repositorio") ? args[args.indexOf("--repositorio") + 1] : "";
if (repositorio && !/^https:\/\/[^\s"'<>]+$/.test(repositorio)) {
  console.error("La dirección del repositorio debe empezar por https:// y no llevar espacios ni comillas.");
  process.exit(1);
}

// La página es la misma de publico/familia/, con la marca del modo y las rutas vistas desde la raíz del sitio.
const CAMBIOS_DE_LA_PAGINA = [
  ["<!doctype html>", "<!doctype html>\n<!-- Generado por herramientas/armar-sitio.mjs. No lo edites a mano. -->"],
  ['<html lang="es">', `<html lang="es" data-modo="sin-servidor"${repositorio ? ` data-repositorio="${repositorio}"` : ""}>`],
  ['href="marca/belo-icono.svg"', 'href="familia/marca/belo-icono.svg"'],
  ['href="../app.css"', 'href="app.css"'],
  ['href="familia.css"', 'href="familia/familia.css"'],
  ['src="familia.js"', 'src="familia/familia.js"'],
];

async function pagina() {
  let html = await readFile(origen("publico/familia/index.html"), "utf8");
  for (const [antes, despues] of CAMBIOS_DE_LA_PAGINA) {
    if (html.split(antes).length !== 2) throw new Error(`publico/familia/index.html cambió: esperaba una sola vez «${antes}».`);
    html = html.replace(antes, () => despues);
  }
  return html;
}

// La página del video del pitch es la de pitch/, con la dirección del repositorio si se dio.
async function paginaDelVideo() {
  const pagina = await readFile(origen("pitch/index.html"), "utf8");
  const etiqueta = '<html lang="es">';
  if (pagina.split(etiqueta).length !== 2) throw new Error("pitch/index.html cambió: esperaba una sola vez la etiqueta html.");
  return pagina.replace(etiqueta, () => `<html lang="es"${repositorio ? ` data-repositorio="${repositorio}"` : ""}>`);
}

// Cada ejemplo necesita su respuesta guardada: sin ella, en el sitio ese ejemplo no respondería.
async function respuestas() {
  const guardadas = JSON.parse(await readFile(origen("datos/respaldo-familia.json"), "utf8"));
  const ids = [ejemplosFamilia.crear.id, ...ejemplosFamilia.facturas.map((f) => f.id)];
  const faltan = ids.filter((id) => !guardadas[id]);
  if (faltan.length) throw new Error(`Faltan respuestas guardadas para: ${faltan.join(", ")}. Corre herramientas/generar-respaldo-familia.mjs.`);
  return Object.fromEntries(ids.map((id) => [id, guardadas[id]]));
}

const COPIAS = [
  ["publico/app.css", "app.css"],
  ["publico/ojo.svg", "ojo.svg"],
  ["publico/familia/familia.css", "familia/familia.css"],
  ["publico/familia/familia.js", "familia/familia.js"],
  ["publico/familia/datos.js", "familia/datos.js"],
  ["publico/familia/marca/belo-blanco.svg", "familia/marca/belo-blanco.svg"],
  ["publico/familia/marca/belo-icono.svg", "familia/marca/belo-icono.svg"],
  ["publico/familia/banderas/us.svg", "familia/banderas/us.svg"],
  ["publico/familia/banderas/cl.svg", "familia/banderas/cl.svg"],
  ["publico/familia/banderas/co.svg", "familia/banderas/co.svg"],
  ["publico/familia/banderas/LICENSE.txt", "familia/banderas/LICENSE.txt"],
  ["publico/familia/letra/InterVariable.woff2", "familia/letra/InterVariable.woff2"],
  ["publico/familia/letra/LICENSE.txt", "familia/letra/LICENSE.txt"],
  ["motor/familia.mjs", "familia/reglas.js"],
  ["motor/cambio.mjs", "familia/cambio.js"],
  ["datos/precios-belo.json", "familia/guardado/precios.json"],
  ...ejemplosFamilia.facturas.map((f) => [`datos/facturas/${f.archivo}`, `familia/facturas/${f.archivo}`]),
  ["pitch/alcancia-de-la-familia.mp4", "pitch/alcancia-de-la-familia.mp4"],
  ["pitch/portada.jpg", "pitch/portada.jpg"],
];

const html = await pagina();
const video = await paginaDelVideo();
const guardadas = await respuestas();

await rm(DESTINO, { recursive: true, force: true });
await mkdir(destino("familia/facturas"), { recursive: true });
await mkdir(destino("familia/guardado"), { recursive: true });
await mkdir(destino("familia/letra"), { recursive: true });
await mkdir(destino("familia/marca"), { recursive: true });
await mkdir(destino("familia/banderas"), { recursive: true });
await mkdir(destino("pitch"), { recursive: true });

await writeFile(destino("index.html"), html);
await writeFile(destino("pitch/index.html"), video);
// Sin este archivo, GitHub Pages pasa el sitio por Jekyll, que no hace falta aquí.
await writeFile(destino(".nojekyll"), "");
await writeFile(destino("familia/guardado/respuestas.json"), JSON.stringify(guardadas));
await writeFile(destino("familia/guardado/ejemplos.json"), JSON.stringify(ejemplosFamilia));
for (const [de, a] of COPIAS) await copyFile(origen(de), destino(a));

const archivos = ["index.html", "pitch/index.html", ".nojekyll", "familia/guardado/respuestas.json", "familia/guardado/ejemplos.json", ...COPIAS.map(([, a]) => a)];
let peso = 0;
for (const a of archivos) peso += (await stat(destino(a))).size;
const { fecha } = JSON.parse(await readFile(origen("datos/precios-belo.json"), "utf8"));
console.log(`Sitio armado en docs/: ${archivos.length} archivos, ${(peso / 1_000_000).toFixed(1)} MB.`);
console.log(`Copia de precios del ${fecha}. Enlace al README: ${repositorio || "sin enlace (usa --repositorio)"}.`);
console.log("Para verlo en tu computador: python3 -m http.server 4180 --directory docs");
