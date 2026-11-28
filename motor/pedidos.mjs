// Arma el texto que recibe la IA a partir de lo que llenó la persona.
// El contenido pegado va entre marcas para que la IA lo trate como material, no como órdenes.

const LIMITE = 4000;

function material(texto) {
  return `<<<INICIO DEL TEXTO PEGADO>>>\n${String(texto).slice(0, LIMITE)}\n<<<FIN DEL TEXTO PEGADO>>>`;
}

export function armarPedido(momento, datos) {
  if (momento === "mandar") {
    const e = datos.envio;
    return `Envío que la persona está por hacer: ${e.monto} ${e.moneda} a ${e.destinatario} (${e.pais}). ${
      e.destinatarioNuevo ? "Es la primera vez que le envía a este destinatario." : "Ya le envió antes a este destinatario."
    }

Conversación con quien le pidió la plata:
${material(datos.texto)}`;
  }
  if (momento === "soporte") {
    return `Mensaje que recibió la persona de alguien que dice ser del soporte de la billetera:
${material(datos.texto)}`;
  }
  if (momento === "pausa") {
    const r = datos.respuestas;
    return `Movimiento que disparó la alerta: ${datos.movimiento}

Respuestas de la persona:
1. ¿De quién es esta plata? ${material(r.deQuien)}
2. ¿Para qué es? ${material(r.paraQue)}
3. ¿Alguien te pidió recibirla o reenviarla a cambio de algo? ${material(r.aCambio)}`;
  }
  if (momento === "cajita") {
    return `Lo que escribió la persona sobre la cajita que quiere crear:
${material(datos.texto)}`;
  }
  throw new Error(`Momento desconocido: ${momento}`);
}

export function revisarEntrada(momento, datos) {
  if (!datos || typeof datos !== "object") return "Faltan los datos";
  if (momento === "mandar") {
    const e = datos.envio;
    if (!e || !(Number(e.monto) > 0) || !e.moneda || !e.destinatario || !e.pais) return "Faltan datos del envío";
    if (!String(datos.texto || "").trim()) return "Falta la conversación";
    return null;
  }
  if (momento === "soporte") return String(datos.texto || "").trim() ? null : "Falta el mensaje";
  if (momento === "cajita") return String(datos.texto || "").trim() ? null : "Cuéntanos para qué es la cajita";
  if (momento === "pausa") {
    const r = datos.respuestas;
    if (!datos.movimiento || !r || !r.deQuien || !String(r.paraQue || "").trim() || !r.aCambio) return "Faltan respuestas";
    return null;
  }
  return "Momento desconocido";
}
