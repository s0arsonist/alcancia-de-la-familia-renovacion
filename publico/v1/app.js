// Pantallas de la demo. Todo el estado vive en `estado` y cada cambio vuelve a dibujar.

const pantalla = document.getElementById("pantalla");
const panel = document.getElementById("panel");

const ENVIO_VACIO = { monto: "", moneda: "USD", destinatario: "", pais: "", destinatarioNuevo: true };
const PREGUNTAS = {
  deQuien: { texto: "¿De quién es esta plata?", opciones: ["Mía", "De familiares", "De clientes", "Otro"] },
  paraQue: { texto: "¿Para qué es? Cuéntalo con tus palabras." },
  aCambio: { texto: "¿Alguien te pidió recibirla o reenviarla a cambio de algo?", opciones: ["No", "Sí"] },
};

const estado = {
  pantalla: "inicio",
  ejemplos: [],
  sinInternet: false,
  mandar: { envio: { ...ENVIO_VACIO }, texto: "", ejemploId: null },
  soporte: { texto: "", ejemploId: null },
  pausa: { ejemploId: null, movimiento: "", respuestas: { deQuien: "", paraQue: "", aCambio: "" } },
  resultado: null,
  decision: null,
  error: null,
};

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ejemplosDe = (momento) => estado.ejemplos.filter((e) => e.momento === momento);
const NIVEL = { verde: "Parece normal", amarillo: "Conviene verificar", rojo: "Huele a estafa" };
const NIVEL_SOPORTE = { verde: "Parece oficial", amarillo: "No es seguro", rojo: "Es falso" };

function ir(nombre) {
  estado.pantalla = nombre;
  estado.error = null;
  dibujar();
  pantalla.scrollTop = 0;
}

async function revisar(momento, datos, ejemploId) {
  ir("revisando");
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
    ir(momento === "pausa" ? "pausa-preguntas" : momento);
    estado.error = e.message;
    dibujar();
  }
}

// ---------- Pantallas del teléfono ----------

const barra = (titulo, atras = "inicio") => `
  <div class="barra">
    <button class="volver" data-ir="${atras}" aria-label="Volver">←</button>
    <h1>${titulo}</h1>
    <img class="logo" src="ojo.svg" alt="">
  </div>`;

const errorHtml = () => (estado.error ? `<div class="error" role="alert">${esc(estado.error)}</div>` : "");

