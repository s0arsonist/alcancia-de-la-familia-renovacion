// Las pantallas de la billetera tal como son hoy, escritas como datos.
// Salen del recorrido de la app real (notas/app-belo.md). Lo nuevo de Ojo lleva `nuevo: true`.
// Cada fila abre otra pantalla (`ir`) o una hoja (`hoja`); sin ninguna de las dos, abre el aviso «sigue igual que hoy».

export const PANTALLAS = {
  recargar: {
    titulo: "Recargar",
    sub: "¿Qué quieres recargar?",
    grupos: [
      {
        filas: [
          { bandera: "🇨🇴", titulo: "Pesos", pastilla: "14,21 %", ir: "recargar-pesos" },
          { bandera: "🇺🇸", titulo: "Dólares", ir: "recargar-dolares" },
          { bandera: "🇧🇷", titulo: "Reales (Pix)", pastilla: "17,30 %", ir: "recargar-reales" },
          { bandera: "🇪🇺", titulo: "Euros", ir: "recargar-euros" },
          { bandera: "🌎", titulo: "Otras monedas", ir: "otras-monedas" },
        ],
      },
      { rotulo: "De plataformas digitales", tarjetas: [{ titulo: "Airtm", hoja: "airtm" }, { titulo: "Payoneer", hoja: "payoneer" }] },
      { rotulo: "Stablecoins", filas: [{ bandera: "💵", titulo: "USD₮", detalle: "Tether USD", pastilla: "10 %" }] },
    ],
  },

  "recargar-pesos": {
    titulo: "Recargar pesos 🇨🇴",
    sub: "Se acreditarán COLt en tu wallet",
    atras: "recargar",
    metodos: [
      { icono: "tag", titulo: "Por $tag", detalle: "Gratis entre usuarios de la billetera", destacado: "Más conveniente ⭐", ir: "tag" },
      { icono: "enlace", titulo: "Link de pago", detalle: "A través de PSE, Bancolombia, Daviplata o Bre-B", chips: ["🔥 Sin comisión", "🕒 Inmediata"], ir: "link-de-pago" },
      { icono: "caja", titulo: "Blockchain", detalle: "COLt por red", chips: ["🔥 Sin comisión", "🕒 Desde 1 minuto"] },
    ],
  },

  "recargar-dolares": {
    titulo: "Recargar dólares 🇺🇸",
    sub: "Se acreditarán USDC o USD₮ en tu cuenta",
    atras: "recargar",
    metodos: [
      { icono: "mundo", titulo: "FedNow", detalle: "Desde cuenta bancaria propia, de terceros o plataformas digitales", destacado: "Recomendado ⭐", chips: ["💸 Comisión: 3 USDC", "🕒 Inmediata"] },
      { icono: "mundo", titulo: "ACH", detalle: "Desde cuenta bancaria propia, de terceros o plataformas digitales", chips: ["💸 Comisión: 3 USDC", "🕒 2-4 días hábiles"] },
      { icono: "mundo", titulo: "Wire", detalle: "Desde una cuenta bancaria propia o de terceros", chips: ["💸 Comisión: 20 USDC", "🕒 2-4 días hábiles"] },
      { icono: "enlace", titulo: "Solicitar plata desde EE. UU.", detalle: "Crea un link de pago y recibe plata de usuarios de Cash App", chips: ["🔥 Sin comisión", "🕒 Inmediata"] },
    ],
  },

  "recargar-reales": {
    titulo: "Recargar reales 🇧🇷",
    sub: "Se acreditarán BRAt en tu wallet",
    atras: "recargar",
    metodos: [
      { icono: "tag", titulo: "Por $tag", detalle: "Gratis entre usuarios de la billetera", destacado: "Más conveniente ⭐", ir: "tag" },
      { icono: "pix", titulo: "Vía Pix", detalle: "Vía Pix", chips: ["💸 Comisión: 0 %", "🕒 Inmediata"] },
      { icono: "caja", titulo: "Blockchain", detalle: "BRAt por red", chips: ["🔥 Sin comisión", "🕒 Desde 1 minuto"] },
    ],
  },

  "recargar-euros": {
    titulo: "Recargar euros 🇪🇺",
    sub: "¿Cómo quieres recargarlos?",
    atras: "recargar",
    metodos: [{ icono: "mundo", titulo: "Del exterior (SEPA)", detalle: "Desde cuenta bancaria propia o cuenta de empresa", chips: ["💸 Comisión: 3 USDC", "🕒 1 - 2 días hábiles"] }],
  },

  "otras-monedas": {
    titulo: "Otras monedas",
    atras: "recargar",
    grupos: [
      {
        rotulo: "Latinoamérica",
        filas: [
          { bandera: "🇲🇽", titulo: "Pesos mexicanos", detalle: "MEXt", pastilla: "4,50 %" },
          { bandera: "🇨🇱", titulo: "Pesos chilenos", detalle: "CHLt", pastilla: "2,50 %" },
          { bandera: "🇧🇴", titulo: "Bolivianos", detalle: "BOLt", pastilla: "2,50 %" },
          { bandera: "🇦🇷", titulo: "Pesos argentinos", detalle: "ARGt" },
          { bandera: "🇵🇪", titulo: "Soles peruanos", detalle: "PERt", pastilla: "2,50 %" },
        ],
      },
    ],
    pie: "¿Buscas otras monedas?",
  },

  "link-de-pago": {
    titulo: "Link de pago",
    sub: "Recarga tus activos al instante, para lo que necesites",
    atras: "recargar-pesos",
    grupos: [
      {
        filas: [
          { bandera: "🔗", titulo: "Enlaces de un solo uso", detalle: "Crea múltiples enlaces o de a uno por vez", sinFlecha: true },
          { bandera: "💵", titulo: "Acreditación inmediata", detalle: "Recibe transferencias desde tus propias cuentas o de terceros", sinFlecha: true },
          { bandera: "💰", titulo: "Plata lista para usar", detalle: "Tus activos digitales están disponibles para usar cuando los necesites", sinFlecha: true },
        ],
      },
    ],
    boton: { texto: "¡Quiero comenzar!" },
    pie: "¿Cómo funciona?",
  },

  monedas: {
    titulo: "Todas las monedas",
    atras: "fondos",
    grupos: [
      {
        filas: [
          { bandera: "🇨🇴", titulo: "Pesos", detalle: "COLt", pastilla: "14,21 %" },
          { bandera: "💵", titulo: "USD₮", detalle: "Tether USD", pastilla: "10 %" },
          { bandera: "🪙", titulo: "USDC", detalle: "USD Coin", pastilla: "2,32 %" },
          { bandera: "🇦🇷", titulo: "Pesos argentinos", detalle: "ARGt", pastilla: "19 %" },
          { bandera: "🇧🇷", titulo: "Reales", detalle: "BRAt", pastilla: "17,30 %" },
          { bandera: "🇲🇽", titulo: "Pesos mexicanos", detalle: "MEXt", pastilla: "4,50 %" },
        ],
      },
    ],
  },

  "ayuda-cuenta": {
    titulo: "Tu cuenta 👥",
    atras: "ayuda",
    grupos: [
      {
        filas: [
          { titulo: "Límites de operación", hoja: "articulo" },
          { titulo: "¿Qué es y para qué sirve tu $tag?", hoja: "articulo" },
          { titulo: "¿Cómo cambiar mi $tag?", hoja: "articulo" },
          { titulo: "¿Cómo pausar mi cuenta?", hoja: "pausar" },
        ],
      },
    ],
    pie: "Contacta a soporte",
  },

  "ayuda-dolares": {
    titulo: "¿Cómo recibir dólares? 🇺🇸",
    atras: "ayuda",
    grupos: [
      {
        filas: [
          { titulo: "Cómo recibir dólares del exterior", hoja: "articulo" },
          { titulo: "Cómo recibir dólares de una cuenta bancaria en Argentina", hoja: "articulo" },
          { titulo: "Tu cuenta en dólares", hoja: "articulo" },
          { titulo: "Cómo retirar saldo de PayPal", hoja: "articulo" },
        ],
      },
    ],
    pie: "Contacta a soporte",
  },

  ajustes: {
    titulo: "Ajustes de la aplicación",
    atras: "perfil",
    grupos: [
      {
        filas: [
          { titulo: "Idioma", valor: "Español" },
          { titulo: "Notificaciones" },
          { titulo: "Permisos" },
          { titulo: "Moneda local", valor: "COL Token" },
          { titulo: "Tema", valor: "Predeterminado" },
        ],
      },
    ],
  },
};

