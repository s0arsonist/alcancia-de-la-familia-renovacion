// Recorre la alcancía de la familia de punta a punta en un Chrome sin ventana, como lo haría una persona:
// crea, aporta, pide con cuatro facturas, aprueba, rechaza y revisa el registro. Toma una captura en cada paso.
// Necesita el servidor arriba. Uso:
//   node herramientas/recorrer-familia.mjs [--sin-internet] [--url http://localhost:4173] [--capturas carpeta]
// Para el sitio sin servidor (docs/), servido bajo un subcamino: --url http://localhost:4191 --ruta /demo/
// Para verlo como en un teléfono: --ancho 390 --alto 844 --pagina-completa
// Para probar el sitio sin servidor cuando el servicio de precios no responde: --sin-precios

import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const args = process.argv.slice(2);
const opcion = (nombre, porDefecto) => (args.includes(nombre) ? args[args.indexOf(nombre) + 1] : porDefecto);
const SIN_INTERNET = args.includes("--sin-internet");
const URL_BASE = opcion("--url", "http://localhost:4173");
const RUTA = opcion("--ruta", "/familia/");
const ANCHO = Number(opcion("--ancho", 1440));
const ALTO = Number(opcion("--alto", 900));
const PAGINA_COMPLETA = args.includes("--pagina-completa");
const SIN_PRECIOS = args.includes("--sin-precios");
const CAPTURAS = opcion("--capturas", join(tmpdir(), `familia-${SIN_INTERNET ? "sin-internet" : "con-ia"}`));
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PUERTO_CHROME = 9300 + Math.floor(Math.random() * 500);
const ESPERA_MAXIMA_MS = 70_000;

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const perfil = await mkdtemp(join(tmpdir(), "familia-chrome-"));
await mkdir(CAPTURAS, { recursive: true });
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PUERTO_CHROME}`, `--user-data-dir=${perfil}`, `--window-size=${ANCHO},${ALTO}`, "about:blank"], { stdio: "ignore" });

async function pestana() {
  for (let i = 0; i < 60; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO_CHROME}/json/list`)).json();
      const pagina = lista.find((p) => p.type === "page");
      if (pagina) return pagina.webSocketDebuggerUrl;
    } catch {}
    await pausa(150);
  }
  throw new Error("Chrome no abrió");
}

const socket = new WebSocket(await pestana());
await new Promise((ok, mal) => {
  socket.onopen = ok;
  socket.onerror = () => mal(new Error("No se pudo hablar con Chrome"));
});
let turno = 0;
const pendientes = new Map();
const errores = [];
const pedidos = new Map();
const delSitio = (url) => String(url).startsWith(URL_BASE);
socket.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && pendientes.has(m.id)) {
    const { ok, mal } = pendientes.get(m.id);
    pendientes.delete(m.id);
    return m.error ? mal(new Error(m.error.message)) : ok(m.result);
  }
  if (m.method === "Runtime.exceptionThrown") errores.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errores.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Network.requestWillBeSent") pedidos.set(m.params.requestId, m.params.request.url);
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400 && delSitio(m.params.response.url)) errores.push(`${m.params.response.status} ${m.params.response.url}`);
  if (m.method === "Network.loadingFailed" && !m.params.canceled && delSitio(pedidos.get(m.params.requestId))) errores.push(`no cargó ${pedidos.get(m.params.requestId)}: ${m.params.errorText}`);
};
const cdp = (method, params = {}) =>
  new Promise((ok, mal) => {
    const id = ++turno;
    pendientes.set(id, { ok, mal });
    socket.send(JSON.stringify({ id, method, params }));
  });

