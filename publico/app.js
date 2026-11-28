// Pantallas de la demo. Todo el estado vive en `estado` y cada cambio vuelve a dibujar.

import { PANTALLAS, MAS, PRIMEROS_PASOS, TIPOS_DE_ALCANCIA } from "./billetera.js";

const pantalla = document.getElementById("pantalla");
const panel = document.getElementById("panel");
const tabs = document.getElementById("tabs");
const hoja = document.getElementById("hoja");

const ENVIO_VACIO = { monto: "", moneda: "USD", destinatario: "", pais: "", destinatarioNuevo: true };
const PREGUNTAS = {
  deQuien: { texto: "¿De quién es esta plata?", opciones: ["Mía", "De familiares", "De clientes", "Otro"] },
  paraQue: { texto: "¿Para qué es? Cuéntalo con tus palabras." },
  aCambio: { texto: "¿Alguien te pidió recibirla o reenviarla a cambio de algo?", opciones: ["No", "Sí"] },
};
const EDAD_REFUERZO = 60;
const DIAS_CUENTA_NUEVA = 30;
const NIVEL = { verde: "Parece normal", amarillo: "Conviene verificar", rojo: "Huele a estafa" };
const NIVEL_SOPORTE = { verde: "Parece oficial", amarillo: "No es seguro", rojo: "Es falso" };

const ESPERA = {
  mandar: ["Leyendo la conversación…", "Buscando señales de engaño…", "Preparando qué puedes hacer…"],
  soporte: ["Leyendo el mensaje…", "Comparando con los canales oficiales…", "Preparando la respuesta…"],
  pausa: ["Leyendo tus respuestas…", "Comparando con el movimiento…", "Armando el resumen para el analista…"],
  cajita: ["Leyendo lo que escribiste…", "Armando la alcancía…", "Anotando para qué es la plata…"],
};

const FRECUENCIA = { una_vez: "una sola vez", semanal: "cada semana", quincenal: "cada quincena", mensual: "cada mes", sin_definir: "sin fecha fija" };
const BANDERA = { Argentina: "🇦🇷", Bolivia: "🇧🇴", Brasil: "🇧🇷", Chile: "🇨🇱", Colombia: "🇨🇴", Ecuador: "🇪🇨", México: "🇲🇽", Paraguay: "🇵🇾", Perú: "🇵🇪", "República Dominicana": "🇩🇴", Uruguay: "🇺🇾", Venezuela: "🇻🇪", "Estados Unidos": "🇺🇸", España: "🇪🇸" };

const HOJAS = {
  invitar: () => ({
    titulo: "Invita a tu gente",
    texto: "Comparte este enlace. Solo entra quien tú apruebes, y cada persona aporta desde su país y en su moneda.",
    canal: `ojo.example/cajita/${cajitaAbierta().id}`,
  }),
  igual: {
    titulo: "Esto sigue igual que hoy",
    texto: "El prototipo deja esta parte como es hoy. Lo que cambia está marcado con «Nuevo»: Transferir, las alcancías compartidas, el Centro de ayuda, Seguridad y el movimiento en espera.",
  },
  mas: () => ({ html: masHtml(), alta: true }),
  qr: { titulo: "¡Ya puedes pagar con QR!", texto: "Usa tus saldos para pagar en Argentina, Perú, Bolivia, Colombia y Brasil." },
  moneda: { titulo: "Elige la moneda de referencia", texto: "El valor de tus activos se muestra en la moneda que elijas: COP (COL Token) o USD₮ (Tether USD)." },
  payoneer: { titulo: "Payoneer", texto: "Vincula tu cuenta para pasar tus fondos a la billetera. Ingresas saldos en libras, dólares o euros y se acreditan en USDC. Comisión: 4 %." },
  airtm: { titulo: "Airtm", texto: "Recibe tus saldos en USDC por la red Stellar. Sin comisión por comprar. La acreditación es inmediata y puede demorar hasta 10 minutos." },
  articulo: { titulo: "Artículo de ayuda", texto: "En la app real aquí se abre el artículo. El prototipo no copia su texto." },
  pausar: { titulo: "¿Cómo pausar mi cuenta?", texto: "Hoy, para pausar tu cuenta por un robo o por un acceso que no reconoces, hay que escribirle a soporte por el chat de la app o por correo y pedirlo." },
  rendimientos: { titulo: "Activa tus rendimientos", texto: "Todas las monedas pueden generar rendimientos. Tus activos siguen disponibles y cada moneda se gestiona por separado. Los rendimientos son eventuales y no están garantizados." },
  canales: {
    titulo: "Nuestros canales oficiales",
    ambar: "Damos soporte sobre tu cuenta únicamente por el chat de la app y por correo electrónico.",
    canal: "ayuda@ojo-billetera.example",
  },
};

