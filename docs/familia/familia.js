// Alcancía de la familia. Dos teléfonos pintan el mismo estado: quien aporta (izquierda) y quien compra y paga (derecha).
// La IA arma la alcancía y lee la factura. Las reglas salen de reglas.js (es motor/familia.mjs) y quien aprueba es una persona.
// Los datos llegan por datos.js: del servidor o, en el sitio en línea, de respuestas guardadas.

import { proponerAportes, revisarGasto, aprobadoresNecesarios, faltanPorAprobar, resumen, categoriaPermitida, MONEDA_DE_PAIS, MONEDA_DE_FACTURA } from "./reglas.js";
import { datos, SIN_SERVIDOR, REPOSITORIO, RUTA_BELO, RUTA_ICONO, RUTA_VIDEO, rutaFoto, rutaBandera } from "./datos.js";

const BASE = "USDT";
const ETIQUETA = { USDT: "USDT", USD: "USD", COLt: "COP", CHLt: "CLP", ARGt: "ARS", BRAt: "BRL", MEXt: "MXN", PERt: "PEN", BOLt: "BOB" };
const SIN_CENTAVOS = new Set(["COLt", "CHLt", "ARGt"]);
// Banderas redondas de flag-icons (MIT, licencia en banderas/LICENSE.txt). Un país sin archivo se muestra con sus dos primeras letras.
const BANDERA = { Chile: "cl", Colombia: "co", "Estados Unidos": "us" };
const ROL = { aporta: "Aporta", gasta: "Compra y paga", aporta_y_gasta: "Aporta y compra" };
const PASOS = ["Crear", "Aportar", "Pedir", "Aprobar", "Registro"];
const MESES = [1, 2, 3];
const LADO_MAXIMO_FOTO = 1500;
const VEREDICTO = {
  cumple: ["verde", "Cabe en lo acordado"],
  revisar: ["amarillo", "Mira esto antes de decidir"],
  sin_saldo: ["rojo", "No alcanza el saldo"],
  ilegible: ["rojo", "No se pudo leer"],
};
const COLORES_CATEGORIA = ["#590DE5", "#00D69A", "#F2A33A", "#3B82F6"];
const ALTO_MESA = 784;
const ANCHO_MESA = 1252;