const vistas = {
  inicio: () => `
    <div class="barra"><h1>Hola, Ana</h1><img class="logo" src="ojo.svg" alt="Ojo"></div>
    <div class="saldo"><small>Saldo disponible</small><strong>USD 1.240,50</strong></div>
    <div class="acciones">
      <button class="accion" data-ir="mandar"><span>↗</span>Enviar</button>
      <button class="accion" data-ir="pausa-aviso"><span>↙</span>Cobrar</button>
      <button class="accion" data-ir="soporte"><span>🛡</span>¿Es real?</button>
    </div>
    <h2>Movimientos</h2>
    <button class="mov" data-ir="pausa-aviso">
      <div><b>4 transferencias de familiares</b><small>Hoy · USD 620</small></div>
      <span class="etiqueta revision">Te preguntamos algo</span>
    </button>
    <div class="mov"><div><b>Supermercado El Sol</b><small>Ayer</small></div><b>− ARS 18.400</b></div>
    <div class="mov"><div><b>Cobro de Lucía P.</b><small>Lunes</small></div><b>+ USD 80</b></div>
    <p class="fuente">Billetera de ejemplo con datos simulados</p>`,

  mandar: () => {
    const { envio, texto, ejemploId } = estado.mandar;
    return `
    ${barra("Enviar plata")}
    ${errorHtml()}
    <div class="chips" aria-label="Ejemplos">${ejemplosDe("mandar").map((e) => `<button class="chip ${e.id === ejemploId ? "activo" : ""}" data-ejemplo-mandar="${e.id}">${esc(e.etiqueta)}</button>`).join("")}</div>
    <div class="fila">
      <label class="campo"><span>Monto</span><input inputmode="decimal" data-envio="monto" value="${esc(envio.monto)}" placeholder="0"></label>
      <label class="campo"><span>Moneda</span><select data-envio="moneda">${["USD", "ARS", "BRL", "COP", "MXN"].map((m) => `<option ${m === envio.moneda ? "selected" : ""}>${m}</option>`).join("")}</select></label>
    </div>
    <label class="campo"><span>Para</span><input data-envio="destinatario" value="${esc(envio.destinatario)}" placeholder="Nombre o alias"></label>
    <label class="campo"><span>País</span><input data-envio="pais" value="${esc(envio.pais)}" placeholder="País de destino"></label>
    <label class="check"><input type="checkbox" data-envio="destinatarioNuevo" ${envio.destinatarioNuevo ? "checked" : ""}> Es la primera vez que le envío</label>
    <div class="ojo-cinta"><img src="ojo.svg" alt=""><div><b>¿Alguien te pidió esta plata por mensaje?</b><br>Pega la conversación y Ojo la revisa. Si no pegas nada, el envío sigue sin pasos extra.</div></div>
    <label class="campo"><span>Conversación (opcional)</span><textarea data-mandar-texto placeholder="Pega aquí el chat de WhatsApp, Instagram o Marketplace">${esc(texto)}</textarea></label>
    <button class="boton" data-accion="mandar">${texto.trim() ? "Revisar con Ojo y continuar" : "Continuar"}</button>`;
  },

  revisando: () => `
    <div class="cargando"><img src="ojo.svg" alt=""><h3>Ojo está leyendo</h3><p>Buscando señales de estafa, sin guardar nada…</p></div>`,

  "resultado-mandar": () => {
    const { respuesta: r } = estado.resultado;
    const { envio } = estado.mandar;
    return `
    ${barra("Antes de mandar", "mandar")}
    <div class="resultado ${r.nivel}">
      <span class="semaforo"><i></i>${NIVEL[r.nivel]}</span>
      <h3>${esc(r.titulo)}</h3>
      <p>${esc(r.explicacion)}</p>
    </div>
    ${senalesHtml(r)}
    <h2>Qué puedes hacer</h2>
    <ol class="pasos">${r.que_hacer.map((p) => `<li>${esc(p)}</li>`).join("")}</ol>
    ${r.nivel === "verde"
      ? `<button class="boton" data-accion="enviar">Enviar ${esc(envio.monto)} ${esc(envio.moneda)}</button>`
      : `<div class="botones"><button class="boton secundario" data-accion="cancelar">No enviar</button><button class="boton peligro" data-accion="enviar">Enviar igual</button></div>`}
    ${fuenteHtml()}`;
  },

  enviado: () => {
    const { envio } = estado.mandar;
    return `<div class="listo"><div class="icono">✅</div><h3>Enviaste ${esc(envio.monto)} ${esc(envio.moneda)}</h3><p>A ${esc(envio.destinatario)} (${esc(envio.pais)}). Tú decidiste: Ojo solo te avisó lo que vio.</p><button class="boton" data-ir="inicio">Volver al inicio</button></div>`;
  },

  cancelado: () => `<div class="listo"><div class="icono">🛡</div><h3>No se envió nada</h3><p>Bien hecho. Verifica por otro medio y vuelve cuando estés segura. Si ya habías mandado algo, escribe al chat de ayuda de la app.</p><button class="boton" data-ir="inicio">Volver al inicio</button></div>`,

  soporte: () => `
    ${barra("¿Es real este mensaje?")}
    ${errorHtml()}
    <div class="ojo-cinta"><img src="ojo.svg" alt=""><div>¿Te escribieron diciendo que son de la billetera? Pega el mensaje y Ojo te dice si es oficial.</div></div>
    <div class="chips">${ejemplosDe("soporte").map((e) => `<button class="chip ${e.id === estado.soporte.ejemploId ? "activo" : ""}" data-ejemplo-soporte="${e.id}">${esc(e.etiqueta)}</button>`).join("")}</div>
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
    ${barra("Te preguntamos algo")}
    <div class="aviso">
      <h3>Antes de pausar, preguntamos</h3>
      <p>Un movimiento salió de lo habitual. En vez de congelar tu cuenta, te hacemos 3 preguntas. Tardas 2 minutos.</p>
    </div>
    <div class="aviso"><b>Solo este movimiento queda en espera.</b> El resto de tu plata y tu tarjeta siguen funcionando.</div>
    <h2>¿Qué movimiento?</h2>
    <div class="chips">${ejemplosDe("pausa").map((e) => `<button class="chip ${e.id === estado.pausa.ejemploId ? "activo" : ""}" data-ejemplo-pausa="${e.id}">${esc(e.etiqueta)}</button>`).join("")}</div>
    ${estado.pausa.movimiento ? `<div class="aviso">${esc(estado.pausa.movimiento)}</div>` : `<p class="ayuda">Elige un caso de ejemplo.</p>`}
    <button class="boton" data-ir="pausa-preguntas" ${estado.pausa.movimiento ? "" : "disabled"}>Responder 3 preguntas</button>`,

  "pausa-preguntas": () => {
    const r = estado.pausa.respuestas;
    const opciones = (clave) => PREGUNTAS[clave].opciones.map((o) => `<button class="chip ${r[clave] === o ? "activo" : ""}" data-respuesta="${clave}" data-valor="${o}">${o}</button>`).join("");
    const completo = r.deQuien && r.paraQue.trim() && r.aCambio;
    return `
    ${barra("3 preguntas", "pausa-aviso")}
    ${errorHtml()}
    <p class="campo"><b>1. ${PREGUNTAS.deQuien.texto}</b></p><div class="chips">${opciones("deQuien")}</div>
    <label class="campo"><span>2. ${PREGUNTAS.paraQue.texto}</span><textarea data-para-que placeholder="Por ejemplo: es plata de mis hermanos para mi mamá">${esc(r.paraQue)}</textarea></label>
    <p class="campo"><b>3. ${PREGUNTAS.aCambio.texto}</b></p><div class="chips">${opciones("aCambio")}</div>
    <button class="boton" data-accion="pausa" ${completo ? "" : "disabled"}>Enviar respuestas</button>`;
  },

  "resultado-pausa": () => {
    const { respuesta: r } = estado.resultado;
    const d = estado.decision;
    if (d === "liberar") return `<div class="listo"><div class="icono">✅</div><h3>Tu plata está liberada</h3><p>Una persona del equipo revisó tus respuestas. Ya puedes usarla. Gracias por contarnos.</p><button class="boton" data-ir="inicio">Volver al inicio</button></div>`;
    const titulo = { liberar: "Gracias, ya casi está", pedir_documento: "Falta una sola cosa", revisar_persona: "Lo revisa una persona" }[r.decision_sugerida];
    return `
    ${barra("Tu movimiento", "inicio")}
    <div class="resultado ${r.riesgo === "alto" ? "rojo" : r.decision_sugerida === "liberar" ? "verde" : "amarillo"}">
      <span class="semaforo"><i></i>${esc(r.plazo)}</span>
      <h3>${titulo}</h3>
      <p>${esc(r.mensaje_para_persona)}</p>
    </div>
    ${d === "pedir_documento" || (!d && r.documento_pedido) ? `<div class="aviso"><b>Lo que necesitamos</b><br>${esc(r.documento_pedido || "Un comprobante simple del origen de la plata.")}</div><button class="boton secundario">Subir captura o foto</button>` : ""}
    ${d === "revisar_persona" ? `<div class="aviso">Una persona del equipo te va a escribir por el chat de ayuda de la app. Nadie te va a contactar por WhatsApp ni redes.</div>` : ""}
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

// ---------- Panel derecho ----------

function panelHtml() {
  if (estado.pantalla === "resultado-pausa") return analistaHtml();
  return `
    <div class="marca"><img src="ojo.svg" alt=""><h1>Ojo</h1></div>
    <p class="lema">Seguridad que <b>pregunta</b> antes de bloquear y antes de mandar.</p>
    <button class="momento" data-ir="mandar"><span class="n">1</span><span><b>Antes de mandar</b><small>Pegas el chat de quien te pidió plata y Ojo te dice si huele a estafa. Si el envío es normal, pasa sin pasos extra.</small></span></button>
    <button class="momento" data-ir="pausa-aviso"><span class="n">2</span><span><b>Antes de pausar</b><small>Si un movimiento sale de lo habitual, Ojo hace 3 preguntas en vez de congelar la cuenta, y le arma al analista un resumen para decidir.</small></span></button>
    <button class="momento" data-ir="soporte"><span class="n">3</span><span><b>¿Es real este mensaje?</b><small>Pegas el mensaje del supuesto soporte y Ojo te dice si es falso. Los estafadores aparecen justo cuando una cuenta está pausada.</small></span></button>
    <label class="interruptor"><input type="checkbox" data-sin-internet ${estado.sinInternet ? "checked" : ""}> Modo sin internet (usa respuestas guardadas de los ejemplos)</label>
    <p class="nota">Prototipo para el reto «Plata sin fronteras» de Belo (Hackathon 30X). Todos los datos son simulados. La IA nunca mueve plata: informa, y decide una persona.</p>`;
}

function analistaHtml() {
  const { respuesta: r } = estado.resultado;
  const texto = { liberar: "Liberar", pedir_documento: "Pedir un documento", revisar_persona: "Revisión humana" };
  const d = estado.decision;
  return `
    <div class="analista">
      <h2>Vista del analista de cumplimiento</h2>
      <div class="titulo"><h3>Movimiento en revisión</h3><span class="riesgo ${r.riesgo}">Riesgo ${r.riesgo}</span></div>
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
  pantalla.innerHTML = vistas[estado.pantalla]();
  panel.innerHTML = panelHtml();
}

// ---------- Eventos ----------

document.addEventListener("click", (ev) => {
  const el = ev.target.closest("button");
  if (!el) return;
  const d = el.dataset;
  if (d.ir) return ir(d.ir);

  if (d.ejemploMandar) {
    const e = estado.ejemplos.find((x) => x.id === d.ejemploMandar);
    estado.mandar = { envio: { ...e.envio, monto: String(e.envio.monto) }, texto: e.texto, ejemploId: e.id };
    return dibujar();
  }
  if (d.ejemploSoporte) {
    const e = estado.ejemplos.find((x) => x.id === d.ejemploSoporte);
    estado.soporte = { texto: e.texto, ejemploId: e.id };
    return dibujar();
  }
  if (d.ejemploPausa) {
    const e = estado.ejemplos.find((x) => x.id === d.ejemploPausa);
    estado.pausa = { ejemploId: e.id, movimiento: e.movimiento, respuestas: { ...e.respuestas } };
    return dibujar();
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
    if (!(Number(envio.monto) > 0) || !envio.destinatario.trim() || !envio.pais.trim()) {
      estado.error = "Completa el monto, a quién y el país.";
      return dibujar();
    }
    if (!texto.trim()) return ir("enviado");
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
  } else if ("mandarTexto" in d) {
    estado.mandar.texto = el.value;
    estado.mandar.ejemploId = null;
    const boton = pantalla.querySelector('[data-accion="mandar"]');
    if (boton) boton.textContent = el.value.trim() ? "Revisar con Ojo y continuar" : "Continuar";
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

estado.ejemplos = await (await fetch("/api/ejemplos")).json();
dibujar();