// El menú «Más», con sus cuatro secciones.
export const MAS = [
  {
    rotulo: "Atajos",
    items: [
      { emoji: "🎁", nombre: "Otras Gift Cards" },
      { emoji: "💱", nombre: "Intercambiar monedas" },
      { emoji: "💠", nombre: "Pagar con Pix" },
      { emoji: "🔳", nombre: "Pagar en LATAM", hoja: "qr" },
    ],
  },
  {
    rotulo: "Usar fondos",
    items: [
      { emoji: "🗓️", nombre: "Compra automática" },
      { emoji: "🪙", nombre: "Monedas de pago" },
      { emoji: "💜", nombre: "Pagos" },
      { emoji: "₿", nombre: "Recargar BTC" },
      { emoji: "💳", nombre: "Tarjeta global", ir: "tarjetas" },
      { emoji: "🐷", nombre: "Mis alcancías", ir: "alcancias" },
      { emoji: "🛍️", nombre: "Beneficios" },
      { emoji: "🏨", nombre: "Hospedajes 60% OFF" },
      { emoji: "✈️", nombre: "Viajes", insignia: "Nuevo" },
    ],
  },
  {
    rotulo: "Recargar fondos",
    items: [
      { emoji: "🌈", nombre: "Retirar de Payoneer", hoja: "payoneer" },
      { emoji: "💵", nombre: "Recargar USDT" },
      { emoji: "🇨🇴", nombre: "Recargar pesos", ir: "recargar-pesos" },
    ],
  },
  {
    rotulo: "Cruza fronteras",
    items: [
      { emoji: "🌎", nombre: "Enviar al exterior", ir: "mandar" },
      { emoji: "🇪🇺", nombre: "Enviar euros", ir: "mandar" },
      { emoji: "🇻🇪", nombre: "Enviar a Venezuela", ir: "mandar" },
      { emoji: "🪙", nombre: "Enviar cripto" },
    ],
  },
];

export const PRIMEROS_PASOS = [
  { icono: "recargar", titulo: "Recarga pesos", detalle: "A través de PSE, Bancolombia, Daviplata o Bre-B", ir: "recargar-pesos" },
  { icono: "crecer", titulo: "Haz crecer tu plata", detalle: "Actívala una vez y puede crecer sola", hoja: "rendimientos" },
  { icono: "banco", titulo: "Abre la cuenta en USD", detalle: "Recibe tus ingresos en dólares", ir: "recargar-dolares" },
  { icono: "tarjeta", titulo: "Pide tu tarjeta global", detalle: "Compra en comercios de todo el mundo", ir: "tarjetas" },
  { icono: "transferir", titulo: "Envía plata", detalle: "Puedes enviar a más de 50 países", ir: "mandar" },
];

export const TIPOS_DE_ALCANCIA = [
  { emoji: "🌴", nombre: "Viajes" },
  { emoji: "🏠", nombre: "Gastos" },
  { emoji: "🚗", nombre: "Auto" },
  { emoji: "💰", nombre: "Ahorro" },
  { emoji: "📚", nombre: "Estudios" },
  { emoji: "🎯", nombre: "Personalizado" },
];
