// Alcancía de la familia. Dos teléfonos pintan el mismo estado: quien aporta (izquierda) y quien compra y paga (derecha).
// La IA arma la alcancía y lee la factura. Las reglas salen de reglas.js (es motor/familia.mjs) y quien aprueba es una persona.
// Los datos llegan por datos.js: del servidor o, en el sitio en línea, de respuestas guardadas.

import { proponerAportes, revisarGasto, aprobadoresNecesarios, faltanPorAprobar, resumen, categoriaPermitida, MONEDA_DE_PAIS, MONEDA_DE_FACTURA } from "./reglas.js";
import { datos, SIN_SERVIDOR, REPOSITORIO, RUTA_OJO, RUTA_VIDEO, rutaFoto } from "./datos.js";

const BASE = "USDT";
const ETIQUETA = { USDT: "USD₮", USD: "USD", COLt: "COP", CHLt: "CLP", ARGt: "ARS", BRAt: "BRL", MEXt: "MXN", PERt: "PEN", BOLt: "BOB" };
const SIN_CENTAVOS = new Set(["COLt", "CHLt", "ARGt"]);
const BANDERA = { Argentina: "🇦🇷", Bolivia: "🇧🇴", Brasil: "🇧🇷", Chile: "🇨🇱", Colombia: "🇨🇴", México: "🇲🇽", Perú: "🇵🇪", "Estados Unidos": "🇺🇸", España: "🇪🇸" };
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
const AHORA = {
  1: ["Paso 1 · Crear", "En el teléfono izquierdo, toca «Armar la alcancía». La IA convierte el texto en una alcancía con meta, personas, gastos permitidos y regla de aprobación."],
  2: ["Paso 2 · Aportar", "Cada quien aporta desde su país y en su moneda. Cambia de persona con las pestañas de arriba del teléfono izquierdo."],
  3: ["Paso 3 · Pedir", "En el teléfono derecho, toca «Pedir plata para un gasto» y elige una foto. La IA lee la factura."],
  4: ["Paso 4 · Aprobar", "La solicitud aparece en el teléfono izquierdo. Una persona la aprueba o la rechaza."],
  5: ["Paso 5 · Registro", "Toca «Ver el registro» en cualquiera de los dos teléfonos: todos ven lo mismo. También puedes pedir otro gasto."],
};