const TRAZOS = {
  recargar: '<path d="M7 7l10 10M17 9v8H9"/>',
  intercambiar: '<path d="M4 9h13l-3-3M20 15H7l3 3"/>',
  transferir: '<path d="M7 17L17 7M9 7h8v8"/>',
  ayuda: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 1-1 1.700M12 17h.01"/>',
  campana: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.500 2h-15zM10 20a2 2 0 0 0 4 0"/>',
  inicio: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  fondos: '<circle cx="12" cy="12" r="9"/><path d="M14.500 9.500c-.5-1-1.500-1.500-2.500-1.500-1.400 0-2.500.8-2.500 2s1 1.700 2.500 2 2.500.8 2.500 2-1.100 2-2.500 2c-1 0-2-.5-2.500-1.500M12 6.500V8m0 8v1.500"/>',
  tarjeta: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 17v3h-3"/>',
  ojo: '<path d="M2 12s3.500-6 10-6 10 6 10 6-3.500 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  atras: '<path d="M15 5l-7 7 7 7"/>',
  escudo: '<path d="M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6z"/>',
  sobre: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  listo: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  caja: '<path d="M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3 9l2.500-4h13L21 9M10 13h4"/>',
  enlace: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  mundo: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.500 3 14.500 0 18M12 3c-3 3.500-3 14.500 0 18"/>',
  pix: '<path d="M12 3l9 9-9 9-9-9z"/>',
  crecer: '<path d="M4 16l5-5 4 4 7-8M15 7h5v5"/>',
  banco: '<path d="M4 10l8-5 8 5M6 10v8M10 10v8M14 10v8M18 10v8M4 19h16"/>',
  tag: '<circle cx="12" cy="12" r="9"/><path d="M8 11c1.200 3 6.800 3 8 0"/>',
};
const ico = (nombre, tam = 22) =>
  `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;

const estado = {
  pantalla: "inicio",
  ejemplos: [],
  opciones: { paises: [], monedas: [] },
  sinInternet: false,
  hoja: null,
  pasosAbiertos: false,
  revisando: "mandar",
  perfil: { nombre: "Ana Gómez", edad: 67, diasDeCuenta: 400 },
  refuerzoElegido: null,
  tasas: null,
  cajitas: [],
  cajitaAbierta: null,
  cajita: { texto: "", ejemploId: null },
  mandar: { envio: { ...ENVIO_VACIO }, texto: "", ejemploId: null, cotizacion: null, ruta: "tag", pidieron: false },
  soporte: { texto: "", ejemploId: null },
  pausa: { ejemploId: null, movimiento: "", respuestas: { deQuien: "", paraQue: "", aCambio: "" } },
  resultado: null,
  decision: null,
  error: null,
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ejemplosDe = (momento) => estado.ejemplos.filter((e) => e.momento === momento);

// Protección reforzada: viene prendida según la persona y cualquiera la puede cambiar en Seguridad.
const refuerzoPorDefecto = () => estado.perfil.edad >= EDAD_REFUERZO || estado.perfil.diasDeCuenta < DIAS_CUENTA_NUEVA;
const refuerzoActivo = () => estado.refuerzoElegido ?? refuerzoPorDefecto();
function motivoRefuerzo() {
  if (estado.refuerzoElegido === true) return "La prendiste tú. Puedes apagarla cuando quieras.";
  if (estado.refuerzoElegido === false) return "La apagaste tú. Puedes volver a prenderla cuando quieras.";
  if (estado.perfil.edad >= EDAD_REFUERZO) return `Viene prendida para personas de ${EDAD_REFUERZO} años o más. Puedes apagarla cuando quieras.`;
  if (estado.perfil.diasDeCuenta < DIAS_CUENTA_NUEVA) return "Viene prendida en cuentas nuevas. Puedes apagarla cuando quieras.";
  return `Viene apagada. Se prende sola para personas de ${EDAD_REFUERZO} años o más y en cuentas nuevas.`;
}

// Cajitas compartidas: varias personas juntan plata, cada una desde su país y en su moneda.
const cajitaAbierta = () => estado.cajitas.find((c) => c.id === estado.cajitaAbierta);
const juntado = (c) => c.participantes.filter((x) => x.aporto).length * c.cuota;
const nombreCorto = (texto) => texto.split(/[,(]/)[0].trim();
function convertir(monto, de, a) {
  const t = estado.tasas?.porUsd;
  return t?.[de] && t?.[a] ? (monto / t[de]) * t[a] : null;
}
function cuotaDe(participante, c) {
  const moneda = estado.opciones.monedaDe[participante.pais];
  const enSuMoneda = moneda && moneda !== c.meta_moneda ? convertir(c.cuota, c.meta_moneda, moneda) : null;
  return enSuMoneda ? `${plata(enSuMoneda, moneda)} ≈ ${plata(c.cuota, c.meta_moneda)}` : plata(c.cuota, c.meta_moneda);
}
function armarCajita(propuesta) {
  return { ...propuesta, id: `c${Date.now().toString(36)}`, cuota: propuesta.meta_monto / propuesta.participantes.length, participantes: propuesta.participantes.map((x) => ({ ...x, aporto: false })) };
}
const participanteHtml = (x, c, derecha = "") => `
  <div class="aporte"><span class="bandera">${BANDERA[x.pais] || "👤"}</span><div><b>${esc(x.nombre)}</b><small>${x.pais ? `${esc(x.pais)} · ` : ""}${cuotaDe(x, c)}</small></div>${derecha}</div>`;

const SIN_CENTAVOS = new Set(["ARS", "CLP", "COP", "PYG"]);
const numero = (n, decimales) => n.toLocaleString("es-CO", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
const plata = (n, moneda) => `${moneda} ${numero(n, SIN_CENTAVOS.has(moneda) ? 0 : 2)}`;
const porcentaje = (n) => `${numero(n, n % 1 ? 1 : 0)} %`;
const rutaElegida = () => estado.mandar.cotizacion?.rutas.find((r) => r.id === estado.mandar.ruta);

let turnoCotizacion = 0;
let relojCotizacion;
function pedirCotizacion(espera = 400) {
  clearTimeout(relojCotizacion);
  relojCotizacion = setTimeout(async () => {
    const turno = ++turnoCotizacion;
    const { monto, moneda, pais, destinatarioNuevo } = estado.mandar.envio;
    let cotizacion = null;
    if (Number(monto) > 0 && pais) {
      const q = new URLSearchParams({ monto, moneda, pais, nuevo: destinatarioNuevo ? "1" : "0" });
      const r = await fetch(`/api/cotizar?${q}`);
      if (r.ok) cotizacion = await r.json();
    }
    if (turno !== turnoCotizacion) return;
    estado.mandar.cotizacion = cotizacion;
    dibujarCotizacion();
  }, espera);
}

function dibujarCotizacion() {
  const caja = pantalla.querySelector("#cotizacion");
  if (caja) caja.innerHTML = cotizacionHtml();
}

function costoEnPalabras(c, ruta) {
  if (ruta.costoPct === 0) return "Llega todo: este envío no tiene costo.";
  const partes = [ruta.comisionPct ? `${porcentaje(ruta.comisionPct)} de comisión` : "", c.margenPct ? `${porcentaje(c.margenPct)} de cambio` : ""].filter(Boolean);
  return `De cada 100 que mandas, llegan ${numero(100 - ruta.costoPct, 2)}. Costo total: ${plata(ruta.costo, c.origen.moneda)} (${partes.join(" + ")}).`;
}

function cotizacionHtml() {
  const c = estado.mandar.cotizacion;
  if (!c) return `<p class="ayuda-txt">Escribe el monto y elige el país para ver cuánto llega y cuándo, antes de confirmar.</p>`;
  const ruta = rutaElegida();
  const hayCambio = c.origen.moneda !== c.destino.moneda;
  const fecha = c.tasaFecha.split("-").reverse().slice(0, 2).join("/");
  return `
    <p class="rotulo-seccion">Antes de confirmar</p>
    <div class="cotiza">
      <div class="cotiza-fila">
        <small>Cuánto llega</small>
        <strong>${plata(ruta.llega, c.destino.moneda)}</strong>
        <span>${costoEnPalabras(c, ruta)}</span>
      </div>
      <div class="rutas">
        ${c.rutas.map((r) => `<button class="ruta ${r.id === ruta.id ? "activa" : ""}" data-ruta="${r.id}"><b>${r.nombre}</b><small>${r.detalle}</small><em>${r.costoPct ? `Costo ${porcentaje(r.costoPct)}` : "Sin costo"} · ${r.plazo}</em></button>`).join("")}
      </div>
      <div class="cotiza-fila">
        <small>Cuándo llega</small>
        <b>${ruta.plazo}</b>
        ${c.puedeQuedarEnEspera ? `<span class="espera-nota">Es tu primer envío a esta persona y el monto es alto: puede quedar en espera para una revisión. Si pasa, te hacemos 3 preguntas y tu cuenta sigue funcionando.</span>` : ""}
      </div>
      <p class="cotiza-pie">${hayCambio ? `Tu tasa: 1 ${c.origen.moneda} = ${numero(c.tasaAplicada, c.tasaAplicada >= 100 ? 0 : 4)} ${c.destino.moneda} (mercado: ${numero(c.tasaMercado, c.tasaMercado >= 100 ? 0 : 4)}, del ${fecha}${c.tasaFuente === "guardada" ? ", guardada" : ""}).` : "Sin cambio de moneda."} Comisiones y plazos de ejemplo.</p>
    </div>`;
}

function resumenEnvioHtml() {
  const c = estado.mandar.cotizacion;
  const ruta = rutaElegida();
  if (!c || !ruta) return "";
  return `<div class="resumen"><span>Envías <b>${plata(c.origen.monto, c.origen.moneda)}</b></span><span>Llegan <b>${plata(ruta.llega, c.destino.moneda)}</b></span><span>${ruta.nombre} · ${ruta.plazo}</span></div>`;
}

function ir(nombre) {
  estado.pantalla = nombre;
  estado.error = null;
  estado.hoja = null;
  dibujar();
  pantalla.scrollTop = 0;
}

function animarEspera(momento) {
  let paso = 0;
  return setInterval(() => {
    const p = pantalla.querySelector(".cargando p");
    paso = Math.min(paso + 1, ESPERA[momento].length - 1);
    if (p) p.textContent = ESPERA[momento][paso];
  }, 3500);
}

async function revisar(momento, datos, ejemploId) {
  estado.revisando = momento;
  ir("revisando");
  const reloj = animarEspera(momento);
  try {
    const r = await fetch("/api/revisar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ momento, ejemploId, forzarRespaldo: estado.sinInternet, ...datos }),
    });
    const cuerpo = await r.json();
    if (!r.ok) throw new Error(cuerpo.error || "No se pudo revisar");
    estado.resultado = { momento, ...cuerpo };
    estado.decision = null;
    ir(`resultado-${momento}`);
  } catch (e) {
    ir({ pausa: "pausa-preguntas", cajita: "cajita-nueva" }[momento] || momento);
    estado.error = e.message;
    dibujar();
  } finally {
    clearInterval(reloj);
  }
}

// ---------- Pantallas del teléfono ----------

const barra = (titulo, atras = "inicio", sub = "") => `
  <button class="volver" data-ir="${atras}" aria-label="Volver">${ico("atras", 26)}</button>
  <h1 class="titulo">${titulo}</h1>
  ${sub ? `<p class="subtitulo">${sub}</p>` : ""}`;

const errorHtml = () => (estado.error ? `<div class="error" role="alert">${esc(estado.error)}</div>` : "");
const chipsDe = (momento, activo) =>
  `<div class="chips" aria-label="Ejemplos">${ejemplosDe(momento).map((e) => `<button class="chip ${e.id === activo ? "activo" : ""}" data-ejemplo="${e.id}">${esc(e.etiqueta)}</button>`).join("")}</div>`;

const vistas = {
  inicio: () => `
    <header class="cabecera">
      <button class="quien" data-ir="perfil" aria-label="Mi perfil"><span class="avatar">A</span><b class="tag">$ana</b></button>
      <div class="iconos">
        <button class="redondo" data-ir="ayuda" aria-label="Centro de ayuda">${ico("ayuda", 20)}</button>
        <button class="redondo" data-ir="notificaciones" aria-label="Notificaciones">${ico("campana", 20)}</button>
      </div>
    </header>
    <section class="tarjeta con-insignia">
      <span class="insignia">Nuevo</span>
      <div class="espera-fila">
        <span class="anillo">0/3</span>
        <div><b>Un movimiento quedó en espera</b><small>Responde 3 preguntas y lo revisamos. El resto de tu cuenta sigue funcionando.</small></div>
      </div>
      <button class="boton" data-ir="pausa-aviso">Responder ahora</button>
    </section>
    <section class="tarjeta">
      <div class="fila-entre"><span class="suave">Disponible para usar</span><button class="moneda" data-hoja="moneda">🇺🇸 USD ⌄</button></div>
      <div class="fila-entre"><strong class="saldo-n">1.240,50</strong>${ico("ojo", 24)}</div>
      <button class="pastilla" data-hoja="rendimientos">${ico("crecer", 15)} Activa tus rendimientos ${ico("chevron", 14)}</button>
      <div class="acciones">
        <button data-ir="recargar"><span class="circulo">${ico("recargar", 24)}</span>Recargar</button>
        <button data-hoja="igual"><span class="circulo">${ico("intercambiar", 24)}</span>Intercambiar</button>
        <button data-ir="mandar"><span class="circulo">${ico("transferir", 24)}</span>Transferir</button>
      </div>
      <button class="renglon" data-ir="alcancias"><span class="bandera chica">🐷</span><span>Crear alcancía</span><em class="mini-nuevo">Nuevo</em>${ico("chevron", 16)}</button>
    </section>
    <section class="tarjeta primeros-pasos">
      <button class="pasos-cabeza" data-pasos><span class="anillo avance">3/5</span><span><b>Tus primeros pasos</b><small>Descubre lo que puedes hacer</small></span>${ico("chevron", 18)}</button>
      ${estado.pasosAbiertos ? PRIMEROS_PASOS.map((x) => `<button class="paso" ${destino(x)}><span class="metodo-icono">${ico(x.icono, 18)}</span><span><b>${x.titulo}</b><small>${x.detalle}</small></span>${ico("chevron", 16)}</button>`).join("") : ""}
    </section>
    <div class="promos">
      <button class="promo-chica" data-hoja="igual"><span>🎁</span><span><b>¡Hasta 10% en USD₮!</b><small>Tu saldo en USD₮ te da recompensas extra.</small></span></button>
      <button class="promo-chica" data-ir="recargar-dolares"><span>🇺🇸</span><span><b>Fondos desde EE. UU.</b><small>Comparte un link y recibe fondos al instante.</small></span></button>
      <button class="promo-chica" data-hoja="igual"><span>💠</span><span><b>Pagar con Pix</b><small>Paga en Brasil como un local.</small></span></button>
      <button class="promo-chica" data-ir="tarjetas"><span>💳</span><span><b>Tarjeta global</b><small>Paga en todo el mundo, al instante.</small></span></button>
    </div>
    <div class="fila-entre"><h2>Atajos</h2><button class="enlace-txt simple" data-hoja="mas">Ver más ›</button></div>
    <div class="mas-grilla">${MAS[0].items.map(itemMasHtml).join("")}</div>
    <p class="pie">Prototipo con datos simulados. No es la app oficial de Belo.</p>`,

  fondos: () => `
    ${barra("Fondos")}
    <section class="tarjeta">
      <div class="fila-entre"><span class="suave">Valor total de tus activos</span><button class="moneda" data-hoja="moneda">🇺🇸 USD ⌄</button></div>
      <div class="fila-entre"><strong class="saldo-n">1.240,50</strong>${ico("ojo", 24)}</div>
    </section>
    <p class="rotulo-seccion">Disponible</p>
    <div class="lista">
      <button data-hoja="rendimientos"><span class="fila-izq enlace-txt">${ico("crecer", 16)} Activa tus rendimientos</span>${ico("chevron", 16)}</button>
      <button data-ir="recargar"><span class="fila-izq"><span class="bandera">💵</span><span><b>USD₮</b><small>1.240,50</small></span></span><span class="fila-der"><span class="enlace-txt">Recargar</span>${ico("chevron", 16)}</span></button>
    </div>
    <p class="rotulo-seccion">Reservado</p>
    <div class="lista">
      <button data-ir="alcancias"><span class="fila-izq"><span class="bandera">🐷</span><span><b>Alcancías</b></span></span><span class="fila-der"><span class="enlace-txt">${estado.cajitas.length ? `${estado.cajitas.length} en curso` : "Crear nueva"}</span>${ico("chevron", 16)}</span></button>
    </div>
    <button class="promo" data-ir="monedas"><span>🇧🇷 🇦🇷 🇲🇽 🇨🇱 🇨🇴 🇧🇴 +6</span><b>Compra monedas y pon a mover tu plata</b></button>`,

  tarjetas: () => `
    ${barra("Pedir tu tarjeta")}
    <div class="plastico"><span>🌐 Global</span><b>VISA</b></div>
    <p class="subtitulo centro">Pide tu <b>tarjeta global virtual</b>, ideal para pagar en cualquier parte del mundo.</p>
    <button class="boton" data-hoja="igual">Pedir tarjeta</button>
    <p class="ayuda-txt centro">Debes tener un saldo mayor a 25 USD₮.</p>
    <div class="lista">
      ${[["🌎", "Emitida en el exterior", "Para compras y consumos internacionales sin impuestos."], ["🌐", "Tarjeta internacional Visa", "Ideal para pagar suscripciones, usar de viaje y gastar en todo el mundo."], ["✅", "Lista para usar al instante", "Es gratis y puedes empezar a usarla apenas la solicites."], ["📱", "Disponible en Apple Pay", "Agrega la tarjeta a la Wallet y paga acercando el teléfono."]].map(([e, t, x]) => `<button data-hoja="igual"><span class="fila-izq"><span class="bandera">${e}</span><span><b>${t}</b><small>${x}</small></span></span></button>`).join("")}
    </div>`,

  alcancias: () => `
    ${barra("Alcancías", "inicio", "Planifica con propósito, logra lo que importa.")}
    ${estado.cajitas.map((c) => `<button class="mov" data-cajita="${c.id}"><div><b>👥 ${esc(c.nombre)}</b><small>${plata(juntado(c), c.meta_moneda)} de ${plata(c.meta_monto, c.meta_moneda)} · ${c.participantes.length} personas</small></div>${ico("chevron", 16)}</button>`).join("")}
    <div class="lista">
      ${[["🔒", "Aparte de tu saldo disponible", "Lo reservado no está disponible para gastos, pero puedes retirarlo cuando quieras."], ["🎯", "Cumples tus objetivos", "Define una meta y sigue tu progreso en tiempo real."], ["🌱", "Activos con rendimientos", "Tus alcancías podrían generar rendimientos."]].map(([e, t, x]) => `<button data-hoja="igual"><span class="fila-izq"><span class="bandera">${e}</span><span><b>${t}</b><small>${x}</small></span></span></button>`).join("")}
    </div>
    <button class="boton" data-ir="alcancia-tipo">Crear una alcancía</button>`,

  "alcancia-tipo": () => `
    ${barra("¿Para qué vas a reservar?", "alcancias", "Elige la alcancía que mejor represente tu objetivo.")}
    <div class="tipos">
      ${TIPOS_DE_ALCANCIA.map((t) => `<button class="tipo" data-hoja="igual"><span class="tipo-icono">${t.emoji}</span><span class="fila-entre"><b>${t.nombre}</b>${ico("chevron", 16)}</span></button>`).join("")}
      <button class="tipo ancho con-insignia" data-ir="cajita-nueva"><span class="insignia">Nuevo</span><span class="tipo-icono">👥</span><span class="fila-entre"><span><b>Compartida</b><small>Junta plata con tu familia o tu grupo, cada uno desde su país.</small></span>${ico("chevron", 16)}</span></button>
    </div>`,

  tag: () => `
    ${barra("$tag", "recargar-pesos", "Recibe plata de otros usuarios de la billetera")}
    <div class="tarjeta centro">
      <small class="suave">Inmediata y gratis · entre cuentas de la billetera</small>
      <div class="qr-falso">${ico("qr", 150)}</div>
      <b class="tag">$ana</b>
    </div>
    <button class="boton" data-hoja="igual">Compartir</button>`,

  notificaciones: () => `
    ${barra("Notificaciones 🔔")}
    <div class="vacio">${ico("campana", 40)}<b>No tienes notificaciones</b><small>Cuando recibas notificaciones, las verás aquí</small></div>`,

  mandar: () => {
    const { envio, texto, ejemploId } = estado.mandar;
    return `
    ${barra("Transferir", "inicio", "Antes de confirmar ves cuánto llega, cuándo llega y si es seguro.")}
    ${errorHtml()}
    ${chipsDe("mandar", ejemploId)}
    <div class="fila">
      <label class="campo"><span>Monto</span><input inputmode="decimal" data-envio="monto" value="${esc(envio.monto)}" placeholder="0"></label>
      <label class="campo"><span>Moneda</span><select data-envio="moneda">${estado.opciones.monedas.map((m) => `<option ${m === envio.moneda ? "selected" : ""}>${m}</option>`).join("")}</select></label>
    </div>
    <label class="campo"><span>Para</span><input data-envio="destinatario" value="${esc(envio.destinatario)}" placeholder="Nombre, alias o $tag"></label>
    <label class="campo"><span>País de destino</span><select data-envio="pais"><option value="">Elige el país</option>${estado.opciones.paises.map((p) => `<option ${p === envio.pais ? "selected" : ""}>${p}</option>`).join("")}</select></label>
    <label class="check"><input type="checkbox" data-envio="destinatarioNuevo" ${envio.destinatarioNuevo ? "checked" : ""}> Es la primera vez que le envío</label>
    <div id="cotizacion">${cotizacionHtml()}</div>
    <div class="ojo-cinta"><img src="ojo.svg" alt=""><div><b>¿Es seguro? Si alguien te pidió esta plata por mensaje,</b> pega la conversación y Ojo la revisa. Si no pegas nada, el envío sigue sin pasos extra.</div></div>
    <label class="campo"><span>Conversación (opcional)</span><textarea data-mandar-texto placeholder="Pega aquí el chat de WhatsApp, Instagram o Marketplace">${esc(texto)}</textarea></label>
    <button class="boton" data-accion="mandar">${texto.trim() ? "Revisar con Ojo y continuar" : "Continuar"}</button>`;
  },

  "cajita-nueva": () => `
    ${barra("Alcancía compartida", "alcancia-tipo", "Cuéntanos con tus palabras para qué quieren juntar, quiénes son y cuánto. Ojo la arma por ti.")}
    ${errorHtml()}
    ${chipsDe("cajita", estado.cajita.ejemploId)}
    <label class="campo"><span>¿Para qué es?</span><textarea data-cajita-texto placeholder="Por ejemplo: somos 3 hermanos y queremos juntar cada mes para…">${esc(estado.cajita.texto)}</textarea></label>
    <button class="boton" data-accion="cajita" ${estado.cajita.texto.trim() ? "" : "disabled"}>Armar la alcancía</button>`,

  "resultado-cajita": () => {
    const p = estado.resultado.respuesta;
    if (p.alerta) return `
      ${barra("Tu alcancía compartida", "cajita-nueva")}
      <div class="resultado rojo"><span class="semaforo"><i></i>Ojo con esto</span><h3>Así no se puede armar una alcancía</h3><p>${esc(p.alerta)}</p></div>
      <button class="boton" data-ir="cajita-nueva">Cambiar lo que escribí</button>
      ${fuenteHtml()}`;
    const lista = p.meta_monto > 0 && p.participantes.length >= 2;
    const c = lista ? armarCajita(p) : null;
    return `
      ${barra("Tu alcancía compartida", "cajita-nueva")}
      <div class="tarjeta cajita-cabeza"><span class="cajita-icono">${ico("caja", 26)}</span><div><b>${esc(p.nombre)}</b><small>${esc(p.para_que)}</small></div></div>
      ${lista ? `<div class="lista-datos">
        <div><small>Meta</small><b>${plata(p.meta_monto, p.meta_moneda)} ${FRECUENCIA[p.frecuencia]}</b></div>
        <div><small>Cada uno pone</small><b>${plata(c.cuota, p.meta_moneda)}</b></div>
        ${p.destino_persona ? `<div><small>Va para</small><b>${esc(nombreCorto(p.destino_persona))}${p.destino_pais ? ` · ${esc(p.destino_pais)}` : ""}</b></div>` : ""}
      </div>
      <h2>Quiénes aportan</h2>
      ${c.participantes.map((x) => participanteHtml(x, c)).join("")}` : ""}
      ${p.falta_saber.length ? `<div class="aviso ambar-borde"><b>${lista ? "Para afinarla, falta saber" : "Para armarla, falta saber"}</b><ul>${p.falta_saber.map((q) => `<li>${esc(q)}</li>`).join("")}</ul></div>` : ""}
      ${lista ? `<div class="aviso"><b>Esta plata no se va a frenar.</b> Como nos contaste para qué es, reconocemos estos aportes y no los ponemos en espera.</div>
      <button class="boton" data-accion="crear-cajita">Crear alcancía compartida</button>` : ""}
      <button class="enlace" data-ir="cajita-nueva">Cambiar lo que escribí</button>
      ${fuenteHtml()}`;
  },

  "cajita-vista": () => {
    const c = cajitaAbierta();
    const total = juntado(c);
    const completa = c.participantes.every((x) => x.aporto);
    const puedeEnviar = estado.opciones.paises.includes(c.destino_pais) && estado.opciones.monedas.includes(c.meta_moneda);
    return `
      ${barra(esc(c.nombre), "alcancias", esc(c.para_que))}
      <div class="tarjeta">
        <div class="fila-entre"><span class="suave">Juntado en esta ronda</span><span class="moneda">${FRECUENCIA[c.frecuencia]}</span></div>
        <strong class="saldo-n">${plata(total, c.meta_moneda)}</strong>
        <div class="progreso"><i style="width:${Math.min(100, (total / c.meta_monto) * 100)}%"></i></div>
        <small class="suave">Meta: ${plata(c.meta_monto, c.meta_moneda)}${c.destino_persona ? ` · va para ${esc(nombreCorto(c.destino_persona))}${c.destino_pais ? ` en ${esc(c.destino_pais)}` : ""}` : ""}</small>
      </div>
      <button class="boton secundario" data-hoja="invitar">Compartir invitación</button>
      <h2>Aportes de esta ronda</h2>
      ${c.participantes.map((x, i) => participanteHtml(x, c, x.aporto ? `<span class="etiqueta llego">Llegó · sin pausa</span>` : `<button class="chip" data-aporte="${i}">${i === 0 ? "Aportar" : "Simular aporte"}</button>`)).join("")}
      ${completa
        ? puedeEnviar
          ? `<button class="boton" data-accion="enviar-cajita">Enviar a ${esc(nombreCorto(c.destino_persona))} en ${esc(c.destino_pais)}</button>`
          : `<div class="aviso"><b>Meta cumplida.</b> ${c.destino_persona ? `La plata queda lista para ${esc(nombreCorto(c.destino_persona))}.` : "La plata queda guardada hasta que decidan repartirla."}</div>`
        : `<p class="ayuda-txt">Cuando lleguen todos los aportes, puedes enviar la plata desde aquí.</p>`}`;
  },

  pregunta: () => {
    const { envio, texto, pidieron } = estado.mandar;
    return `
    ${barra("Antes de confirmar", "mandar")}
    ${resumenEnvioHtml()}
    <div class="aviso"><h3>¿Alguien te pidió esta plata por mensaje o por llamada?</h3>Es la primera vez que le mandas plata a ${esc(envio.destinatario)}. Por eso te lo preguntamos.</div>
    ${pidieron
      ? `<label class="campo"><span>Pega el chat o cuenta qué te dijeron</span><textarea data-mandar-texto placeholder="Por ejemplo: me llamó alguien que dijo ser…">${esc(texto)}</textarea></label>
         ${estado.ejemplos.some((e) => e.relato) ? `<div class="chips"><button class="chip" data-relato>Usar un ejemplo</button></div>` : ""}
         <button class="boton" data-accion="revisar-relato" ${texto.trim() ? "" : "disabled"}>Revisar con Ojo</button>
         <button class="enlace" data-accion="enviar">Enviar sin revisar</button>`
      : `<button class="boton secundario" data-accion="pidieron">Sí, me la pidieron</button>
         <button class="boton secundario" data-accion="enviar">No, fue idea mía</button>`}`;
  },

  perfil: () => `
    ${barra("Mi perfil")}
    <div class="tarjeta quien-grande"><span class="avatar">A</span><div><b>${esc(estado.perfil.nombre)}</b><small><span class="tag">$ana</span></small></div></div>
    <div class="lista">
      <button data-ir="ayuda">Centro de ayuda${ico("chevron", 16)}</button>
      <button data-hoja="igual">Datos personales${ico("chevron", 16)}</button>
      <button data-ir="seguridad">Seguridad${ico("chevron", 16)}</button>
      <button data-ir="ajustes">Ajustes de la aplicación${ico("chevron", 16)}</button>
    </div>`,

  seguridad: () => `
    ${barra("Seguridad", "perfil")}
    <div class="lista">
      <button data-hoja="igual">Cambiar mi clave<span class="enlace-txt">Editar</span></button>
      <button data-hoja="igual">Datos biométricos<span class="interruptor-ios prendido" aria-hidden="true"></span></button>
    </div>
    <div class="aviso nuevo">
      <span class="insignia">Nuevo</span>
      <div class="fila-entre"><h3>Protección reforzada</h3><button class="interruptor-ios ${refuerzoActivo() ? "prendido" : ""}" data-refuerzo role="switch" aria-checked="${refuerzoActivo()}" aria-label="Protección reforzada"></button></div>
      Antes de confirmar un envío a alguien nuevo, Ojo te pregunta si alguien te pidió esa plata. Así te puede avisar aunque no pegues ningún chat.
      <p class="motivo">${estado.refuerzoElegido === null ? (refuerzoActivo() ? "Viene prendida en tu cuenta. Puedes apagarla cuando quieras." : "Viene apagada. Puedes prenderla cuando quieras.") : motivoRefuerzo()}</p>
    </div>`,

  revisando: () => `
    <div class="cargando"><img src="ojo.svg" alt=""><h3>Ojo está revisando</h3><p>${ESPERA[estado.revisando][0]}</p></div>`,

  "resultado-mandar": () => {
    const { respuesta: r } = estado.resultado;
    const { envio } = estado.mandar;
    return `
    ${barra("Antes de mandar", "mandar")}
    ${resumenEnvioHtml()}
    <div class="resultado ${r.nivel}">
      <span class="semaforo"><i></i>${NIVEL[r.nivel]}</span>
      <h3>${esc(r.titulo)}</h3>
      <p>${esc(r.explicacion)}</p>
    </div>
    ${senalesHtml(r)}
    <h2>Qué puedes hacer</h2>
    <ol class="pasos">${r.que_hacer.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
    ${r.nivel === "verde"
      ? `<button class="boton" data-accion="enviar">Enviar ${plata(Number(envio.monto), envio.moneda)}</button>`
      : `<div class="botones"><button class="boton" data-accion="cancelar">No enviar</button><button class="boton peligro" data-accion="enviar">Enviar igual</button></div>`}
    ${fuenteHtml()}`;
  },

  enviado: () => {
    const { envio } = estado.mandar;
    return `<div class="listo"><div class="icono">${ico("listo", 44)}</div><h3>Enviaste ${plata(Number(envio.monto), envio.moneda)}</h3><p>A ${esc(envio.destinatario)} (${esc(envio.pais)}).${rutaElegida() ? ` Llegan ${plata(rutaElegida().llega, estado.mandar.cotizacion.destino.moneda)}: ${rutaElegida().plazo.toLowerCase()}.` : ""}</p><button class="boton" data-ir="inicio">Volver al inicio</button></div>`;
  },

  cancelado: () => `<div class="listo"><div class="icono">${ico("escudo", 44)}</div><h3>No se envió nada</h3><p>Verifica por otro medio y vuelve cuando quieras. Si ya habías mandado plata, escribe al chat de ayuda de la app.</p><button class="boton" data-ir="inicio">Volver al inicio</button></div>`,

  ayuda: () => `
    ${barra("Centro de ayuda")}
    <div class="aviso">
      <h3>Evita estafas 🥷</h3>
      Nunca te contactamos por redes sociales ni te llamamos para resolver problemas.
      <button class="enlace-fila" data-hoja="canales">Conoce nuestros canales oficiales ${ico("chevron", 16)}</button>
    </div>
    <div class="aviso nuevo">
      <span class="insignia">Nuevo</span>
      <h3>¿Te escribieron en nombre de la billetera?</h3>
      Pega el mensaje y Ojo te dice si es real, con las razones.
      <button class="boton" data-ir="soporte">Revisar un mensaje</button>
    </div>
    <h2>Preguntas frecuentes</h2>
    <div class="lista">
      ${["¿Qué es la billetera?", "¿Qué es USDT?", "Monedas de referencia", "Cómo recibir dinero desde plataformas digitales", "¿Cómo calculamos el rendimiento de tu plata?"].map((p) => `<button data-hoja="articulo">${p}${ico("chevron", 16)}</button>`).join("")}
    </div>
    <h2>Más información</h2>
    <div class="dos">
      <button class="tarjeta-chica" data-ir="ayuda-cuenta"><b>👥 Tu cuenta</b>${ico("chevron", 16)}</button>
      <button class="tarjeta-chica" data-ir="ayuda-dolares"><b>🇺🇸 Recibir dólares</b>${ico("chevron", 16)}</button>
    </div>
    <button class="enlace" data-hoja="igual">Contacta a soporte</button>`,

  soporte: () => `
    ${barra("¿Es real este mensaje?", "ayuda", "Pega lo que te escribieron o dijeron y Ojo lo compara con nuestros canales oficiales.")}
    ${errorHtml()}
    ${chipsDe("soporte", estado.soporte.ejemploId)}
    <label class="campo"><span>Mensaje que recibiste</span><textarea data-soporte-texto placeholder="Pega el mensaje, el correo o lo que te dijeron por teléfono">${esc(estado.soporte.texto)}</textarea></label>
    <button class="boton" data-accion="soporte" ${estado.soporte.texto.trim() ? "" : "disabled"}>Revisar con Ojo</button>`,

  "resultado-soporte": () => {
    const { respuesta: r } = estado.resultado;
    return `
    ${barra("¿Es real este mensaje?", "soporte")}
    <div class="resultado ${r.nivel}">
      <span class="semaforo"><i></i>${NIVEL_SOPORTE[r.nivel]}</span>
      <h3>${esc(r.titulo)}</h3>
      <p>${esc(r.explicacion)}</p>
    </div>
    ${senalesHtml(r)}
    <h2>Qué hacer</h2>
    <ol class="pasos">${r.que_hacer.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
    <button class="boton" data-ir="inicio">Entendido</button>
    ${fuenteHtml()}`;
  },

  "pausa-aviso": () => `
    ${barra("Te preguntamos algo", "inicio", "Un movimiento salió de lo habitual. En vez de pausar tu cuenta, te hacemos 3 preguntas. Tardas 2 minutos.")}
    <div class="aviso"><b>Solo este movimiento queda en espera.</b> El resto de tu plata y tu tarjeta siguen funcionando.</div>
    <p class="rotulo-seccion">¿Qué movimiento?</p>
    ${chipsDe("pausa", estado.pausa.ejemploId)}
    ${estado.pausa.movimiento ? `<div class="aviso">${esc(estado.pausa.movimiento)}</div>` : `<p class="ayuda-txt">Elige un caso de ejemplo.</p>`}
    <button class="boton" data-ir="pausa-preguntas" ${estado.pausa.movimiento ? "" : "disabled"}>Responder 3 preguntas</button>`,

  "pausa-preguntas": () => {
    const r = estado.pausa.respuestas;
    const opciones = (clave) => PREGUNTAS[clave].opciones.map((o) => `<button class="chip ${r[clave] === o ? "activo" : ""}" data-respuesta="${clave}" data-valor="${o}">${o}</button>`).join("");
    const completo = r.deQuien && r.paraQue.trim() && r.aCambio;
    return `
    ${barra("3 preguntas", "pausa-aviso")}
    ${errorHtml()}
    <div class="campo"><b>1. ${PREGUNTAS.deQuien.texto}</b></div><div class="chips">${opciones("deQuien")}</div>
    <label class="campo"><span>2. ${PREGUNTAS.paraQue.texto}</span><textarea data-para-que placeholder="Por ejemplo: es plata de mis hermanos para mi mamá">${esc(r.paraQue)}</textarea></label>
    <div class="campo"><b>3. ${PREGUNTAS.aCambio.texto}</b></div><div class="chips">${opciones("aCambio")}</div>
    <button class="boton" data-accion="pausa" ${completo ? "" : "disabled"}>Enviar respuestas</button>`;
  },

  "resultado-pausa": () => {
    const { respuesta: r } = estado.resultado;
    const d = estado.decision;
    if (d === "liberar") return `<div class="listo"><div class="icono">${ico("listo", 44)}</div><h3>Tu plata está liberada</h3><p>Una persona del equipo revisó tus respuestas. Ya puedes usarla. Gracias por contarnos.</p><button class="boton" data-ir="inicio">Volver al inicio</button><button class="enlace" data-ir="cajita-nueva">¿Juntan plata seguido? Crea una alcancía compartida y no te volvemos a preguntar</button></div>`;
    const titulo = { liberar: "Gracias, ya casi está", pedir_documento: "Falta una sola cosa", revisar_persona: "Lo revisa una persona" }[r.decision_sugerida];
    const color = r.riesgo === "alto" ? "rojo" : r.decision_sugerida === "liberar" ? "verde" : "amarillo";
    return `
    ${barra("Tu movimiento", "inicio")}
    <div class="resultado ${color}">
      <span class="semaforo"><i></i>${esc(r.plazo)}</span>
      <h3>${titulo}</h3>
      <p>${esc(r.mensaje_para_persona)}</p>
    </div>
    ${d === "pedir_documento" || (!d && r.documento_pedido) ? `<div class="aviso"><b>Lo que necesitamos</b><br>${esc(r.documento_pedido || "Un comprobante simple del origen de la plata.")}</div><button class="boton secundario" data-hoja="igual">Subir captura o foto</button>` : ""}
    ${d === "revisar_persona" ? `<div class="aviso">Una persona del equipo te va a escribir por el chat de ayuda de la app. Nadie te va a contactar por WhatsApp ni por redes.</div>` : ""}
    <p class="fuente">La decisión final la toma una persona del equipo, no la IA.</p>
    ${fuenteHtml()}`;
  },
};

function senalesHtml(r) {
  if (!r.senales.length) return "";
  return `<h2>Lo que notó Ojo</h2><div class="${r.nivel}-borde">${r.senales.map((s) => `<div class="senal"><q>${esc(s.cita)}</q>${esc(s.por_que)}</div>`).join("")}</div>`;
}

function fuenteHtml() {
  const { fuente, ms } = estado.resultado;
  return `<p class="fuente">${fuente === "ia" ? `Respuesta de la IA en ${(ms / 1000).toFixed(1)} s` : "Respuesta guardada (modo sin internet)"}</p>`;
}

const destino = (x) => (x.ir ? `data-ir="${x.ir}"` : `data-hoja="${x.hoja || "igual"}"`);
const itemMasHtml = (i) => `<button class="mas-item" ${destino(i)}>${i.insignia ? `<span class="mas-insignia">${i.insignia}</span>` : ""}<span class="mas-icono">${i.emoji}</span>${i.nombre}</button>`;
const masHtml = () => MAS.map((s) => `<p class="mas-rotulo">${s.rotulo}</p><div class="mas-grilla">${s.items.map(itemMasHtml).join("")}</div>`).join("");

// Dibuja una pantalla de billetera.js: grupos de filas, métodos con comisión y plazo, un botón y un enlace al pie.
function listaHtml(d) {
  const fila = (f) => `
    <button ${destino(f)}>
      <span class="fila-izq">${f.bandera ? `<span class="bandera">${f.bandera}</span>` : ""}<span><b>${f.titulo}</b>${f.detalle ? `<small>${f.detalle}</small>` : ""}</span></span>
      <span class="fila-der">${f.pastilla ? `<span class="pastilla-chica">↗ ${f.pastilla}</span>` : ""}${f.valor ? `<span class="suave">${f.valor}</span>` : ""}${f.sinFlecha ? "" : ico("chevron", 16)}</span>
    </button>`;
  const grupo = (g) => `
    ${g.rotulo ? `<p class="rotulo-seccion">${g.rotulo}</p>` : ""}
    ${g.filas ? `<div class="lista">${g.filas.map(fila).join("")}</div>` : ""}
    ${g.tarjetas ? `<div class="dos">${g.tarjetas.map((t) => `<button class="tarjeta-chica" ${destino(t)}><b>${t.titulo}</b>${ico("chevron", 16)}</button>`).join("")}</div>` : ""}`;
  const metodo = (m) => `
    <button class="metodo ${m.destacado ? "destacado" : ""}" ${destino(m)}>
      ${m.destacado ? `<span class="insignia">${m.destacado}</span>` : ""}
      <span class="metodo-fila"><span class="metodo-icono">${ico(m.icono, 18)}</span><span class="metodo-texto"><b>${m.titulo}</b><small>${m.detalle}</small></span>${ico("chevron", 16)}</span>
      ${m.chips ? `<span class="metodo-chips">${m.chips.map((c) => `<i>${c}</i>`).join("")}</span>` : ""}
    </button>`;
  return `
    ${barra(d.titulo, d.atras || "inicio", d.sub || "")}
    ${(d.grupos || []).map(grupo).join("")}
    ${(d.metodos || []).map(metodo).join("")}
    ${d.boton ? `<button class="boton" data-hoja="igual">${d.boton.texto}</button>` : ""}
    ${d.pie ? `<button class="enlace" data-hoja="igual">${d.pie}</button>` : ""}`;
}

function tabsHtml() {
  const tab = (icono, texto, accion) => `<button class="tab ${accion ? "" : "activa"}" ${accion || ""}>${ico(icono, 22)}${texto}</button>`;
  return `${tab("inicio", "Inicio")}${tab("fondos", "Fondos", 'data-ir="fondos"')}<button class="tab-qr" data-hoja="qr" aria-label="Pagar con QR">${ico("qr", 24)}</button>${tab("tarjeta", "Tarjetas", 'data-ir="tarjetas"')}${tab("mas", "Más", 'data-hoja="mas"')}`;
}

function hojaHtml() {
  const h = typeof HOJAS[estado.hoja] === "function" ? HOJAS[estado.hoja]() : HOJAS[estado.hoja];
  if (!h) return "";
  return `
    <div class="hoja-fondo" data-cerrar-hoja>
      <div class="hoja ${h.alta ? "alta" : ""}" role="dialog" aria-label="${h.titulo || "Más opciones"}">
        <div class="asa"></div>
        ${h.titulo ? `<h3>${h.titulo}</h3>` : ""}
        ${h.html || ""}
        ${h.ambar ? `<div class="ambar"><span>!</span>${h.ambar}</div>` : ""}
        ${h.canal ? `<div class="canal"><span>${ico("sobre", 18)}</span>${h.canal}</div>` : ""}
        ${h.texto ? `<p>${h.texto}</p>` : ""}
        ${h.html ? "" : `<button class="boton" data-cerrar-hoja>Entendido</button>`}
      </div>
    </div>`;
}

// ---------- Panel derecho ----------

function panelHtml() {
  if (estado.pantalla === "resultado-pausa") return analistaHtml();
  if (estado.pantalla === "cajita-vista") return cumplimientoHtml(cajitaAbierta());
  if (estado.pantalla === "resultado-cajita" && !estado.resultado.respuesta.alerta) return cumplimientoHtml(estado.resultado.respuesta);
  return `
    <div class="marca"><img src="ojo.svg" alt=""><h1>Ojo</h1></div>
    <p class="lema">Juntar y mandar plata entre países <b>sin sorpresas</b>: sin cuentas congeladas, sin costos escondidos y sin estafas.</p>
    <span class="rotulo">Prototipo para el reto «Plata sin fronteras» de Belo. No es la app oficial. Datos simulados.</span>
    <button class="momento" data-ir="alcancia-tipo"><span class="n">1</span><span><b>Alcancía compartida</b><em>Vive en Alcancías, que hoy son individuales</em><small>La familia junta plata desde varios países, cada uno en su moneda. Lo cuentas en una frase, la IA la arma y, como la billetera ya sabe para qué es, no la frena.</small></span></button>
    <button class="momento" data-ir="mandar"><span class="n">2</span><span><b>Antes de mandar</b><em>Vive en Transferir</em><small>Ves cuánto llega con el costo total a la vista, cuándo llega por cada ruta y, si pegas el chat de quien te pidió la plata, si huele a estafa.</small></span></button>
    <button class="momento" data-ir="pausa-aviso"><span class="n">3</span><span><b>Antes de pausar</b><em>Vive en el movimiento en espera</em><small>Si algo se frena, Ojo hace 3 preguntas en vez de congelar la cuenta y le arma al analista un resumen para decidir. La plata no se queda días sin explicación.</small></span></button>
    <button class="momento" data-ir="soporte"><span class="n">4</span><span><b>¿Es real este mensaje?</b><em>Vive en el Centro de ayuda</em><small>Pegas el mensaje del supuesto soporte y Ojo te dice si es falso. Los estafadores aparecen justo cuando una cuenta está pausada.</small></span></button>
    <p class="rotulo-seccion">Persona de la demo</p>
    <div class="chips">${[67, 30].map((edad) => `<button class="chip ${estado.perfil.edad === edad ? "activo" : ""}" data-edad="${edad}">Ana, ${edad} años</button>`).join("")}</div>
    <p class="nota sin-margen">Protección reforzada <b>${refuerzoActivo() ? "prendida" : "apagada"}</b>: con ella, Ojo pregunta antes de confirmar un envío a alguien nuevo. ${motivoRefuerzo()} Se cambia en Perfil → Seguridad.</p>
    <div class="prueba">
      <div><b>10 de 10</b><small>estafas con alerta</small></div>
      <div><b>8 de 8</b><small>envíos normales sin alarma</small></div>
      <div><b>3 de 3</b><small>cuentas mula a revisión</small></div>
    </div>
    <p class="nota">Prueba con 40 casos simulados, escritos por un agente que no vio el detector. Dos corridas, 39 de 40 en ambas.</p>
    <label class="interruptor"><input type="checkbox" data-sin-internet ${estado.sinInternet ? "checked" : ""}> Modo sin internet (usa respuestas guardadas de los ejemplos)</label>
    <p class="nota">La IA nunca mueve plata: informa, y decide una persona. <a href="/v1/">Ver la versión anterior</a></p>`;
}

function cumplimientoHtml(c) {
  const llegados = (c.participantes || []).filter((x) => x.aporto);
  return `
    <div class="analista">
      <p class="rotulo-seccion">Vista interna · equipo de cumplimiento</p>
      <div class="titulo-a"><h3>Actividad esperada</h3><span class="riesgo bajo">Declarada</span></div>
      <div class="dato"><small>Lo que declaró la persona</small>${esc(c.actividad_esperada)}</div>
      <div class="dato"><small>Qué hace la billetera</small>Los aportes que coinciden con la alcancía (quién, cuánto y cada cuánto) pasan sin pausa. Si llega algo distinto, Ojo hace las 3 preguntas antes de frenar nada.</div>
      ${llegados.length ? `<div class="dato"><small>Movimientos de esta ronda</small>${llegados.map((x) => `${esc(x.nombre)}${x.pais ? ` · ${esc(x.pais)}` : ""} · ${cuotaDe(x, c)} · <span class="sugerencia">coincide</span>`).join("<br>")}</div>` : ""}
      <p class="nota">Hoy, recibir plata de varios familiares puede terminar en una cuenta pausada. Aquí la persona lo explica una vez, antes, y con sus palabras.</p>
      <button class="boton secundario" data-ir="inicio">Volver al inicio</button>
    </div>`;
}

function analistaHtml() {
  const { respuesta: r } = estado.resultado;
  const texto = { liberar: "Liberar", pedir_documento: "Pedir un documento", revisar_persona: "Revisión humana" };
  const d = estado.decision;
  return `
    <div class="analista">
      <p class="rotulo-seccion">Vista interna · analista de cumplimiento</p>
      <div class="titulo-a"><h3>Movimiento en revisión</h3><span class="riesgo ${r.riesgo}">Riesgo ${r.riesgo}</span></div>
      <div class="dato"><small>Qué pasó</small>${esc(estado.pausa.movimiento)}</div>
      <div class="dato"><small>Resumen de Ojo</small>${esc(r.resumen_para_analista)}</div>
      <div class="dato"><small>Sugerencia</small><span class="sugerencia">${texto[r.decision_sugerida]}</span>${r.posible_estafa_o_mula ? " · posible estafa o cuenta mula" : ""}${r.documento_pedido ? `<br>Documento: ${esc(r.documento_pedido)}` : ""}</div>
      ${r.senales.length ? `<div class="dato"><small>Señales en las respuestas</small>${r.senales.map((s) => `«${esc(s.cita)}»: ${esc(s.por_que)}`).join("<br>")}</div>` : ""}
      ${d ? `<div class="decidido">Decidiste: ${texto[d]}. Queda registrado con el resumen de Ojo.</div>`
        : `<div class="botones"><button class="boton" data-decidir="liberar">Liberar</button><button class="boton secundario" data-decidir="pedir_documento">Pedir documento</button></div><button class="boton secundario" data-decidir="revisar_persona">Escalar a revisión</button>`}
      <p class="nota">La IA sugiere y explica; la decisión es de una persona. Cada caso queda con su resumen para auditoría.</p>
      <button class="boton secundario" data-ir="inicio">Volver al inicio</button>
    </div>`;
}

function dibujar() {
  const enInicio = estado.pantalla === "inicio";
  pantalla.innerHTML = vistas[estado.pantalla] ? vistas[estado.pantalla]() : listaHtml(PANTALLAS[estado.pantalla]);
  pantalla.classList.toggle("con-tabs", enInicio);
  tabs.innerHTML = enInicio ? tabsHtml() : "";
  tabs.classList.toggle("visible", enInicio);
  hoja.innerHTML = hojaHtml();
  panel.innerHTML = panelHtml();
}

// ---------- Eventos ----------

const CARGAR_EJEMPLO = {
  mandar: (e) => {
    estado.mandar = { envio: { ...e.envio, monto: String(e.envio.monto) }, texto: e.texto, ejemploId: e.id, cotizacion: null, ruta: "tag", pidieron: false };
    pedirCotizacion(0);
  },
  soporte: (e) => (estado.soporte = { texto: e.texto, ejemploId: e.id }),
  pausa: (e) => (estado.pausa = { ejemploId: e.id, movimiento: e.movimiento, respuestas: { ...e.respuestas } }),
  cajita: (e) => (estado.cajita = { texto: e.texto, ejemploId: e.id }),
};

document.addEventListener("click", (ev) => {
  if (ev.target.matches(".hoja-fondo")) {
    estado.hoja = null;
    return dibujar();
  }
  const el = ev.target.closest("button");
  if (!el) return;
  const d = el.dataset;
  if ("cerrarHoja" in d) {
    estado.hoja = null;
    return dibujar();
  }
  if (d.hoja) {
    estado.hoja = d.hoja;
    return dibujar();
  }
  if (d.ir) return ir(d.ir);

  if (d.ejemplo) {
    const e = estado.ejemplos.find((x) => x.id === d.ejemplo);
    CARGAR_EJEMPLO[e.momento](e);
    return dibujar();
  }
  if ("pasos" in d) {
    estado.pasosAbiertos = !estado.pasosAbiertos;
    return dibujar();
  }
  if (d.cajita) {
    estado.cajitaAbierta = d.cajita;
    return ir("cajita-vista");
  }
  if (d.aporte) {
    cajitaAbierta().participantes[Number(d.aporte)].aporto = true;
    return dibujar();
  }
  if (d.accion === "cajita") return revisar("cajita", { texto: estado.cajita.texto }, estado.cajita.ejemploId);
  if (d.accion === "crear-cajita") {
    const nueva = armarCajita(estado.resultado.respuesta);
    estado.cajitas.push(nueva);
    estado.cajitaAbierta = nueva.id;
    estado.cajita = { texto: "", ejemploId: null };
    return ir("cajita-vista");
  }
  if (d.accion === "enviar-cajita") {
    const c = cajitaAbierta();
    estado.mandar = { envio: { monto: String(c.meta_monto), moneda: c.meta_moneda, destinatario: nombreCorto(c.destino_persona), pais: c.destino_pais, destinatarioNuevo: false }, texto: "", ejemploId: null, cotizacion: null, ruta: "tag", pidieron: false };
    pedirCotizacion(0);
    return ir("mandar");
  }
  if ("refuerzo" in d) {
    estado.refuerzoElegido = !refuerzoActivo();
    return dibujar();
  }
  if (d.edad) {
    estado.perfil.edad = Number(d.edad);
    estado.refuerzoElegido = null;
    return dibujar();
  }
  if ("relato" in d) {
    const e = estado.ejemplos.find((x) => x.relato);
    estado.mandar.texto = e.relato;
    estado.mandar.ejemploId = e.id;
    return dibujar();
  }
  if (d.accion === "pidieron") {
    estado.mandar.pidieron = true;
    return dibujar();
  }
  if (d.ruta) {
    estado.mandar.ruta = d.ruta;
    return dibujarCotizacion();
  }
  if (d.respuesta) {
    estado.pausa.respuestas[d.respuesta] = d.valor;
    estado.pausa.ejemploId = null;
    return dibujar();
  }
  if (d.decidir) {
    estado.decision = d.decidir;
    return dibujar();
  }

  if (d.accion === "mandar") {
    const { envio, texto, ejemploId } = estado.mandar;
    if (!(Number(envio.monto) > 0) || !envio.destinatario.trim() || !envio.pais) {
      estado.error = "Completa el monto, a quién y el país.";
      return dibujar();
    }
    if (texto.trim()) return revisar("mandar", { envio: { ...envio, monto: Number(envio.monto) }, texto }, ejemploId);
    estado.mandar.pidieron = false;
    return ir(refuerzoActivo() && envio.destinatarioNuevo ? "pregunta" : "enviado");
  }
  if (d.accion === "revisar-relato") {
    const { envio, texto, ejemploId } = estado.mandar;
    return revisar("mandar", { envio: { ...envio, monto: Number(envio.monto) }, texto }, ejemploId);
  }
  if (d.accion === "soporte") return revisar("soporte", { texto: estado.soporte.texto }, estado.soporte.ejemploId);
  if (d.accion === "pausa") return revisar("pausa", { movimiento: estado.pausa.movimiento, respuestas: estado.pausa.respuestas }, estado.pausa.ejemploId);
  if (d.accion === "enviar") return ir("enviado");
  if (d.accion === "cancelar") return ir("cancelado");
});

document.addEventListener("input", (ev) => {
  const el = ev.target;
  const d = el.dataset;
  if (d.envio) {
    estado.mandar.envio[d.envio] = el.type === "checkbox" ? el.checked : el.value;
    estado.mandar.ejemploId = null;
    pedirCotizacion();
  } else if ("mandarTexto" in d) {
    estado.mandar.texto = el.value;
    estado.mandar.ejemploId = null;
    const continuar = pantalla.querySelector('[data-accion="mandar"]');
    if (continuar) continuar.textContent = el.value.trim() ? "Revisar con Ojo y continuar" : "Continuar";
    const revisarRelato = pantalla.querySelector('[data-accion="revisar-relato"]');
    if (revisarRelato) revisarRelato.disabled = !el.value.trim();
  } else if ("cajitaTexto" in d) {
    estado.cajita = { texto: el.value, ejemploId: null };
    pantalla.querySelector('[data-accion="cajita"]').disabled = !el.value.trim();
  } else if ("soporteTexto" in d) {
    estado.soporte.texto = el.value;
    estado.soporte.ejemploId = null;
    pantalla.querySelector('[data-accion="soporte"]').disabled = !el.value.trim();
  } else if ("paraQue" in d) {
    estado.pausa.respuestas.paraQue = el.value;
    estado.pausa.ejemploId = null;
    const r = estado.pausa.respuestas;
    pantalla.querySelector('[data-accion="pausa"]').disabled = !(r.deQuien && r.paraQue.trim() && r.aCambio);
  } else if ("sinInternet" in d) {
    estado.sinInternet = el.checked;
  }
});

[estado.ejemplos, estado.opciones, estado.tasas] = await Promise.all(["/api/ejemplos", "/api/opciones", "/api/tasas"].map(async (ruta) => (await fetch(ruta)).json()));
dibujar();
