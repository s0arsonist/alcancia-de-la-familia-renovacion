// Convierte las facturas de ejemplo (datos/facturas/*.html) en imágenes PNG con Chrome sin ventana.
// Todo lo que aparece en ellas es inventado y cada una lleva el sello «Ejemplo para una demo».
// Uso: node herramientas/generar-facturas.mjs

import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";

const correr = promisify(execFile);
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const CARPETA = fileURLToPath(new URL("../datos/facturas/", import.meta.url));
const FACTURAS = [
  { nombre: "ferreteria", ancho: 760, alto: 900 },
  { nombre: "maestro", ancho: 720, alto: 800 },
  { nombre: "cocina", ancho: 760, alto: 920 },
  { nombre: "televisor", ancho: 520, alto: 820 },
];

const perfil = await mkdtemp(join(tmpdir(), "facturas-chrome-"));
try {
  for (const { nombre, ancho, alto } of FACTURAS) {
    const salida = join(CARPETA, `${nombre}.png`);
    await correr(CHROME, [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      `--user-data-dir=${perfil}`,
      `--window-size=${ancho},${alto}`,
      `--screenshot=${salida}`,
      pathToFileURL(join(CARPETA, `${nombre}.html`)).href,
    ]);
    console.log(`listo: datos/facturas/${nombre}.png`);
  }
} finally {
  await rm(perfil, { recursive: true, force: true });
}
