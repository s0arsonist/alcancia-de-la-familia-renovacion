// La forma de cada respuesta de la IA. El servidor la valida antes de mostrarla.

const senales = {
  type: "array",
  maxItems: 4,
  items: {
    type: "object",
    properties: {
      cita: { type: "string", description: "Frase exacta copiada del texto que pegó la persona, de máximo 90 caracteres." },
      por_que: { type: "string", description: "Por qué esa frase es una señal, en una oración simple." },
    },
    required: ["cita", "por_que"],
  },
};

export const revision = {
  type: "object",
  properties: {
    nivel: { type: "string", enum: ["verde", "amarillo", "rojo"] },
    tipo: {
      type: "string",
      enum: [
        "familiar_en_apuros",
        "falso_soporte",
        "pago_por_adelantado",
        "inversion_falsa",
        "premio_o_sorteo",
        "romance",
        "cuenta_mula",
        "normal",
        "otro",
      ],
    },
    titulo: { type: "string", description: "Máximo 70 caracteres." },
    explicacion: { type: "string", description: "Dos frases cortas, sin tecnicismos." },
    senales,
    que_hacer: { type: "array", minItems: 1, maxItems: 3, items: { type: "string" } },
  },
  required: ["nivel", "tipo", "titulo", "explicacion", "senales", "que_hacer"],
};

export const pausa = {
  type: "object",
  properties: {
    decision_sugerida: { type: "string", enum: ["liberar", "pedir_documento", "revisar_persona"] },
    riesgo: { type: "string", enum: ["bajo", "medio", "alto"] },
    posible_estafa_o_mula: { type: "boolean" },
    mensaje_para_persona: { type: "string", description: "Lo que ve la persona: qué pasa con su plata, en dos frases simples." },
    documento_pedido: { type: "string", description: "Un solo documento concreto, o cadena vacía si no hace falta." },
    plazo: { type: "string", description: "Cuánto tarda, por ejemplo «en minutos» o «hasta 24 horas»." },
    resumen_para_analista: { type: "string", description: "Tres frases para el analista de cumplimiento." },
    senales,
  },
  required: [
    "decision_sugerida",
    "riesgo",
    "posible_estafa_o_mula",
    "mensaje_para_persona",
    "documento_pedido",
    "plazo",
    "resumen_para_analista",
    "senales",
  ],
};