async function evaluar(expresion) {
  const r = await cdp("Runtime.evaluate", { expression: expresion, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}

async function esperar(expresion, que) {
  const inicio = Date.now();
  while (Date.now() - inicio < ESPERA_MAXIMA_MS) {
    if (await evaluar(`Boolean(${expresion})`)) return Date.now() - inicio;
    await pausa(120);
  }
  throw new Error(`No apareció: ${que || expresion}`);
}

const q = (selector) => `document.querySelector(${JSON.stringify(selector)})`;
const existe = (selector) => esperar(q(selector), selector);
async function tocar(selector) {
  await existe(selector);
  assert.equal(await evaluar(`${q(selector)}.disabled === true`), false, `${selector} está apagado`);
  await evaluar(`${q(selector)}.click()`);
}
const texto = (selector) => evaluar(`${q(selector)}?.innerText ?? ""`);
const IZQ = "#pantalla-izq";
const DER = "#pantalla-der";
const accion = (lado, a, extra = "") => `${lado} [data-a="${a}"]${extra}`;

let numero = 0;
async function captura(nombre) {
  await pausa(200);
  // Espera a que terminen los movimientos que no se repiten, como los renglones que aparecen tras la lectura.
  await evaluar(`Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))).then(() => true)`);
  let recorte = {};
  if (PAGINA_COMPLETA) {
    const { cssContentSize } = await cdp("Page.getLayoutMetrics");
    recorte = { captureBeyondViewport: true, clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 } };
  }
  const { data } = await cdp("Page.captureScreenshot", { format: "png", ...recorte });
  const archivo = join(CAPTURAS, `${String(++numero).padStart(2, "0")}-${nombre}.png`);
  await writeFile(archivo, Buffer.from(data, "base64"));
  return archivo;
}
const alFondo = (lado) => evaluar(`${q(lado)}.scrollTop = ${q(lado)}.scrollHeight`);
const saldo = async () => Number((await texto(`${IZQ} .saldo-n`)).replace(/[^\d,]/g, "").replace(",", "."));
const tiempos = [];
const anotarFuente = async (lado, que) => tiempos.push(`${que}: ${(await texto(`${lado} .fuente:last-of-type`)).trim()}`);

// Pide un gasto desde el teléfono de quien compra, con una de las fotos de ejemplo.
async function pedirGasto(id) {
  await tocar(accion(DER, "ir", '[data-vista="pedir"]'));
  await tocar(accion(DER, "foto-ejemplo", `[data-id="${id}"]`));
  await existe(`${DER} .resultado`);
  await anotarFuente(DER, id);
}
const enviarSolicitud = () => tocar(accion(DER, "enviar"));
const verComo = (id) => tocar(`#quien-izq [data-id="${id}"]`);
const volverALaAlcancia = async (lado) => {
  if (await evaluar(`Boolean(${q(`${lado} .volver`)})`)) await tocar(`${lado} .volver`);
};
async function abrirPendiente() {
  await volverALaAlcancia(IZQ);
  await tocar(accion(IZQ, "abrir"));
  await existe(`${IZQ} .chequeos`);
}
async function aportar(id) {
  await verComo(id);
  await volverALaAlcancia(IZQ);
  const antes = await saldo();
  await tocar(accion(IZQ, "aportar"));
  await esperar(`!${q(`${IZQ} .cargando`)} && ${q(`${IZQ} .saldo-n`)}`, "el saldo después de aportar");
  const despues = await saldo();
  assert.ok(despues > antes, `el saldo no subió al aportar (${antes} → ${despues})`);
  return despues;
}

try {
  await cdp("Runtime.enable");
  await cdp("Page.enable");
  await cdp("Network.enable");
  // Solo afecta al sitio sin servidor, que lee los precios desde el navegador: así se prueba la copia guardada.
  if (SIN_PRECIOS) await cdp("Network.setBlockedURLs", { urls: ["*://api.belo.app/*"] });
  await cdp("Emulation.setDeviceMetricsOverride", { width: ANCHO, height: ALTO, deviceScaleFactor: 1, mobile: ANCHO < 800 });
  await cdp("Page.navigate", { url: `${URL_BASE}${RUTA}` });
  await esperar(`${q(`${IZQ} textarea`)}?.value.length > 50`, "el ejemplo precargado");
  if (SIN_INTERNET && !(await evaluar(`${q("[data-sin-internet]")}.checked`))) await tocar("[data-sin-internet]");
  await captura("crear");

  // El sitio sin servidor no tiene IA en vivo: un texto propio no da error, explica dónde sí funciona.
  const sinServidor = await evaluar(`document.documentElement.dataset.modo === "sin-servidor"`);
  if (sinServidor) {
    assert.match(await texto(".en-linea"), /respuestas guardadas/, "falta el aviso de la versión en línea");
    await evaluar(`(() => { const campo = ${q(`${IZQ} textarea`)}; campo.value = "Quiero juntar para un viaje con mis primos."; campo.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await tocar(accion(IZQ, "armar"));
    await existe(`${IZQ} .aviso[role="status"]`);
    assert.match(await texto(`${IZQ} .aviso[role="status"]`), /versión en línea/);
    assert.equal(await evaluar(`Boolean(${q(`${IZQ} .error`)})`), false, "un texto propio no debe verse como un error");
    await captura("texto-propio");
    await tocar(accion(IZQ, "ejemplo-crear"));
    await esperar(`${q(`${IZQ} textarea`)}?.value.length > 50 && !${q(`${IZQ} .aviso[role="status"]`)}`, "el ejemplo de vuelta");
  }

  // Paso 1 · Crear
  await tocar(accion(IZQ, "armar"));
  await existe(accion(IZQ, "crear"));
  await anotarFuente(IZQ, "crear la alcancía");
  await captura("propuesta");
  await tocar(accion(IZQ, "crear"));
  await existe(accion(IZQ, "aportar"));
  assert.equal(await saldo(), 0);
  await captura("alcancia-recien-creada");

  // Paso 2 · Aportar: cada quien desde su teléfono
  const trasLaura = await aportar("m0");
  await verComo("m1");
  assert.match(await texto(`${IZQ} .camino`), /Andrés pone[\s\S]*CLP[\s\S]*A la alcancía[\s\S]*USDT[\s\S]*En Colombia[\s\S]*COP/, "el camino del aporte de Andrés");
  assert.match(await texto(`${IZQ} .tasa`), /1 USDT = CLP\s[\d.]+\. El cambio cuesta CLP\s[\d.]+ \([\d,]+ %\)/, "la tasa y el costo del cambio de Andrés");
  await captura("aporte-andres");
  const trasAndres = await aportar("m1");
  assert.ok(Math.abs(trasAndres - 600) < 0.5, `con los dos aportes debería haber 600 USDT y hay ${trasAndres}`);
  await captura("aportes-hechos");

  // Paso 3 · Pedir: la ferretería
  await tocar(accion(DER, "ir", '[data-vista="pedir"]'));
  await existe(`${DER} .miniaturas`);
  if (sinServidor) assert.equal(await evaluar(`Boolean(${q(`${DER} [data-subir]`)}) || !${q(`${DER} .subir.apagada`)}`), false, "en el sitio sin servidor no se sube una foto propia: se explica");
  await captura("pedir-fotos");
  await tocar(accion(DER, "ir", '[data-vista="alcancia"]'));
  await pedirGasto("factura-ferreteria");
  assert.match(await texto(`${DER} .resultado`), /Cabe en lo acordado/);
  await captura("lectura-ferreteria");
  await enviarSolicitud();

  // Paso 4 · Aprobar: una sola aprobación, directo al comercio
  await verComo("m0");
  await existe(`${IZQ} .pendiente`);
  await captura("solicitud-por-aprobar");
  await abrirPendiente();
  await captura("solicitud-ferreteria");
  await alFondo(IZQ);
  await captura("solicitud-ferreteria-abajo");
  await tocar(accion(IZQ, "aprobar"));
  await existe(`${IZQ} .pagado`);
  assert.match(await texto(IZQ), /Pago enviado[\s\S]*Ferretería El Alero[\s\S]*@ferrealero[\s\S]*Aprobó\s+Laura/);
  await captura("pagado-ferreteria");
  await volverALaAlcancia(IZQ);
  const trasFerreteria = await saldo();
  assert.ok(Math.abs(trasFerreteria - (trasAndres - 1036000 / 3441.24)) < 1.5, `saldo tras la ferretería: ${trasFerreteria}`);

  // El televisor no cabe en lo acordado: llega con el aviso y la persona lo rechaza
  await pedirGasto("factura-televisor");
  assert.match(await texto(`${DER} .resultado`), /No cabe en lo acordado/);
  await captura("lectura-televisor");
  await enviarSolicitud();
  await abrirPendiente();
  await captura("solicitud-televisor");
  assert.equal(await evaluar(`${q(accion(IZQ, "aprobar"))}.disabled`), true, "sin saldo no se puede aprobar el televisor");
  await tocar(accion(IZQ, "rechazar"));
  await existe(`${IZQ} .ambar-borde`);
  await volverALaAlcancia(IZQ);
  assert.equal(await saldo(), trasFerreteria, "rechazar no mueve plata");

  // La cocina no alcanza con el saldo que queda: hay que aportar otra vez, y pasa el tope
  await pedirGasto("factura-cocina");
  assert.match(await texto(`${DER} .resultado`), /No alcanza el saldo/);
  await captura("lectura-cocina-sin-saldo");
  await enviarSolicitud();
  await aportar("m0");
  const conSegundaRonda = await aportar("m1");
  await verComo("m0");
  await abrirPendiente();
  assert.match(await texto(IZQ), /Tienen que aprobar Laura y Andrés/);
  await alFondo(IZQ);
  await captura("solicitud-cocina-dos-aprobaciones");
  await tocar(accion(IZQ, "aprobar"));
  await esperar(`/Ya la aprobaste/.test(${q(IZQ)}.innerText)`, "el aviso de que falta la otra aprobación");
  assert.equal(await evaluar(`Boolean(${q(`${IZQ} .pagado`)} || ${q(`${IZQ} .decidido`)})`), false, "con una sola aprobación todavía no se paga");
  await verComo("m1");
  await existe(accion(IZQ, "aprobar"));
  await alFondo(IZQ);
  await captura("solicitud-cocina-segunda-persona");
  await tocar(accion(IZQ, "aprobar"));
  await existe(`${IZQ} .pagado`);
  assert.match(await texto(IZQ), /Aprobaron\s+Laura y Andrés/);
  await captura("pagado-cocina-dos-aprobaciones");
  await volverALaAlcancia(IZQ);
  const trasCocina = await saldo();
  assert.ok(Math.abs(trasCocina - (conSegundaRonda - 1526000 / 3441.24)) < 1.5, `saldo tras la cocina: ${trasCocina}`);

  // El maestro de obra: cuenta a mano, y la plata sale a la cuenta de quien compra
  await pedirGasto("factura-maestro");
  assert.match(await texto(`${DER} .resultado`), /Cabe en lo acordado/);
  await captura("lectura-maestro");
  await enviarSolicitud();
  await verComo("m0");
  await abrirPendiente();
  await tocar(accion(IZQ, "salida", '[data-v="cuenta"]'));
  await tocar(accion(IZQ, "aprobar"));
  await existe(`${IZQ} .pagado`);
  assert.match(await texto(IZQ), /A la cuenta de\s+Rosa[\s\S]*Para pagarle a/);
  await captura("pagado-maestro");

  // Paso 5 · Registro: lo mismo en los dos teléfonos
  await volverALaAlcancia(IZQ);
  await tocar(accion(IZQ, "ir", '[data-vista="registro"]'));
  await tocar(accion(DER, "ir", '[data-vista="registro"]'));
  await existe(`${DER} .reg`);
  const movimientos = (lado) => evaluar(`document.querySelectorAll(${JSON.stringify(`${lado} .reg`)}).length`);
  assert.equal(await movimientos(IZQ), 8, "4 aportes y 4 gastos en el registro de quien aporta");
  assert.equal(await movimientos(DER), 8, "el mismo registro en el teléfono de quien compra");
  await captura("registro");
  await alFondo(IZQ);
  await alFondo(DER);
  await captura("registro-abajo");
  assert.match(await texto(".pasos-guia .ahora"), /Registro/);

  assert.deepEqual(errores, [], "errores en la consola del navegador");
  console.log(`Recorrido completo ${SIN_INTERNET ? "en modo sin internet" : "con la IA"}: ${numero} capturas en ${CAPTURAS}`);
  console.log(`Saldos: ${trasLaura} → ${trasAndres} → ${trasFerreteria} → ${conSegundaRonda} → ${trasCocina}`);
  for (const t of tiempos) console.log(`  ${t}`);
} catch (e) {
  await captura("fallo").catch(() => {});
  console.error(`FALLÓ: ${e.message}`);
  if (errores.length) console.error(`Errores del navegador: ${errores.join(" | ")}`);
  process.exitCode = 1;
} finally {
  socket.close();
  chrome.kill();
  await pausa(300);
  await rm(perfil, { recursive: true, force: true }).catch(() => {});
}