const TRAZOS = {
  atras: '<path d="M15 5l-7 7 7 7"/>',
  camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  listo: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
};
const ico = (nombre, tam = 22) =>
  `<svg width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;

const el = (id) => document.getElementById(id);

function nuevoEstado(previo) {
  return {
    sinInternet: SIN_SERVIDOR || (previo?.sinInternet ?? false),
    ejemplos: previo?.ejemplos ?? null,
    texto: "",
    ejemploCrear: null,
    propuesta: null,
    alcancia: null,
    meses: 2,
    verComo: null,
    izq: "crear",
    der: "vacio",
    abierta: { izq: null, der: null },
    salida: "comercio",
    lectura: null,
    tasaCompra: null,
    movimientos: [],
    ocupado: { izq: null, der: null },
    error: { izq: null, der: null },
    aviso: { izq: null, der: null },
  };
}
let estado = nuevoEstado();
let consecutivo = 0;

// ---------- Ayudas ----------

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const numero = (n, decimales) => n.toLocaleString("es-CO", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
const plata = (n, moneda) => `${ETIQUETA[moneda] || moneda}\u00a0${numero(n, SIN_CENTAVOS.has(moneda) ? 0 : 2)}`;
const pct = (proporcion) => `${numero(proporcion * 100, 1)} %`;
const redondear = (n, moneda) => (SIN_CENTAVOS.has(moneda) ? Math.round(n) : Math.round(n * 100) / 100);
const fechaHora = (iso) => new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const fechaDia = (dia) => dia.split("-").reverse().slice(0, 2).join("/");
const conPunto = (frase) => (/[.!?]$/.test(frase) ? frase : `${frase}.`);
const sinCortes = (s) => String(s ?? "").replace(/(N\.º|No\.|#)\s+/g, "$1\u00a0");
const banderaHtml = (pais, clase = "") =>
  BANDERA[pais] ? `<img class="bandera ${clase}" src="${rutaBandera(BANDERA[pais])}" alt="">` : `<span class="bandera sin-archivo ${clase}" aria-hidden="true">${esc(String(pais || "?").slice(0, 2).toUpperCase())}</span>`;

const aporta = (m) => m.rol !== "gasta";
const aportesDe = (id) => estado.movimientos.filter((x) => x.tipo === "aporte" && x.quien === id);
const todosAportaron = () => estado.alcancia.miembros.filter(aporta).every((m) => aportesDe(m.id).length > 0);
const miembro = (id) => estado.alcancia.miembros.find((m) => m.id === id);
const nombres = (ids) => ids.map((id) => esc(miembro(id).nombre)).join(" y ");
const gastos = () => estado.movimientos.filter((m) => m.tipo === "gasto");
const gasto = (id) => gastos().find((g) => g.id === id);
const cuentas = () => resumen({ meta: estado.alcancia.meta, movimientos: estado.movimientos });
const compradora = () => {
  const a = estado.alcancia;
  return a.miembros.find((m) => m.rol !== "aporta" && m.id !== a.duenia) ?? a.miembros.find((m) => m.rol !== "aporta");
};
const quienMira = (lado) => (lado === "izq" ? miembro(estado.verComo) : compradora());
const revisar = (x, otros) => revisarGasto({ lectura: x.lectura, alcancia: estado.alcancia, costo: x.costo, saldo: cuentas().saldo, gastosPrevios: otros });
const revisionDe = (g) => (g.estado === "espera" ? revisar(g, gastos().filter((x) => x.id !== g.id)) : g.revision);
const eligeSalida = (g, yo) => yo.id === estado.alcancia.duenia || !g.aprobadores.includes(estado.alcancia.duenia);

const cambiar = (de, a, monto) => datos.convertir(de, a, monto);

function pasoActual() {
  if (!estado.alcancia) return 1;
  if (estado.ocupado.der?.[2] || estado.der === "pedir" || estado.der === "lectura") return 3;
  if (gastos().some((g) => g.estado === "espera")) return 4;
  if (gastos().length) return 5;
  return todosAportaron() ? 3 : 2;
}

function propuestaDeAportes() {
  const a = estado.alcancia;
  try {
    return proponerAportes({
      meta: a.meta / estado.meses,
      miembros: a.miembros.filter(aporta).map((m) => ({ id: m.id, nombre: m.nombre, ingreso: m.ingreso, ingresoEnBase: m.ingreso * m.aBase })),
    });
  } catch (e) {
    return { error: e.message };
  }
}

function faltantes(p) {
  const preguntas = [];
  if (!(p.meta_monto > 0)) preguntas.push("¿Cuánto quieren juntar en total?");
  if (!p.miembros.some((m) => m.rol !== "gasta")) preguntas.push("¿Quiénes aportan?");
  if (!p.miembros.some((m) => m.rol !== "aporta")) preguntas.push("¿Quién compra o paga con la plata de la alcancía?");
  return preguntas;
}

// ---------- Piezas ----------

const barra = (titulo, sub = "", atras = null) => `
  ${atras ? `<button class="volver" data-a="ir" data-lado="${atras.lado}" data-vista="${atras.vista}" aria-label="Volver">${ico("atras", 26)}</button>` : ""}
  <h1 class="titulo ${atras ? "" : "sin-volver"}">${titulo}</h1>
  ${sub ? `<p class="subtitulo">${sub}</p>` : ""}`;
const mensajesHtml = (lado) =>
  (estado.error[lado] ? `<div class="error" role="alert">${esc(estado.error[lado])}</div>` : "") + (estado.aviso[lado] ? `<div class="aviso" role="status">${esc(estado.aviso[lado])}</div>` : "");
const cargandoHtml = (titulo, texto) => `<div class="cargando"><img class="icono-belo late" src="${RUTA_ICONO}" alt=""><h3>${titulo}</h3><p>${texto}</p></div>`;
const fotoHtml = (src, clase = "") => `<div class="foto-marco ${clase}"><img class="foto" src="${src}" alt="Foto de la factura"></div>`;
const leyendoHtml = (titulo, texto, imagen) => `
  ${barra(titulo)}
  ${fotoHtml(imagen, "escaner")}
  <p class="leyendo-txt"><img class="icono-belo late" src="${RUTA_ICONO}" alt="">${texto}</p>`;
const aparece = (i) => `aparece" style="--i:${i}`;
const fuenteHtml = (x) => `<p class="fuente">${x.fuente === "ia" ? `Respuesta de la IA en ${numero(x.ms / 1000, 1)} s` : `Respuesta guardada (${SIN_SERVIDOR ? "versión en línea" : "modo sin internet"})`}</p>`;
const fuentePrecio = (precio) => `Precio público de Belo, ${precio.fuente === "guardado" ? `copia guardada del ${fechaDia(precio.fecha)}` : `${precio.fuente}, ${fechaDia(precio.fecha)}`}`;

const veredictoDe = (lectura, r) => (r.veredicto !== "ilegible" && lectura.coincide === "no" ? ["rojo", "No cabe en lo acordado"] : VEREDICTO[r.veredicto]);

function veredictoHtml(lectura, r, animar = false) {
  const [color, titulo] = veredictoDe(lectura, r);
  return `<div class="resultado ${color} ${animar ? aparece(0) : ""}"><span class="semaforo"><i></i>Leímos la factura</span><h3>${titulo}</h3><p>${esc(lectura.motivo)}${r.falta ? ` Faltan ${plata(r.falta, BASE)}.` : ""}</p></div>`;
}

const renglonesHtml = (l, animar = false) =>
  l.items.length ? `<div class="renglones">${l.items.map((i, n) => `<div class="${animar ? aparece(n + 2) : ""}"><span>${i.cantidad !== 1 ? `${numero(i.cantidad, 0)}\u00a0×\u00a0` : ""}${esc(sinCortes(i.descripcion))}</span><b>${numero(i.valor, 0)}</b></div>`).join("")}</div>` : "";

const chequeosHtml = (r, desde = null) =>
  `<div class="chequeos">${r.chequeos.map((c, n) => `<div class="chequeo ch-${c.estado} ${desde === null ? "" : aparece(desde + n)}"><i>${{ ok: "✓", aviso: "!", falla: "✕" }[c.estado]}</i><span>${esc(c.texto)}</span></div>`).join("")}</div>`;

// Quien compra piensa en la plata de su país; quien aprueba, en lo que sale de la alcancía.
const montoGrandeHtml = (costo, total, moneda, lado, clase = "") =>
  lado === "der"
    ? `<div class="monto-grande ${clase}"><strong>${plata(total, moneda)}</strong><span>${costo ? `salen ${plata(costo, BASE)} de la alcancía` : "sin precio de cambio hoy"}</span></div>`
    : `<div class="monto-grande ${clase}"><strong>${costo ? plata(costo, BASE) : "Sin calcular"}</strong><span>sale de la alcancía · factura por ${plata(total, moneda)}</span></div>`;

function saldoHtml(a, c) {
  const destino = compradora();
  return `
  <section class="saldo">
    <span class="saldo-rotulo">En la alcancía</span>
    <strong class="saldo-n">${numero(c.saldo, 2)} <small>USDT</small></strong>
    <div class="progreso"><i style="width:${Math.min(c.avance, 1) * 100}%"></i></div>
    <p class="saldo-pie">Meta: <b>${plata(a.meta, BASE)}</b>${a.plazo ? `, ${esc(a.plazo)}` : ""}.${c.gastado ? ` Ya pagaron ${plata(c.gastado, BASE)}.` : ""}</p>
    ${estado.tasaCompra && c.saldo > 0 ? `<p class="saldo-pie">En ${esc(destino.pais)} son cerca de <b>${plata(c.saldo * estado.tasaCompra.tasa, destino.moneda)}</b>.</p>` : ""}
    <p class="rinde">Rinde mientras espera: variable, no garantizado.</p>
  </section>`;
}

// El camino de un aporte: lo que pone en su moneda, lo que llega a la alcancía y lo que vale en el país de quien compra.
function caminoHtml(m, monto, llega) {
  const destino = compradora();
  const tasa = estado.tasaCompra;
  const paradas = [
    [banderaHtml(m.pais), `${esc(m.nombre)} pone`, plata(monto, m.moneda)],
    [`<img class="bandera alcancia-ico" src="${RUTA_ICONO}" alt="">`, "A la alcancía", plata(llega, BASE)],
  ];
  if (destino.moneda !== "USD") paradas.push([banderaHtml(destino.pais), `En ${esc(destino.pais)}`, tasa ? `≈ ${plata(llega * tasa.tasa, destino.moneda)}` : `sin precio de ${ETIQUETA[destino.moneda] || destino.moneda} hoy`]);
  return `<ol class="camino">${paradas.map(([icono, que, cuanto]) => `<li>${icono}<span>${que}</span><b>${cuanto}</b></li>`).join("")}</ol>`;
}

function tasaHtml(m, monto) {
  if (m.moneda === "USD" || !(m.costoPct > 0)) {
    return `<p class="tasa">1 ${ETIQUETA[m.moneda]} = 1 USDT. <b>Sin diferencia de cambio.</b></p><p class="tasa-fuente">${fuentePrecio(m.precio)}.</p>`;
  }
  return `<p class="tasa">Tasa de hoy: <b>1 USDT = ${plata(1 / m.aBase, m.moneda)}</b>. El cambio cuesta <b>${plata((monto * m.costoPct) / 100, m.moneda)}</b> (${numero(m.costoPct, 1)} %).</p>
    <p class="tasa-fuente">${fuentePrecio(m.precio)}. Costo frente al punto medio entre compra y venta.</p>`;
}

function miAporteHtml(m, p) {
  const monto = redondear(p.aportes.find((x) => x.id === m.id).aporte, m.moneda);
  const hechos = aportesDe(m.id);
  return `
    <section class="mi-aporte">
      ${hechos.length ? `<div class="mi-aporte-cabeza"><span>Tu parte</span><span class="hecho">Aportaste ${plata(hechos.reduce((s, x) => s + x.llega, 0), BASE)}</span></div>` : ""}
      <strong class="mi-aporte-n">${plata(monto, m.moneda)}</strong>
      <label class="mi-aporte-pie ingreso">${pct(p.proporcion)} de lo que ganas: <input inputmode="decimal" data-ingreso="${m.id}" value="${numero(m.ingreso, 0)}" aria-label="Lo que ganas al mes"> ${ETIQUETA[m.moneda]}</label>
      ${caminoHtml(m, monto, monto * m.aBase)}
      ${tasaHtml(m, monto)}
      <button class="boton" data-a="aportar" data-id="${m.id}">${hechos.length ? "Aportar otra vez" : "Aportar"} ${plata(monto, m.moneda)}</button>
    </section>`;
}

function otroAporteHtml(m, p) {
  const monto = redondear(p.aportes.find((x) => x.id === m.id).aporte, m.moneda);
  const hechos = aportesDe(m.id);
  return `
    <div class="otro">${banderaHtml(m.pais)}<div><b>${esc(m.nombre)}</b><small>${plata(monto, m.moneda)} · el ${pct(p.proporcion)} de lo que gana</small></div>${hechos.length ? `<span class="hecho">Aportó ${plata(hechos.reduce((s, x) => s + x.llega, 0), BASE)}</span>` : `<span class="falta">Pendiente</span>`}</div>`;
}

function aportesHtml(yo) {
  const a = estado.alcancia;
  const p = propuestaDeAportes();
  if (p.error) return `<div class="error">${esc(p.error)}</div>`;
  const quienes = a.miembros.filter(aporta);
  const metaDelMes = a.meta / estado.meses;
  const otros = quienes.filter((m) => m.id !== yo.id);
  return `
    <div class="meses"><div class="segmento">${MESES.map((n) => `<button class="chip ${n === estado.meses ? "activo" : ""}" data-a="meses" data-n="${n}">${n}</button>`).join("")}</div><span>${estado.meses === 1 ? "mes" : "meses"} · <b>${plata(metaDelMes, BASE)}</b> al mes</span></div>
    ${quienes.some((m) => m.id === yo.id) ? miAporteHtml(yo, p) : ""}
    ${otros.length ? `<h2>${quienes.some((m) => m.id === yo.id) ? "Los demás" : "Quiénes aportan"}</h2>${otros.map((m) => otroAporteHtml(m, p)).join("")}` : ""}
    ${quienes.length > 1 ? `<p class="compara">Cada uno pone el mismo ${pct(p.proporcion)} de lo que gana. Con partes iguales (${plata(metaDelMes / quienes.length, BASE)}), ${quienes.map((m) => `a ${esc(m.nombre)} le pesaría el ${pct(p.aportes.find((x) => x.id === m.id).proporcionSiIguales)}`).join(" y ")}.</p>` : ""}
    ${p.alcanza ? "" : `<div class="aviso ambar-borde">La meta de este mes es más de lo que ganan entre todos. Repártanla en más meses.</div>`}`;
}

const pendienteHtml = (g) => `
  <section class="pendiente">
    <img src="${g.imagen}" alt="">
    <div><span class="pendiente-rotulo">Por aprobar</span><b>${esc(miembro(g.pide).nombre)} pide ${g.costo ? plata(g.costo, BASE) : plata(g.total, g.moneda || g.lectura.moneda)}</b><small>${esc(g.lectura.comercio || "Factura")} · ${plata(g.total, g.moneda || g.lectura.moneda)}</small></div>
    <button class="boton" data-a="abrir" data-id="${g.id}" data-lado="izq">Revisar la solicitud</button>
  </section>`;

function regHtml(m, lado) {
  if (m.tipo === "aporte") {
    const quien = miembro(m.quien);
    return `<div class="reg">${banderaHtml(quien.pais, "en-registro")}<div><b>${esc(quien.nombre)} aportó ${plata(m.monto, m.moneda)}</b><small>${fechaHora(m.fecha)} · llegaron ${plata(m.llega, BASE)}${m.costoPct > 0 ? ` · el cambio costó ${plata((m.monto * m.costoPct) / 100, m.moneda)}` : ""}</small></div></div>`;
  }
  const estadoHtml = {
    aprobado: () => `<span class="etiqueta llego">Aprobado por ${nombres(m.aprobaciones)}</span>`,
    rechazado: () => `<span class="etiqueta no">Rechazado por ${esc(miembro(m.rechazo).nombre)}</span>`,
    espera: () => `<span class="etiqueta">En espera de ${nombres(faltanPorAprobar(m))}</span>`,
  }[m.estado]();
  const salio = m.estado === "aprobado" ? `<small>${m.salida === "comercio" ? `Directo al comercio · ${esc(m.lectura.llave_pago)}` : `A la cuenta de ${esc(miembro(m.pide).nombre)}`}</small>` : "";
  return `<button class="reg" data-a="abrir" data-id="${m.id}" data-lado="${lado}"><img src="${m.imagen}" alt=""><div><b>${esc(m.lectura.comercio || "Factura")}</b><small>${fechaHora(m.fecha)} · ${esc(m.categoria)} · ${plata(m.total, m.moneda || m.lectura.moneda)}${m.costo ? ` · ${plata(m.costo, BASE)}` : ""}</small>${salio}${estadoHtml}</div></button>`;
}

function registroHtml(lado) {
  const a = estado.alcancia;
  const c = cuentas();
  const categorias = Object.entries(c.porCategoria);
  const lista = [...estado.movimientos].reverse();
  const base = Math.max(c.aportado, c.gastado, 1);
  return `
    ${barra("Registro", "Lo mismo que ven todos en la familia.", { lado, vista: "alcancia" })}
    <section class="saldo">
      <span class="saldo-rotulo">Queda en la alcancía</span>
      <strong class="registro-n">${numero(c.saldo, 2)} <small>USDT</small></strong>
      <p class="saldo-pie">Juntaron <b>${numero(c.aportado, 2)}</b> y pagaron <b>${numero(c.gastado, 2)}</b>. Van en el ${pct(c.avance)} de la meta de ${plata(a.meta, BASE)}.</p>
      ${categorias.length ? `
        <div class="reparto-barra" role="img" aria-label="En qué se ha ido">${categorias.map(([, valor], i) => `<i style="width:${(valor / base) * 100}%;background:${COLORES_CATEGORIA[i % COLORES_CATEGORIA.length]}"></i>`).join("")}</div>
        <div class="reparto-lista">${categorias.map(([nombre, valor], i) => `<div><i style="background:${COLORES_CATEGORIA[i % COLORES_CATEGORIA.length]}"></i><span>${esc(nombre)}</span><b>${plata(valor, BASE)}</b></div>`).join("")}<div><i class="queda"></i><span>queda</span><b>${plata(c.saldo, BASE)}</b></div></div>` : ""}
    </section>
    <h2>Movimientos</h2>
    ${lista.length ? `<div class="movimientos">${lista.map((m) => regHtml(m, lado)).join("")}</div>` : `<p class="ayuda-txt">Todavía no hay movimientos.</p>`}`;
}

function decisionHtml(g, yo, r) {
  const a = estado.alcancia;
  const quienPide = esc(miembro(g.pide).nombre);
  if (g.estado === "aprobado") {
    return `<div class="decidido">Pagado ${g.salida === "comercio" ? `directo a ${esc(g.lectura.comercio)}, a la llave ${esc(g.lectura.llave_pago)}` : `a la cuenta de ${quienPide}`}. ${g.aprobaciones.length > 1 ? "Aprobaron" : "Aprobó"} ${nombres(g.aprobaciones)}. Pago simulado.</div>`;
  }
  if (g.estado === "rechazado") return `<div class="aviso ambar-borde"><b>La rechazó ${esc(miembro(g.rechazo).nombre)}.</b> No salió plata de la alcancía.</div>`;
  const faltan = faltanPorAprobar(g);
  if (!faltan.includes(yo.id)) return `<div class="aviso">${g.aprobaciones.includes(yo.id) ? "Ya la aprobaste. " : ""}Falta que apruebe ${nombres(faltan)}.</div>`;
  const conLlave = Boolean(g.lectura.llave_pago);
  const salida = conLlave ? estado.salida : "cuenta";
  return `
    ${g.aprobadores.length > 1 ? `<div class="aviso"><b>Tienen que aprobar ${nombres(g.aprobadores)}.</b> El tope para una sola aprobación es ${plata(a.tope, BASE)}.${g.aprobaciones.length ? ` Ya aprobó ${nombres(g.aprobaciones)}.` : ""}</div>` : ""}
    ${eligeSalida(g, yo)
      ? `<h2>¿Cómo sale la plata?</h2>
        <div class="salidas">
          <button class="salida ${salida === "comercio" ? "activa" : ""}" data-a="salida" data-v="comercio" ${conLlave ? "" : "disabled"}><i></i><span><b>Directo al comercio</b><small>${conLlave ? `A la llave ${esc(g.lectura.llave_pago)}, que aparece en la factura.` : "La factura no trae una llave para pagar."}</small></span></button>
          <button class="salida ${salida === "cuenta" ? "activa" : ""}" data-a="salida" data-v="cuenta"><i></i><span><b>A la cuenta de ${quienPide}</b><small>${quienPide} recibe la plata y paga.</small></span></button>
        </div>`
      : ""}
    <div class="botones"><button class="boton peligro" data-a="rechazar" data-id="${g.id}">Rechazar</button><button class="boton" data-a="aprobar" data-id="${g.id}" ${r.puedePagarse ? "" : "disabled"}>Aprobar</button></div>`;
}

function solicitudHtml(lado) {
  const g = gasto(estado.abierta[lado]);
  const yo = quienMira(lado);
  const r = revisionDe(g);
  const c = cuentas();
  const moneda = g.moneda || g.lectura.moneda;
  return `
    ${barra(`Solicitud de ${esc(miembro(g.pide).nombre)}`, "", { lado, vista: "alcancia" })}
    ${fotoHtml(g.imagen)}
    ${veredictoHtml(g.lectura, r)}
    ${montoGrandeHtml(g.costo, g.total, moneda, lado)}
    <div class="lista-datos">
      <div><small>Cobra</small><b>${esc(g.lectura.comercio)}</b></div>
      ${g.lectura.identificacion ? `<div><small>Identificación</small><b>${esc(g.lectura.identificacion)}</b></div>` : ""}
      ${g.estado === "espera" && g.costo && c.saldo >= g.costo ? `<div><small>Queda después</small><b>${plata(c.saldo - g.costo, BASE)}</b></div>` : ""}
    </div>
    ${g.tasa ? `<p class="tasa-fuente">1 USDT = ${plata(g.tasa, g.moneda)}. ${fuentePrecio(g.precio)}.</p>` : ""}
    ${g.lectura.items.length ? `<h2>Lo que dice la factura</h2>${renglonesHtml(g.lectura)}` : ""}
    <h2>Lo que revisó la app</h2>
    ${chequeosHtml(r)}
    ${decisionHtml(g, yo, r)}
    ${fuenteHtml(g)}`;
}

// La confirmación del pago, como en una billetera: lo que salió, a quién y quién aprobó.
function pagadoHtml() {
  const g = gasto(estado.abierta.izq);
  const moneda = g.moneda || g.lectura.moneda;
  const alComercio = g.salida === "comercio";
  const comercio = g.lectura.comercio || "el comercio";
  return `
    <button class="volver" data-a="ir" data-lado="izq" data-vista="alcancia" aria-label="Volver">${ico("atras", 26)}</button>
    <section class="pagado">
      <span class="pagado-marca">${ico("listo", 34)}</span>
      <p class="pagado-rotulo">Pago enviado</p>
      <strong class="pagado-n">${plata(g.total, moneda)}</strong>
      ${g.costo ? `<p class="pagado-sub">Salieron ${plata(g.costo, BASE)} de la alcancía</p>` : ""}
    </section>
    <div class="lista-datos">
      ${alComercio
        ? `<div><small>Para</small><b>${esc(comercio)}</b></div><div><small>Llave de pago</small><b>${esc(g.lectura.llave_pago)}</b></div>`
        : `<div><small>A la cuenta de</small><b>${esc(miembro(g.pide).nombre)}</b></div><div><small>Para pagarle a</small><b>${esc(comercio)}</b></div>`}
      <div><small>${g.aprobaciones.length > 1 ? "Aprobaron" : "Aprobó"}</small><b>${nombres(g.aprobaciones)}</b></div>
      <div><small>En qué</small><b>${esc(g.categoria)}</b></div>
      <div><small>Queda en la alcancía</small><b>${plata(cuentas().saldo, BASE)}</b></div>
    </div>
    <p class="simulado">Pago simulado: en este prototipo no se mueve plata.</p>
    <button class="boton" data-a="ir" data-lado="izq" data-vista="registro">Ver el registro</button>
    <button class="enlace" data-a="ir" data-lado="izq" data-vista="alcancia">Volver a la alcancía</button>`;
}

// ---------- Teléfono izquierdo: quien aporta ----------

const izquierda = {
  crear: () => {
    const ejemplo = estado.ejemplos?.crear;
    return `
      ${barra("Alcancía de la familia", "Cuenta con tus palabras para qué es la plata y armamos la alcancía por ti.")}
      ${mensajesHtml("izq")}
      <div class="campo-cabeza"><span>¿Para qué es?</span>${ejemplo ? `<button class="ejemplo-btn ${estado.ejemploCrear ? "activo" : ""}" data-a="ejemplo-crear">${estado.ejemploCrear ? "Ejemplo" : "Usar el ejemplo"}: ${esc(ejemplo.etiqueta)}</button>` : ""}</div>
      <label class="campo"><textarea data-texto aria-label="¿Para qué es?" placeholder="Por ejemplo: con mi hermano queremos juntar para…">${esc(estado.texto)}</textarea></label>
      ${SIN_SERVIDOR ? `<p class="ayuda-txt">En línea, la IA responde a este ejemplo. Para escribir el tuyo, corre el proyecto en tu computador.</p>` : ""}
      <button class="boton" data-a="armar" ${estado.texto.trim() ? "" : "disabled"}>Armar la alcancía</button>
      <p class="nota-pie">Cada quien conserva su cuenta. En la alcancía solo queda la parte que cada uno aparta, y cada gasto lleva su factura.</p>`;
  },

  propuesta: () => {
    const p = estado.propuesta.respuesta;
    const atras = { lado: "izq", vista: "crear" };
    if (p.alerta) {
      return `
        ${barra("Tu alcancía", "", atras)}
        <div class="resultado rojo"><span class="semaforo"><i></i>Cuidado con esto</span><h3>Así no se puede armar una alcancía</h3><p>${esc(p.alerta)}</p></div>
        <button class="boton" data-a="ir" data-lado="izq" data-vista="crear">Cambiar lo que escribí</button>
        ${fuenteHtml(estado.propuesta)}`;
    }
    const faltan = faltantes(p);
    const preguntas = [...new Set([...p.falta_saber, ...faltan])];
    return `
      ${barra("Tu alcancía", "", atras)}
      ${mensajesHtml("izq")}
      <section class="saldo propuesta">
        <span class="saldo-rotulo">${esc(p.nombre)}</span>
        <strong class="meta-n">${p.meta_monto > 0 ? `${numero(p.meta_monto, 0)} <small>${esc(p.meta_moneda)}</small>` : "Sin meta"}</strong>
        <p class="saldo-pie">${esc(p.para_que)}</p>
        ${p.plazo ? `<p class="saldo-pie">Plazo: <b>${esc(p.plazo)}</b></p>` : ""}
      </section>
      <div class="lista-datos">
        <div><small>Se guarda en</small><b>USDT, dólares digitales</b></div>
        ${p.tope_segunda_aprobacion > 0 ? `<div><small>Aprueban dos</small><b>desde ${p.meta_moneda} ${numero(p.tope_segunda_aprobacion, 0)}</b></div>` : ""}
        <div class="apilado"><small>Se puede gastar en</small><b>${p.categorias.map(esc).join(" y ")}</b></div>
      </div>
      <h2>Quiénes</h2>
      <div class="filas">${p.miembros.map((m, i) => `<div class="aporte">${banderaHtml(m.pais)}<div><b>${esc(m.nombre)}</b><small>${m.pais ? `${esc(m.pais)} · ` : ""}${ROL[m.rol].toLowerCase()}</small></div>${i === 0 ? `<span class="hecho">Administra</span>` : ""}</div>`).join("")}</div>
      ${preguntas.length ? `<div class="aviso ambar-borde"><b>${faltan.length ? "Para armarla, falta saber" : "Para afinarla, falta saber"}</b><ul>${preguntas.map((q) => `<li>${esc(q)}</li>`).join("")}</ul></div>` : ""}
      ${faltan.length ? "" : `<button class="boton" data-a="crear">Crear la alcancía</button>`}
      <button class="enlace" data-a="ir" data-lado="izq" data-vista="crear">Cambiar lo que escribí</button>
      ${fuenteHtml(estado.propuesta)}`;
  },

  alcancia: () => {
    const a = estado.alcancia;
    const yo = quienMira("izq");
    const enEspera = gastos().filter((g) => g.estado === "espera");
    const meTocan = enEspera.filter((g) => faltanPorAprobar(g).includes(yo.id));
    const yaAprobe = enEspera.filter((g) => g.aprobaciones.includes(yo.id));
    return `
      ${barra(esc(a.nombre))}
      ${mensajesHtml("izq")}
      ${meTocan.map(pendienteHtml).join("")}
      ${yaAprobe.map((g) => `<div class="aviso">Ya aprobaste el pago a <b>${esc(g.lectura.comercio)}</b>. Falta que apruebe ${nombres(faltanPorAprobar(g))}.</div>`).join("")}
      ${saldoHtml(a, cuentas())}
      ${aportesHtml(yo)}
      <button class="boton secundario" data-a="ir" data-lado="izq" data-vista="registro">Ver el registro</button>`;
  },

  solicitud: () => solicitudHtml("izq"),
  pagado: pagadoHtml,
  registro: () => registroHtml("izq"),
};

// ---------- Teléfono derecho: quien compra y paga ----------

const derecha = {
  vacio: () => `<div class="vacio"><img class="icono-belo" src="${RUTA_ICONO}" alt=""><b>Todavía no hay alcancía</b><small>Cuando la creen en el otro teléfono, aquí aparece para quien compra y paga.</small></div>`,

  alcancia: () => {
    const a = estado.alcancia;
    const c = cuentas();
    const yo = compradora();
    const mias = gastos().filter((g) => g.pide === yo.id).reverse();
    return `
      ${barra(esc(a.nombre), "Compras y pagas lo acordado. No pones plata ni escribes montos.")}
      ${mensajesHtml("der")}
      <section class="saldo">
        <span class="saldo-rotulo">Hay en la alcancía</span>
        ${estado.tasaCompra
          ? `<strong class="saldo-n">${numero(c.saldo * estado.tasaCompra.tasa, 0)} <small>${ETIQUETA[yo.moneda] || yo.moneda}</small></strong>
             ${c.saldo > 0 ? `<p class="saldo-pie">Son <b>${plata(c.saldo, BASE)}</b>, al precio ${estado.tasaCompra.fuente === "guardado" ? `del ${fechaDia(estado.tasaCompra.fecha)}` : "de hoy"}.</p>` : ""}`
          : `<strong class="saldo-n">${numero(c.saldo, 2)} <small>USDT</small></strong>`}
        <p class="saldo-pie">Para ${a.categorias.map(esc).join(" y ")}.</p>
      </section>
      <button class="boton" data-a="ir" data-lado="der" data-vista="pedir" ${c.saldo > 0 ? "" : "disabled"}>Pedir plata para un gasto</button>
      ${c.saldo > 0 ? "" : `<p class="ayuda-txt" style="margin-top:10px">Todavía no hay aportes. Cuando lleguen, puedes pedir.</p>`}
      ${mias.length ? `<h2>Tus solicitudes</h2><div class="movimientos">${mias.map((g) => regHtml(g, "der")).join("")}</div>` : ""}
      <button class="boton secundario" data-a="ir" data-lado="der" data-vista="registro">Ver el registro</button>`;
  },

  pedir: () => `
    ${barra("Toma la foto de la factura", "No escribes montos: se leen del papel.", { lado: "der", vista: "alcancia" })}
    ${mensajesHtml("der")}
    ${SIN_SERVIDOR
      ? `<div class="subir apagada">${ico("camara", 20)}<span>Tomar la foto<small>En la versión local la IA lee la foto que tomes. Aquí, prueba con las de ejemplo.</small></span></div>`
      : `<label class="subir">${ico("camara", 20)}<span>Tomar o subir una foto</span><input type="file" accept="image/png,image/jpeg,image/webp" data-subir></label>`}
    <p class="rotulo-seccion">O usa una de ejemplo</p>
    <div class="miniaturas">${estado.ejemplos.facturas.map((f) => `<button class="miniatura" data-a="foto-ejemplo" data-id="${f.id}"><img src="${rutaFoto(f.archivo)}" alt=""><b>${esc(f.etiqueta)}</b><small>${esc(f.detalle)}</small></button>`).join("")}</div>`,

  lectura: () => {
    const x = estado.lectura;
    const l = x.lectura;
    const r = revisar(x, gastos());
    const aprobadores = aprobadoresNecesarios({ alcancia: estado.alcancia, requiereSegunda: r.requiereSegunda, pide: compradora().id });
    const sirve = l.es_factura && l.total > 0;
    const animar = !x.visto;
    x.visto = true;
    const tras = l.items.length + 2;
    return `
      ${barra("Esto dice la factura", "", { lado: "der", vista: "pedir" })}
      ${fotoHtml(x.imagen, animar ? "escaner una-vez" : "")}
      ${veredictoHtml(l, r, animar)}
      ${sirve
        ? `${montoGrandeHtml(x.costo, l.total, x.moneda || l.moneda, "der", animar ? aparece(1) : "")}
          ${renglonesHtml(l, animar)}
          <div class="lista-datos ${animar ? aparece(tras) : ""}"><div><small>Cobra</small><b>${esc(l.comercio)}</b></div>${l.llave_pago ? `<div><small>Llave de pago</small><b>${esc(l.llave_pago)}</b></div>` : ""}</div>
          ${chequeosHtml(r, animar ? tras + 1 : null)}
          <button class="boton ${animar ? aparece(tras + 1 + r.chequeos.length) : ""}" data-a="enviar">Pedir aprobación a ${nombres(aprobadores)}</button>`
        : ""}
      <button class="enlace" data-a="ir" data-lado="der" data-vista="pedir">Tomar otra foto</button>
      ${fuenteHtml(x)}`;
  },

  solicitud: () => solicitudHtml("der"),
  registro: () => registroHtml("der"),
};

// ---------- Cinta, pestañas y guía ----------

function cintaHtml() {
  const paso = pasoActual();
  return `
    <div class="marca"><img class="logo-belo" src="${RUTA_BELO}" alt="Belo"><div><b>Alcancía de la familia</b><small>Prototipo para el reto de Belo · datos simulados · no es la app oficial</small></div></div>
    <ol class="pasos-guia" aria-label="Pasos">${PASOS.map((nombre, i) => `<li class="${i + 1 === paso ? "ahora" : i + 1 < paso ? "hecho" : ""}"><span>${i + 1}</span>${nombre}</li>`).join("")}</ol>
    <div class="mandos">
      <label class="interruptor"><input type="checkbox" data-sin-internet ${estado.sinInternet ? "checked" : ""} ${SIN_SERVIDOR ? "disabled" : ""}> Sin internet</label>
      <button class="boton-chico" data-a="reiniciar">Reiniciar</button>
    </div>
    ${SIN_SERVIDOR ? `<p class="en-linea"><b>Versión 2, renovada después del cierre.</b> <a href="../">Ver las dos versiones</a>. Aquí la IA responde con respuestas guardadas. Para verla leer en vivo, corre el proyecto en tu computador: ${REPOSITORIO ? `<a href="${esc(REPOSITORIO)}#readme" target="_blank" rel="noopener">el README</a>` : "el README"} dice cómo. <a href="${RUTA_VIDEO}">Ver el video del pitch</a>.</p>` : ""}`;
}

const personaHtml = (m, detalle, extra = "") =>
  `${banderaHtml(m.pais)}<span><b>${esc(m.nombre)}${extra}</b><small>${esc(m.pais)} · ${detalle}</small></span>`;

function quienesHtml() {
  const a = estado.alcancia;
  if (!a) return { izq: `<span class="pestana activa"><span><b>Quien organiza</b><small>Cuenta para qué es la plata</small></span></span>`, der: `<span class="pestana"><span><b>Quien compra</b><small>Recibe la alcancía</small></span></span>` };
  const conPendiente = (m) => gastos().some((g) => g.estado === "espera" && faltanPorAprobar(g).includes(m.id));
  const izq = a.miembros
    .filter(aporta)
    .map((m) => `<button class="pestana ${m.id === estado.verComo ? "activa" : ""}" data-a="ver" data-id="${m.id}">${personaHtml(m, m.id === a.duenia ? "administra" : "aporta", conPendiente(m) ? "<i></i>" : "")}</button>`)
    .join("");
  const c = compradora();
  return { izq, der: `<span class="pestana activa">${personaHtml(c, "compra y paga")}</span>` };
}

function narracion() {
  const a = estado.alcancia;
  if (estado.ocupado.der?.[2]) return `<b>La IA</b> lee la foto: el comercio, cada renglón, el total y la llave de pago.`;
  if (!a) {
    if (estado.ocupado.izq) return `<b>La IA</b> lee lo que escribió y arma la alcancía.`;
    if (estado.izq === "propuesta") return `<b>La IA</b> propone la alcancía: meta, quién aporta, quién compra y desde qué monto aprueban dos.`;
    return `La plata de la familia llega <b>con destino</b>, y todos ven <b>en qué se fue</b>.`;
  }
  const quienCompra = esc(compradora().nombre);
  const enEspera = gastos().find((g) => g.estado === "espera");
  if (estado.der === "lectura") return `La app revisa las reglas y ${quienCompra} pide la aprobación. <b>Nadie escribió un monto.</b>`;
  if (estado.der === "pedir") return `${quienCompra} toma la foto de la factura. <b>No escribe montos:</b> la IA los lee.`;
  if (estado.izq === "pagado") return pagadoNarrado(gasto(estado.abierta.izq), quienCompra);
  if (enEspera && !revisionDe(enEspera).puedePagarse) return bloqueadoNarrado(enEspera);
  if (enEspera) {
    return enEspera.aprobadores.length > 1
      ? enEspera.aprobaciones.length
        ? `Ya aprobó ${nombres(enEspera.aprobaciones)}. Pasa el tope, así que <b>falta ${nombres(faltanPorAprobar(enEspera))}</b>.`
        : `Pasa el tope: tienen que aprobar <b>${nombres(enEspera.aprobadores)}</b>.`
      : `<b>${nombres(faltanPorAprobar(enEspera))}</b> ve la factura y decide. La plata solo sale si una persona aprueba.`;
  }
  if (estado.izq === "registro" || estado.der === "registro") return `Todos ven lo mismo: cuánto juntaron, cuánto pagaron y <b>en qué se fue</b>.`;
  const ultimo = gastos().at(-1);
  if (!todosAportaron()) return aporteNarrado();
  if (ultimo?.estado === "aprobado") return pagadoNarrado(ultimo, quienCompra);
  if (ultimo?.estado === "rechazado") return `Rechazado: no salió plata de la alcancía.`;
  return `${quienCompra} toma la foto de la factura. <b>No escribe montos:</b> la IA los lee.`;
}

// Una solicitud que la app no deja pagar: la frase dice por qué, sin mezclar razones.
function bloqueadoNarrado(g) {
  const r = revisionDe(g);
  if (r.veredicto === "ilegible") return `No se pudo leer la factura: <b>la app no deja pagarla.</b>`;
  const [, titulo] = veredictoDe(g.lectura, r);
  if (titulo === "No alcanza el saldo") return r.falta ? `No alcanza el saldo: <b>faltan ${plata(r.falta, BASE)}</b>. La familia aporta y después se aprueba.` : `No alcanza el saldo: <b>la app no deja pagarla.</b>`;
  return `${titulo}, y además <b>no alcanza el saldo</b>: la app no deja pagarla.`;
}

function pagadoNarrado(g, quienCompra) {
  if (g.salida !== "comercio") return `Pagado a la cuenta de <b>${quienCompra}</b>, para que le pague a ${esc(g.lectura.comercio || "quien cobra")}. Queda anotado para toda la familia.`;
  const comercio = esc(g.lectura.comercio || "el comercio");
  return `Pagado directo a <b>${comercio}</b>${conPunto(comercio) === comercio ? "" : "."} Queda anotado para toda la familia.`;
}

// Mientras falten aportes, la frase habla del aporte de quien está mirando (o del primero que falta): cuánto pone, cuánto llega y cuánto cuesta el cambio.
function aporteNarrado() {
  const p = propuestaDeAportes();
  const pendientes = estado.alcancia.miembros.filter((m) => aporta(m) && !aportesDe(m.id).length);
  const yo = quienMira("izq");
  const m = pendientes.find((x) => x.id === yo.id) ?? pendientes[0];
  const aporte = p.aportes?.find((x) => x.id === m.id);
  if (!aporte) return `Cada quien aporta desde su país, en su moneda, <b>al precio de hoy</b>.`;
  const monto = redondear(aporte.aporte, m.moneda);
  const llega = plata(monto * m.aBase, BASE);
  if (m.moneda === "USD" || !(m.costoPct > 0)) return `${esc(m.nombre)} pone ${plata(monto, m.moneda)}: llegan ${llega}, <b>sin diferencia de cambio</b>.`;
  return `${esc(m.nombre)} pone ${plata(monto, m.moneda)}: llegan ${llega} y <b>el cambio cuesta ${plata((monto * m.costoPct) / 100, m.moneda)}</b>.`;
}

function ajustarEscala() {
  const raiz = document.documentElement;
  if (innerWidth < 900) return raiz.style.setProperty("--escala", 1);
  const arriba = el("cinta").offsetHeight + el("narra").offsetHeight;
  const escala = Math.min((innerHeight - arriba - 28) / ALTO_MESA, (innerWidth - 40) / ANCHO_MESA, 1.45);
  raiz.style.setProperty("--escala", Math.max(escala, 0.6).toFixed(3));
}

function dibujar() {
  el("cinta").innerHTML = cintaHtml();
  el("narra").innerHTML = narracion();
  const quienes = quienesHtml();
  el("quien-izq").innerHTML = quienes.izq;
  el("quien-der").innerHTML = quienes.der;
  el("pantalla-izq").innerHTML = estado.ocupado.izq ? cargandoHtml(...estado.ocupado.izq) : izquierda[estado.izq]();
  const ocupadoDer = estado.ocupado.der;
  el("pantalla-der").innerHTML = ocupadoDer ? (ocupadoDer[2] ? leyendoHtml(...ocupadoDer) : cargandoHtml(...ocupadoDer)) : derecha[estado.der]();
  ajustarEscala();
}

// ---------- Acciones ----------

// Muestra la espera en un teléfono mientras corre la tarea; si falla, deja el error en ese teléfono.
async function conEspera(lado, mensaje, tarea) {
  estado.ocupado[lado] = mensaje;
  estado.error[lado] = null;
  estado.aviso[lado] = null;
  dibujar();
  try {
    await tarea();
  } catch (e) {
    estado[e.amable ? "aviso" : "error"][lado] = e.message;
  } finally {
    estado.ocupado[lado] = null;
    dibujar();
    el(`pantalla-${lado}`).scrollTop = 0;
  }
}

function precargar() {
  estado.texto = estado.ejemplos.crear.texto;
  estado.ejemploCrear = estado.ejemplos.crear.id;
}

async function armarAlcancia() {
  const p = estado.propuesta.respuesta;
  const miembros = p.miembros.map((m, i) => ({ id: `m${i}`, nombre: m.nombre, pais: m.pais, rol: m.rol, moneda: MONEDA_DE_PAIS[m.pais] || "USD", ingreso: estado.ejemplos.ingresos[m.pais] || 1000 }));
  for (const m of miembros.filter(aporta)) {
    const cambio = await cambiar(m.moneda, BASE, m.ingreso);
    m.aBase = cambio.recibe / m.ingreso;
    m.diferenciaPct = cambio.diferenciaPct;
    m.costoPct = cambio.costoPct;
    m.precio = { fuente: cambio.fuente, fecha: cambio.fecha };
  }
  const monedaMeta = MONEDA_DE_FACTURA[p.meta_moneda] || "USD";
  const aBase = monedaMeta === "USD" ? 1 : (await cambiar(monedaMeta, BASE, p.meta_monto)).recibe / p.meta_monto;
  const duenia = (miembros.find(aporta) ?? miembros[0]).id;
  estado.alcancia = {
    nombre: p.nombre,
    para_que: p.para_que,
    plazo: p.plazo,
    meta: p.meta_monto * aBase,
    tope: p.tope_segunda_aprobacion * aBase,
    categorias: p.categorias,
    actividad: p.actividad_esperada,
    miembros,
    duenia,
  };
  estado.verComo = duenia;
  const quienCompra = compradora();
  if (quienCompra.moneda !== "USD") {
    const cambio = await cambiar(BASE, quienCompra.moneda, 1);
    estado.tasaCompra = { tasa: cambio.recibe, fuente: cambio.fuente, fecha: cambio.fecha };
  }
  estado.izq = "alcancia";
  estado.der = "alcancia";
}

async function leerFactura({ ejemploId, imagen, vista }) {
  const a = estado.alcancia;
  const r = await datos.factura({ ejemploId, imagen, alcancia: { nombre: a.nombre, para_que: a.para_que, categorias: a.categorias }, forzarRespaldo: estado.sinInternet });
  const lectura = r.respuesta;
  const moneda = MONEDA_DE_FACTURA[lectura.moneda];
  const x = { lectura, fuente: r.fuente, ms: r.ms, imagen: vista, moneda, tasa: null, costo: null, precio: null };
  if (moneda && lectura.total > 0) {
    const cambio = await cambiar(BASE, moneda, 1);
    x.tasa = cambio.recibe;
    x.costo = lectura.total / cambio.recibe;
    x.precio = { fuente: cambio.fuente, fecha: cambio.fecha };
  }
  estado.lectura = x;
  estado.der = "lectura";
}

function achicar(archivo) {
  return new Promise((listo, falla) => {
    const url = URL.createObjectURL(archivo);
    const imagen = new Image();
    imagen.onload = () => {
      const escala = Math.min(1, LADO_MAXIMO_FOTO / Math.max(imagen.width, imagen.height));
      const lienzo = document.createElement("canvas");
      lienzo.width = Math.round(imagen.width * escala);
      lienzo.height = Math.round(imagen.height * escala);
      lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
      URL.revokeObjectURL(url);
      listo(lienzo.toDataURL("image/jpeg", 0.85));
    };
    imagen.onerror = () => {
      URL.revokeObjectURL(url);
      falla(new Error("No se pudo abrir la foto"));
    };
    imagen.src = url;
  });
}

const acciones = {
  reiniciar() {
    estado = nuevoEstado(estado);
    precargar();
    dibujar();
  },

  ir({ lado, vista }) {
    estado[lado] = vista;
    estado.error[lado] = null;
    estado.aviso[lado] = null;
    dibujar();
    el(`pantalla-${lado}`).scrollTop = 0;
  },

  "ejemplo-crear"() {
    precargar();
    estado.aviso.izq = null;
    dibujar();
  },

  armar() {
    return conEspera("izq", ["Armando la alcancía", "Leemos lo que escribiste y anotamos para qué es la plata…"], async () => {
      estado.propuesta = await datos.crear({ texto: estado.texto, ejemploId: estado.ejemploCrear, forzarRespaldo: estado.sinInternet });
      estado.izq = "propuesta";
    });
  },

  crear() {
    return conEspera("izq", ["Creando la alcancía", "Consultando los precios de hoy…"], armarAlcancia);
  },

  ver({ id }) {
    estado.verComo = id;
    dibujar();
  },

  meses({ n }) {
    estado.meses = Number(n);
    dibujar();
  },

  aportar({ id }) {
    const m = miembro(id);
    const monto = redondear(propuestaDeAportes().aportes.find((x) => x.id === id).aporte, m.moneda);
    return conEspera("izq", ["Apartando tu parte", "Convirtiendo con el precio de hoy…"], async () => {
      const cambio = await cambiar(m.moneda, BASE, monto);
      estado.movimientos.push({ tipo: "aporte", id: `a${++consecutivo}`, quien: id, fecha: new Date().toISOString(), monto, moneda: m.moneda, llega: cambio.recibe, diferenciaPct: cambio.diferenciaPct, costoPct: cambio.costoPct, precio: { fuente: cambio.fuente, fecha: cambio.fecha } });
    });
  },

  "foto-ejemplo"({ id }) {
    const ejemplo = estado.ejemplos.facturas.find((f) => f.id === id);
    const vista = rutaFoto(ejemplo.archivo);
    return conEspera("der", ["Leyendo la factura", "Buscamos el comercio, los renglones y el total…", vista], () => leerFactura({ ejemploId: id, vista }));
  },

  enviar() {
    const x = estado.lectura;
    const a = estado.alcancia;
    const pide = compradora().id;
    const r = revisar(x, gastos());
    estado.movimientos.push({
      ...x,
      tipo: "gasto",
      id: `g${++consecutivo}`,
      pide,
      fecha: new Date().toISOString(),
      total: x.lectura.total,
      categoria: categoriaPermitida(x.lectura.categoria, a.categorias) || "otra",
      estado: "espera",
      aprobadores: aprobadoresNecesarios({ alcancia: a, requiereSegunda: r.requiereSegunda, pide }),
      aprobaciones: [],
      salida: null,
    });
    estado.lectura = null;
    estado.salida = "comercio";
    estado.der = "alcancia";
    dibujar();
  },

  abrir({ id, lado }) {
    estado.abierta[lado] = id;
    estado[lado] = "solicitud";
    dibujar();
    el(`pantalla-${lado}`).scrollTop = 0;
  },

  salida({ v }) {
    estado.salida = v;
    dibujar();
  },

  aprobar({ id }) {
    const g = gasto(id);
    const yo = quienMira("izq");
    const r = revisionDe(g);
    if (g.estado !== "espera" || !r.puedePagarse || !faltanPorAprobar(g).includes(yo.id)) return;
    g.aprobaciones.push(yo.id);
    if (eligeSalida(g, yo)) g.salida = g.lectura.llave_pago ? estado.salida : "cuenta";
    if (!faltanPorAprobar(g).length) {
      g.salida ??= g.lectura.llave_pago ? "comercio" : "cuenta";
      g.revision = r;
      g.estado = "aprobado";
      estado.izq = "pagado";
      estado.abierta.izq = g.id;
    }
    dibujar();
    el("pantalla-izq").scrollTop = 0;
  },

  rechazar({ id }) {
    const g = gasto(id);
    const yo = quienMira("izq");
    if (g.estado !== "espera" || !faltanPorAprobar(g).includes(yo.id)) return;
    g.revision = revisionDe(g);
    g.rechazo = yo.id;
    g.estado = "rechazado";
    dibujar();
  },
};

document.addEventListener("click", (e) => {
  const boton = e.target.closest("[data-a]");
  if (boton && !boton.disabled) acciones[boton.dataset.a]?.(boton.dataset);
});

document.addEventListener("input", (e) => {
  if (!e.target.matches("[data-texto]")) return;
  estado.texto = e.target.value;
  if (estado.texto !== estado.ejemplos?.crear.texto) estado.ejemploCrear = null;
  const boton = el("pantalla-izq").querySelector('[data-a="armar"]');
  if (boton) boton.disabled = !estado.texto.trim();
});

document.addEventListener("change", async (e) => {
  if (e.target.matches("[data-sin-internet]")) {
    estado.sinInternet = e.target.checked;
    return;
  }
  if (e.target.matches("[data-ingreso]")) {
    const ingreso = Number(e.target.value.replace(/\D/g, ""));
    if (ingreso > 0) miembro(e.target.dataset.ingreso).ingreso = ingreso;
    return dibujar();
  }
  if (e.target.matches("[data-subir]") && e.target.files[0]) {
    let vista;
    try {
      vista = await achicar(e.target.files[0]);
    } catch (falla) {
      estado.error.der = falla.message;
      return dibujar();
    }
    await conEspera("der", ["Leyendo la factura", "Buscamos el comercio, los renglones y el total…", vista], () =>
      leerFactura({ imagen: { tipo: "image/jpeg", datos: vista.split(",")[1] }, vista }),
    );
  }
});

addEventListener("resize", ajustarEscala);

async function iniciar() {
  dibujar();
  ajustarEscala();
  try {
    estado.ejemplos = await datos.ejemplos();
    precargar();
  } catch (e) {
    estado.error.izq = e.message;
  }
  dibujar();
}

iniciar();
