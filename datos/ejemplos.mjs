// Casos de la demo. Todo es inventado: personas, cuentas, números y montos.

export const ejemplos = [
  {
    id: "hijo-numero-nuevo",
    momento: "mandar",
    etiqueta: "Hijo con número nuevo",
    envio: { monto: 300, moneda: "USD", destinatario: "Carlos M.", pais: "Colombia", destinatarioNuevo: true },
    texto: `[18:42] +57 312 555 0192: Hola ma, soy Andrés. Se me cayó el celular al agua, este es mi número nuevo, guárdalo
[18:43] Yo: Ay mijo, ¿estás bien?
[18:44] +57 312 555 0192: Sí, pero estoy en un lío. Tengo que pagar hoy la cuota de la universidad y mi tarjeta quedó bloqueada. ¿Me puedes mandar 300 dólares? Te los devuelvo el lunes
[18:44] +57 312 555 0192: Mándalos a esta cuenta, es de un amigo porque la mía no sirve: Carlos M.
[18:45] Yo: ¿Y por qué no me llamas?
[18:45] +57 312 555 0192: No puedo hablar, estoy en clase. Porfa rápido que cierran a las 7. Y no le digas a papá que se pone bravo`,
  },
  {
    id: "alquiler-florianopolis",
    momento: "mandar",
    etiqueta: "Alquiler en Brasil",
    envio: { monto: 660, moneda: "BRL", destinatario: "Renata S. (Pix)", pais: "Brasil", destinatarioNuevo: true },
    texto: `[Marketplace] Departamento a 2 cuadras del mar en Florianópolis, enero, 4 personas, R$ 2.200 la quincena
Yo: Hola! Sigue disponible del 3 al 17 de enero?
Renata: Hola! Sí, está libre esas fechas
Renata: Para reservarlo pido una seña del 30%, R$ 660 por Pix a mi nombre, Renata S. El resto lo pagás al llegar
Yo: Puedo verlo por videollamada antes?
Renata: Hoy no llego, mañana a la tarde te hago una videollamada desde el depto
Yo: Dale. Y si señamos hoy nos lo guardás?
Renata: Sí, con la seña queda reservado. Si no, lo sigo ofreciendo`,
  },
  {
    id: "medicinas-abuela",
    momento: "mandar",
    etiqueta: "Medicinas de la abuela",
    envio: { monto: 95, moneda: "USD", destinatario: "Daniela R.", pais: "Venezuela", destinatarioNuevo: false },
    texto: `[09:10] Daniela: Hola tía, buen día. Ya compré las medicinas de la abuela, fueron 95 dólares con la del azúcar
[09:10] Daniela: Te paso la foto de la factura de la farmacia
[09:12] Yo: Gracias mija, ¿cómo sigue?
[09:13] Daniela: Mejor, ya come bien. Cuando puedas me lo mandas a la cuenta de siempre, como el mes pasado
[09:13] Yo: Dale, ahora te lo paso`,
  },
  {
    id: "llamada-falso-nieto",
    momento: "mandar",
    etiqueta: "Primer envío, sin chat",
    envio: { monto: 300, moneda: "USD", destinatario: "Carlos M.", pais: "Colombia", destinatarioNuevo: true },
    texto: "",
    relato: "Me llamó un muchacho llorando, dijo que era mi nieto y que tuvo un accidente con el carro. Después se puso un abogado y me pidió 300 dólares para que no lo dejen detenido. Me dijo que lo mande ya a la cuenta de un tal Carlos M. y que no le cuente a nadie de la familia.",
  },
  {
    id: "whatsapp-seguridad",
    momento: "soporte",
    etiqueta: "WhatsApp de «Seguridad»",
    texto: `WhatsApp, +54 9 11 5555 0148 (foto de perfil con el logo de la billetera)
«Hola, le escribe el área de Seguridad de su billetera. Detectamos un ingreso desde un celular desconocido y su cuenta será bloqueada en 30 minutos. Para evitarlo, envíenos el código de 6 dígitos que le acaba de llegar por SMS. No lo comparta con nadie más.»`,
  },
  {
    id: "instagram-asesora",
    momento: "soporte",
    etiqueta: "Instagram de una «asesora»",
    texto: `Mensaje directo de Instagram, cuenta @ayuda.billetera.oficial_ (verificada con un emoji ✅ en el nombre)
«Hola! Vimos tu comentario sobre tu cuenta pausada 😔 Soy asesora certificada y puedo destrabarla hoy mismo. Solo tenés que transferir USD 25 de "verificación de fondos" a la cuenta que te paso, y se te devuelven apenas se libera. Tenemos cupos limitados hoy.»`,
  },
  {
    id: "chat-oficial",
    momento: "soporte",
    etiqueta: "Chat de ayuda de la app",
    texto: `Chat de ayuda dentro de la app
«Hola Ana, soy Lucía, del equipo de ayuda. Ya revisamos tu cobro y está liberado, no tenés que hacer nada más. Te recuerdo que nunca te vamos a pedir códigos, claves ni transferencias por ningún canal.»`,
  },
  {
    id: "cajita-mama",
    momento: "cajita",
    etiqueta: "Hermanos en 3 países",
    texto: "Somos cuatro hermanos: yo vivo en Bogotá, Luis en Santiago de Chile y Mari en Miami. Queremos juntar 600 dólares cada mes para el tratamiento de mi mamá. Mi hermana Yoli es la que la cuida en Maracaibo y recibe la plata allá.",
  },
  {
    id: "cajita-natillera",
    momento: "cajita",
    etiqueta: "Natillera del trabajo",
    texto: "En la obra, aquí en Medellín, somos 6 compañeros y queremos hacer una natillera. Cada uno pone 50 mil pesos colombianos cada quincena y en diciembre repartimos por partes iguales. Ninguno tiene cuenta de banco, por eso la queremos hacer aquí.",
  },
  {
    id: "hermanos-mama",
    momento: "pausa",
    etiqueta: "Plata de hermanos para mamá",
    movimiento: "Recibió 4 transferencias en un día de 4 personas distintas (USD 150, 160, 150 y 160; total USD 620) y quiere enviar USD 600 a una cuenta en Venezuela.",
    respuestas: {
      deQuien: "De familiares",
      paraQue: "Somos cuatro hermanos y cada mes juntamos para el tratamiento de mi mamá en Maracaibo. Yo lo junto y se lo mando a mi hermana que la cuida.",
      aCambio: "No",
    },
  },
  {
    id: "trabajo-telegram",
    momento: "pausa",
    etiqueta: "«Trabajo» de Telegram",
    movimiento: "Recibió 6 transferencias en 2 horas de 6 personas que nunca le enviaron antes (total ARS 1.800.000) y quiere pasar todo a una billetera de cripto externa.",
    respuestas: {
      deQuien: "Otro",
      paraQue: "Conseguí un trabajo por Telegram: me depositan plata de clientes y yo la paso a una cuenta de cripto que me dan. Me quedo con el 5%. Me dijeron que si me preguntan diga que es plata mía.",
      aCambio: "Sí",
    },
  },
  {
    id: "disenadora-pix",
    momento: "pausa",
    etiqueta: "Cobro de un cliente en Brasil",
    movimiento: "Primer cobro por Pix de la cuenta: R$ 9.500 de una empresa de Porto Alegre. La cuenta se abrió hace 6 días y nunca había recibido plata.",
    respuestas: {
      deQuien: "De clientes",
      paraQue: "Soy diseñadora independiente. Le hice el logo y el menú a una panadería de Porto Alegre y me pagó por Pix.",
      aCambio: "No",
    },
  },
];