const TRAZOS = {
  atras: '<path d="M15 5l-7 7 7 7"/>',
  caja: '<path d="M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3 9l2.500-4h13L21 9M10 13h4"/>',
  crecer: '<path d="M4 16l5-5 4 4 7-8M15 7h5v5"/>',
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
const plata = (n, moneda) => `${ETIQUETA[moneda] || moneda} ${numero(n, SIN_CENTAVOS.has(moneda) ? 0 : 2)}`;
const pct = (proporcion) => `${numero(proporcion * 100, 1)} %`;
const redondear = (n, moneda) => (SIN_CENTAVOS.has(moneda) ? Math.round(n) : Math.round(n * 100) / 100);
const fechaHora = (iso) => new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const fechaDia = (dia) => dia.split("-").reverse().slice(0, 2).join("/");

const aporta = (m) => m.rol !== "gasta";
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
  if (gastos().some((g) => g.estado === "espera")) return 4;
  if (gastos().length) return 5;
  return cuentas().aportado > 0 ? 3 : 2;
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
const cargandoHtml = (titulo, texto) => `<div class="cargando"><img src="${RUTA_OJO}" alt=""><h3>${titulo}</h3><p>${texto}</p></div>`;
const fuenteHtml = (x) => `<p class="fuente">${x.fuente === "ia" ? `Respuesta de la IA en ${numero(x.ms / 1000, 1)} s` : `Respuesta guardada (${SIN_SERVIDOR ? "versión en línea" : "modo sin internet"})`}</p>`;
const precioHtml = (precio) => `precio público de Belo (${precio.fuente === "guardado" ? `copia guardada del ${fechaDia(precio.fecha)}` : `${precio.fuente}, ${fechaDia(precio.fecha)}`})`;

function veredictoHtml(lectura, r) {
  const [color, titulo] = r.veredicto !== "ilegible" && lectura.coincide === "no" ? ["rojo", "No cabe en lo acordado"] : VEREDICTO[r.veredicto];
  return `<div class="resultado ${color}"><span class="semaforo"><i></i>Ojo leyó la foto</span><h3>${titulo}</h3><p>${esc(lectura.motivo)}${r.falta ? ` Faltan ${plata(r.falta, BASE)}.` : ""}</p></div>`;
}

const renglonesHtml = (l) =>
  l.items.length ? `<div class="renglones">${l.items.map((i) => `<div><span>${i.cantidad !== 1 ? `${numero(i.cantidad, 0)} × ` : ""}${esc(i.descripcion)}</span><b>${numero(i.valor, 0)}</b></div>`).join("")}</div>` : "";

const chequeosHtml = (r) =>
  `<div class="chequeos">${r.chequeos.map((c) => `<div class="chequeo ch-${c.estado}"><i>${{ ok: "✓", aviso: "!", falla: "✕" }[c.estado]}</i><span>${esc(c.texto)}</span></div>`).join("")}</div>`;

const saldoHtml = (a, c) => `
  <section class="tarjeta">
    <div class="fila-entre"><span class="suave">En la alcancía</span><span class="moneda">Meta ${plata(a.meta, BASE)}</span></div>
    <strong class="saldo-n">${numero(c.saldo, 2)} <small>USD₮</small></strong>
    <div class="progreso"><i style="width:${c.avance * 100}%"></i></div>
    <small class="suave">Han juntado ${plata(c.aportado, BASE)}${c.gastado ? ` y han pagado ${plata(c.gastado, BASE)}` : ""}${a.plazo ? ` · ${esc(a.plazo)}` : ""}</small>
    <div><span class="rinde">${ico("crecer", 14)} Rinde mientras espera · variable, no garantizado</span></div>
  </section>`;

function socioHtml(m, propuesta, yo) {
  const aporte = propuesta.aportes.find((x) => x.id === m.id);
  const hechos = estado.movimientos.filter((x) => x.tipo === "aporte" && x.quien === m.id);
  const llego = hechos.reduce((s, x) => s + x.llega, 0);
  const mio = m.id === yo.id;
  const monto = redondear(aporte.aporte, m.moneda);
  return `
    <div class="socio">
      <div class="socio-cabeza"><span class="bandera">${BANDERA[m.pais] || "👤"}</span><div><b>${esc(m.nombre)}${mio ? " (tú)" : ""}</b><small>${esc(m.pais)}</small></div>${hechos.length ? `<span class="etiqueta llego">Aportó ${plata(llego, BASE)}</span>` : `<span class="etiqueta">Pendiente</span>`}</div>
      ${mio ? `<label class="ingreso">Gano al mes <input inputmode="decimal" data-ingreso="${m.id}" value="${numero(m.ingreso, 0)}" aria-label="Ingreso mensual"> ${ETIQUETA[m.moneda]}</label>` : ""}
      <div class="propone">Pone el ${pct(propuesta.proporcion)} de su ingreso: <b>${plata(monto, m.moneda)}</b>${m.moneda === "USD" ? "" : ` → llegan ${plata(aporte.llega, BASE)}`}</div>
      <div class="precio">${m.diferenciaPct ? `1 USD₮ = ${plata(1 / m.aBase, m.moneda)} · ${precioHtml(m.precio)} · diferencia entre compra y venta: ${numero(m.diferenciaPct, 2)} %` : `1 ${ETIQUETA[m.moneda]} = 1 USD₮ · ${precioHtml(m.precio)} · sin diferencia de cambio`}</div>
      ${mio ? `<button class="boton" data-a="aportar" data-id="${m.id}">${hechos.length ? "Aportar otra vez" : "Aportar"} ${plata(monto, m.moneda)}</button>` : ""}
    </div>`;
}

function aportesHtml(yo) {
  const a = estado.alcancia;
  const p = propuestaDeAportes();
  if (p.error) return `<div class="error">${esc(p.error)}</div>`;
  const quienes = a.miembros.filter(aporta);
  const metaDelMes = a.meta / estado.meses;
  return `
    <div class="meses">¿En cuántos meses la juntan? ${MESES.map((n) => `<button class="chip ${n === estado.meses ? "activo" : ""}" data-a="meses" data-n="${n}">${n}</button>`).join("")}<span>Este mes: ${plata(metaDelMes, BASE)}</span></div>
    ${quienes.map((m) => socioHtml(m, p, yo)).join("")}
    ${quienes.length > 1 ? `<p class="compara"><b>Aporte justo.</b> La app propone el mismo ${pct(p.proporcion)} del ingreso para cada uno. Con partes iguales (${plata(metaDelMes / quienes.length, BASE)}), ${quienes.map((m) => `a ${esc(m.nombre)} le pesaría el ${pct(p.aportes.find((x) => x.id === m.id).proporcionSiIguales)}`).join(" y ")}.</p>` : ""}
    ${p.alcanza ? "" : `<div class="aviso ambar-borde">La meta de este mes es más de lo que ganan entre todos. Repártanla en más meses.</div>`}`;
}

const pendienteHtml = (g) => `
  <section class="tarjeta con-insignia pendiente">
    <span class="insignia">Por aprobar</span>
    <div><b>${esc(miembro(g.pide).nombre)} pide ${g.costo ? plata(g.costo, BASE) : plata(g.total, g.moneda || g.lectura.moneda)}</b><small>${esc(g.lectura.comercio || "Factura")} · ${plata(g.total, g.moneda || g.lectura.moneda)}</small></div>
    <button class="boton" data-a="abrir" data-id="${g.id}" data-lado="izq">Revisar la solicitud</button>
  </section>`;

function regHtml(m, lado) {
  if (m.tipo === "aporte") {
    return `<div class="reg"><span class="icono-reg">↓</span><div><b>${esc(miembro(m.quien).nombre)} aportó ${plata(m.monto, m.moneda)}</b><small>${fechaHora(m.fecha)} · llegaron ${plata(m.llega, BASE)}${m.diferenciaPct ? ` · diferencia de cambio ${numero(m.diferenciaPct, 2)} %` : ""}</small></div></div>`;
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
  return `
    ${barra("Registro", "Lo mismo que ven todos en la familia.", { lado, vista: "alcancia" })}
    <section class="tarjeta">
      <div class="tres"><div><small>Juntaron</small><b>${numero(c.aportado, 2)}</b></div><div><small>Pagaron</small><b>${numero(c.gastado, 2)}</b></div><div><small>Queda</small><b>${numero(c.saldo, 2)}</b></div></div>
      <div class="progreso"><i style="width:${c.avance * 100}%"></i></div>
      <small class="suave">Montos en USD₮. Van en el ${pct(c.avance)} de la meta de ${plata(a.meta, BASE)}.</small>
    </section>
    ${categorias.length ? `<h2>En qué se ha ido</h2><section class="tarjeta">${categorias.map(([nombre, valor]) => `<div class="barra-cat"><div class="fila-entre"><span>${esc(nombre)}</span><b>${plata(valor, BASE)}</b></div><div class="progreso"><i style="width:${(valor / c.gastado) * 100}%"></i></div></div>`).join("")}</section>` : ""}
    <h2>Movimientos</h2>
    ${lista.length ? lista.map((m) => regHtml(m, lado)).join("") : `<p class="ayuda-txt">Todavía no hay movimientos.</p>`}`;
}

function decisionHtml(g, yo, r) {
  const a = estado.alcancia;
  const quienPide = esc(miembro(g.pide).nombre);
  if (g.estado === "aprobado") {
    return `<div class="decidido">Pagado ${g.salida === "comercio" ? `directo a ${esc(g.lectura.comercio)}, a la llave ${esc(g.lectura.llave_pago)}` : `a la cuenta de ${quienPide}`}. Aprobó ${nombres(g.aprobaciones)}. Pago simulado.</div>`;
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
    <div class="botones"><button class="boton peligro" data-a="rechazar" data-id="${g.id}">Rechazar</button><button class="boton" data-a="aprobar" data-id="${g.id}" ${r.puedePagarse ? "" : "disabled"}>Aprobar</button></div>
    <p class="fuente">La IA leyó la factura y la app revisó las reglas. Aprueba una persona. El pago es simulado.</p>`;
}

function solicitudHtml(lado) {
  const g = gasto(estado.abierta[lado]);
  const yo = quienMira(lado);
  const r = revisionDe(g);
  const c = cuentas();
  const moneda = g.moneda || g.lectura.moneda;
  return `
    ${barra(`Solicitud de ${esc(miembro(g.pide).nombre)}`, "", { lado, vista: "alcancia" })}
    <img class="foto" src="${g.imagen}" alt="Foto de la factura">
    ${veredictoHtml(g.lectura, r)}
    <div class="lista-datos">
      <div><small>Cobra</small><b>${esc(g.lectura.comercio)}</b></div>
      ${g.lectura.identificacion ? `<div><small>Identificación</small><b>${esc(g.lectura.identificacion)}</b></div>` : ""}
      <div><small>Total de la factura</small><b>${plata(g.total, moneda)}</b></div>
      <div><small>Sale de la alcancía</small><b>${g.costo ? plata(g.costo, BASE) : "Sin calcular"}</b></div>
      ${g.estado === "espera" && g.costo ? `<div><small>Queda después</small><b>${plata(c.saldo - g.costo, BASE)}</b></div>` : ""}
    </div>
    ${g.tasa ? `<p class="compara">1 USD₮ = ${plata(g.tasa, g.moneda)} · ${precioHtml(g.precio)}.</p>` : ""}
    ${g.lectura.items.length ? `<h2>Lo que leyó Ojo en la foto</h2>${renglonesHtml(g.lectura)}` : ""}
    <h2>Lo que revisó la app</h2>
    ${chequeosHtml(r)}
    ${decisionHtml(g, yo, r)}
    ${fuenteHtml(g)}`;
}

// ---------- Teléfono izquierdo: quien aporta ----------

const izquierda = {
  crear: () => {
    const ejemplo = estado.ejemplos?.crear;
    return `
      ${barra("Alcancía de la familia", "Cuenta con tus palabras para qué es, quiénes aportan y quién compra. Ojo la arma por ti.")}
      ${mensajesHtml("izq")}
      ${ejemplo ? `<div class="chips"><button class="chip ${estado.ejemploCrear ? "activo" : ""}" data-a="ejemplo-crear">${esc(ejemplo.etiqueta)}</button></div>` : ""}
      <label class="campo"><span>¿Para qué es?</span><textarea data-texto placeholder="Por ejemplo: con mi hermano queremos juntar para…">${esc(estado.texto)}</textarea></label>
      ${SIN_SERVIDOR ? `<p class="ayuda-txt">En línea, la IA responde a este ejemplo. Para escribir el tuyo, corre el proyecto en tu computador.</p>` : ""}
      <button class="boton" data-a="armar" ${estado.texto.trim() ? "" : "disabled"}>Armar la alcancía</button>
      <div class="aviso" style="margin-top:14px"><b>Cada quien conserva su cuenta.</b> En la alcancía solo queda la parte que cada uno aparta, y cada gasto lleva su factura.</div>`;
  },

  propuesta: () => {
    const p = estado.propuesta.respuesta;
    const atras = { lado: "izq", vista: "crear" };
    if (p.alerta) {
      return `
        ${barra("Tu alcancía", "", atras)}
        <div class="resultado rojo"><span class="semaforo"><i></i>Ojo con esto</span><h3>Así no se puede armar una alcancía</h3><p>${esc(p.alerta)}</p></div>
        <button class="boton" data-a="ir" data-lado="izq" data-vista="crear">Cambiar lo que escribí</button>
        ${fuenteHtml(estado.propuesta)}`;
    }
    const faltan = faltantes(p);
    const preguntas = [...new Set([...p.falta_saber, ...faltan])];
    return `
      ${barra("Tu alcancía", "", atras)}
      ${mensajesHtml("izq")}
      <div class="tarjeta cajita-cabeza"><span class="cajita-icono">${ico("caja", 26)}</span><div><b>${esc(p.nombre)}</b><small>${esc(p.para_que)}</small></div></div>
      <div class="lista-datos">
        <div><small>Meta</small><b>${p.meta_monto > 0 ? `${p.meta_moneda} ${numero(p.meta_monto, 0)}${p.plazo ? ` · ${esc(p.plazo)}` : ""}` : "Sin definir"}</b></div>
        <div><small>Se guarda en</small><b>USD₮, dólares digitales</b></div>
        ${p.tope_segunda_aprobacion > 0 ? `<div><small>Dos aprobaciones</small><b>desde ${p.meta_moneda} ${numero(p.tope_segunda_aprobacion, 0)}</b></div>` : ""}
      </div>
      <h2>Quiénes</h2>
      ${p.miembros.map((m, i) => `<div class="aporte"><span class="bandera">${BANDERA[m.pais] || "👤"}</span><div><b>${esc(m.nombre)}</b><small>${m.pais ? `${esc(m.pais)} · ` : ""}${ROL[m.rol]}</small></div>${i === 0 ? `<span class="etiqueta llego">Administra</span>` : ""}</div>`).join("")}
      <h2>En qué se puede gastar</h2>
      <div class="chips">${p.categorias.map((c) => `<span class="chip activo">${esc(c)}</span>`).join("")}</div>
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
      ${barra(esc(a.nombre), esc(a.para_que))}
      ${mensajesHtml("izq")}
      ${meTocan.map(pendienteHtml).join("")}
      ${yaAprobe.map((g) => `<div class="aviso">Ya aprobaste el pago a <b>${esc(g.lectura.comercio)}</b>. Falta que apruebe ${nombres(faltanPorAprobar(g))}.</div>`).join("")}
      ${saldoHtml(a, cuentas())}
      <h2>Aporte de este mes</h2>
      ${aportesHtml(yo)}
      <button class="boton secundario" data-a="ir" data-lado="izq" data-vista="registro">Ver el registro</button>`;
  },

  solicitud: () => solicitudHtml("izq"),
  registro: () => registroHtml("izq"),
};

// ---------- Teléfono derecho: quien compra y paga ----------

const derecha = {
  vacio: () => `<div class="vacio"><span style="font-size:40px">🐷</span><b>Todavía no hay alcancía</b><small>Cuando la creen en el otro teléfono, aquí aparece para quien compra y paga.</small></div>`,

  alcancia: () => {
    const a = estado.alcancia;
    const c = cuentas();
    const yo = compradora();
    const mias = gastos().filter((g) => g.pide === yo.id).reverse();
    return `
      ${barra(esc(a.nombre), "Compras y pagas lo acordado. No pones plata ni escribes montos.")}
      ${mensajesHtml("der")}
      <section class="tarjeta">
        <span class="suave">Hay en la alcancía</span>
        <strong class="saldo-n">${numero(c.saldo, 2)} <small>USD₮</small></strong>
        ${estado.tasaCompra && c.saldo > 0 ? `<small class="suave">Hoy son cerca de ${plata(c.saldo * estado.tasaCompra.tasa, yo.moneda)}.</small>` : ""}
        <div class="chips" style="margin:10px 0 0">${a.categorias.map((x) => `<span class="chip activo">${esc(x)}</span>`).join("")}</div>
      </section>
      <button class="boton" data-a="ir" data-lado="der" data-vista="pedir" ${c.saldo > 0 ? "" : "disabled"}>Pedir plata para un gasto</button>
      ${c.saldo > 0 ? "" : `<p class="ayuda-txt" style="margin-top:10px">Todavía no hay aportes. Cuando lleguen, puedes pedir.</p>`}
      ${mias.length ? `<h2>Tus solicitudes</h2>${mias.map((g) => regHtml(g, "der")).join("")}` : ""}
      <button class="boton secundario" data-a="ir" data-lado="der" data-vista="registro">Ver el registro</button>`;
  },

  pedir: () => `
    ${barra("Toma la foto de la factura", "No escribes montos: Ojo los lee del papel.", { lado: "der", vista: "alcancia" })}
    ${mensajesHtml("der")}
    <p class="rotulo-seccion">Fotos de ejemplo</p>
    <div class="miniaturas">${estado.ejemplos.facturas.map((f) => `<button class="miniatura" data-a="foto-ejemplo" data-id="${f.id}"><img src="${rutaFoto(f.archivo)}" alt=""><b>${esc(f.etiqueta)}</b><small>${esc(f.detalle)}</small></button>`).join("")}</div>
    ${SIN_SERVIDOR
      ? `<div class="subir apagada">📷 Subir una foto propia<small>Funciona en la versión local: allí la IA lee la foto que tomes. Aquí puedes probar con las cuatro de ejemplo.</small></div>`
      : `<label class="subir">📷 Subir una foto propia<input type="file" accept="image/png,image/jpeg,image/webp" data-subir></label>`}`,

  lectura: () => {
    const x = estado.lectura;
    const l = x.lectura;
    const r = revisar(x, gastos());
    const aprobadores = aprobadoresNecesarios({ alcancia: estado.alcancia, requiereSegunda: r.requiereSegunda, pide: compradora().id });
    const sirve = l.es_factura && l.total > 0;
    return `
      ${barra("Esto leyó Ojo", "", { lado: "der", vista: "pedir" })}
      <img class="foto" src="${x.imagen}" alt="Foto de la factura">
      ${veredictoHtml(l, r)}
      ${sirve
        ? `<div class="lista-datos">
            <div><small>Cobra</small><b>${esc(l.comercio)}</b></div>
            <div><small>Total</small><b>${plata(l.total, x.moneda || l.moneda)}</b></div>
            ${x.costo ? `<div><small>Sale de la alcancía</small><b>${plata(x.costo, BASE)}</b></div>` : ""}
          </div>
          ${renglonesHtml(l)}
          ${chequeosHtml(r)}
          <button class="boton" data-a="enviar">Pedir aprobación a ${nombres(aprobadores)}</button>`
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
    <div class="marca"><img src="${RUTA_OJO}" alt=""><div><b>Alcancía de la familia</b><small>Prototipo con datos simulados. No es la app oficial de Belo.</small></div></div>
    <ol class="pasos-guia" aria-label="Pasos">${PASOS.map((nombre, i) => `<li class="${i + 1 === paso ? "ahora" : i + 1 < paso ? "hecho" : ""}"><span>${i + 1}</span>${nombre}</li>`).join("")}</ol>
    <div class="mandos">
      <label class="interruptor"><input type="checkbox" data-sin-internet ${estado.sinInternet ? "checked" : ""} ${SIN_SERVIDOR ? "disabled" : ""}> Modo sin internet</label>
      <button class="boton-chico" data-a="reiniciar">Reiniciar</button>
    </div>
    ${SIN_SERVIDOR ? `<p class="en-linea"><b>Versión en línea.</b> Aquí la IA responde con respuestas guardadas. Para verla leer en vivo, corre el proyecto en tu computador: ${REPOSITORIO ? `<a href="${esc(REPOSITORIO)}#readme" target="_blank" rel="noopener">el README</a>` : "el README"} dice cómo. <a href="${RUTA_VIDEO}">Ver el video del pitch</a>.</p>` : ""}`;
}

function quienesHtml() {
  const a = estado.alcancia;
  if (!a) return { izq: `<span class="pestana activa">Quien crea la alcancía</span>`, der: `<span class="pestana">Quien compra y paga</span>` };
  const conPendiente = (m) => gastos().some((g) => g.estado === "espera" && faltanPorAprobar(g).includes(m.id));
  const izq = a.miembros
    .filter(aporta)
    .map((m) => `<button class="pestana ${m.id === estado.verComo ? "activa" : ""}" data-a="ver" data-id="${m.id}">${BANDERA[m.pais] || "👤"} ${esc(m.nombre)}${m.id === a.duenia ? " · administra" : " · aporta"}${conPendiente(m) ? "<i></i>" : ""}</button>`)
    .join("");
  const c = compradora();
  return { izq, der: `<span class="pestana activa">${BANDERA[c.pais] || "👤"} ${esc(c.nombre)} · compra y paga</span>` };
}

function guiaHtml() {
  const a = estado.alcancia;
  const [titulo, texto] = AHORA[pasoActual()];
  return `
    <p class="lema">La plata de la familia llega <b>con destino</b>, y todos ven <b>en qué se fue</b>.</p>
    <span class="rotulo">Prototipo para el reto «Plata sin fronteras» de Belo. No es la app oficial. Personas, negocios y facturas inventados; pagos simulados.</span>
    <div class="ahora-caja"><b>${titulo}</b>${texto}</div>
    <h3>Quién hace qué</h3>
    <div class="reparto">
      <div><b>La IA</b><span>Arma la alcancía con tus palabras y lee la foto de la factura.</span></div>
      <div><b>La app</b><span>Aplica las reglas: propósito, saldo, tope y sumas. Calcula el costo con el precio público de Belo.</span></div>
      <div><b>La persona</b><span>Aprueba o rechaza. La IA nunca mueve plata.</span></div>
    </div>
    ${a ? `<h3>Vista interna · cumplimiento</h3><div class="dato"><small>Actividad esperada</small>${esc(a.actividad)}</div>` : ""}
    <p class="nota">Hoy la alcancía de la billetera es de una sola persona. Aquí cada quien conserva su cuenta y comparte solo una parte, con un propósito.${SIN_SERVIDOR ? "" : ` <a href="/">Ver la demo anterior</a>`}</p>`;
}

function dibujar() {
  el("cinta").innerHTML = cintaHtml();
  const quienes = quienesHtml();
  el("quien-izq").innerHTML = quienes.izq;
  el("quien-der").innerHTML = quienes.der;
  el("pantalla-izq").innerHTML = estado.ocupado.izq ? cargandoHtml(...estado.ocupado.izq) : izquierda[estado.izq]();
  el("pantalla-der").innerHTML = estado.ocupado.der ? cargandoHtml(...estado.ocupado.der) : derecha[estado.der]();
  el("guia").innerHTML = guiaHtml();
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
    return conEspera("izq", ["Ojo está armando la alcancía", "Lee lo que escribiste y anota para qué es la plata…"], async () => {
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
      estado.movimientos.push({ tipo: "aporte", id: `a${++consecutivo}`, quien: id, fecha: new Date().toISOString(), monto, moneda: m.moneda, llega: cambio.recibe, diferenciaPct: cambio.diferenciaPct, precio: { fuente: cambio.fuente, fecha: cambio.fecha } });
    });
  },

  "foto-ejemplo"({ id }) {
    const ejemplo = estado.ejemplos.facturas.find((f) => f.id === id);
    return conEspera("der", ["Ojo está leyendo la factura", "Busca el comercio, los renglones y el total…"], () => leerFactura({ ejemploId: id, vista: rutaFoto(ejemplo.archivo) }));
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
    }
    dibujar();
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
    const archivo = e.target.files[0];
    await conEspera("der", ["Ojo está leyendo la factura", "Busca el comercio, los renglones y el total…"], async () => {
      const vista = await achicar(archivo);
      await leerFactura({ imagen: { tipo: "image/jpeg", datos: vista.split(",")[1] }, vista });
    });
  }
});

async function iniciar() {
  dibujar();
  try {
    estado.ejemplos = await datos.ejemplos();
    precargar();
  } catch (e) {
    estado.error.izq = e.message;
  }
  dibujar();
}

iniciar();
