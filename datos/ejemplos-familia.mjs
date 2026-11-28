// Datos de ejemplo de la alcancía de la familia. Todo es inventado: personas, ingresos, negocios y facturas.

export const ejemplosFamilia = {
  crear: {
    id: "familia-casa-mama",
    etiqueta: "La casa de mamá",
    texto:
      "Soy Laura y vivo en Estados Unidos. Con mi hermano Andrés, que vive en Chile, queremos arreglar el techo y la cocina de la casa de mi mamá en Pereira, Colombia, antes de Navidad. Necesitamos juntar unos 1.200 dólares. Aportamos Andrés y yo. Mi mamá, Rosa, compra los materiales y le paga al maestro de obra.",
  },
  // Ingreso mensual de ejemplo según el país, en la moneda de ese país. Cada quien lo puede cambiar.
  ingresos: { "Estados Unidos": 3200, Chile: 1100000, Colombia: 2000000, Argentina: 1300000, Brasil: 4200, México: 16000, Perú: 2600, Bolivia: 4800 },
  facturas: [
    { id: "factura-ferreteria", etiqueta: "Ferretería", detalle: "Tejas y cemento para el techo", archivo: "ferreteria.png" },
    { id: "factura-maestro", etiqueta: "Maestro de obra", detalle: "Cuenta de cobro escrita a mano", archivo: "maestro.png" },
    { id: "factura-cocina", etiqueta: "Cocina", detalle: "Mesón, cerámica y grifería", archivo: "cocina.png" },
    { id: "factura-televisor", etiqueta: "Televisor", detalle: "No es para la obra", archivo: "televisor.png" },
  ],
};
