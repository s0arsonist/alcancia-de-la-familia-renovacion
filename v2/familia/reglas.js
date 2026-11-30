// Reglas y cuentas de la alcancía de la familia.
// Son funciones puras: no leen la red ni el disco, así que sirven igual en el servidor y en el navegador.
// La IA lee la factura; lo que se cumple o no se decide aquí, y quien aprueba es siempre una persona.

export const MONEDA_DE_PAIS = {
  Argentina: "ARGt",
  Bolivia: "BOLt",
  Brasil: "BRAt",
  Chile: "CHLt",
  Colombia: "COLt",
  "Estados Unidos": "USD",
  México: "MEXt",
  Perú: "PERt",
};

export const MONEDA_DE_FACTURA = { ARS: "ARGt", BOB: "BOLt", BRL: "BRAt", CLP: "CHLt", COP: "COLt", MXN: "MEXt", PEN: "PERt", USD: "USD" };

// Cuánto puede alejarse la suma de los renglones del total de la factura sin que avisemos.
const TOLERANCIA_SUMA = 0.01;

const esPositivo = (n) => typeof n === "number" && Number.isFinite(n) && n > 0;
const llano = (texto) =>
  String(texto ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

// El mismo porcentaje del ingreso para todos, hasta llegar a la meta.
// Cada persona trae su ingreso en su moneda (`ingreso`) y ya convertido a la moneda de la alcancía (`ingresoEnBase`).
export function proponerAportes({ meta, miembros }) {
  if (!esPositivo(meta)) throw new Error("La meta debe ser mayor que 0.");
  if (!Array.isArray(miembros) || miembros.length === 0) throw new Error("Hace falta al menos una persona que aporte.");
  for (const m of miembros) {
    if (!esPositivo(m.ingreso) || !esPositivo(m.ingresoEnBase)) throw new Error(`Falta el ingreso de ${m.nombre || "una persona"}.`);
  }
  const ingresoTotal = miembros.reduce((suma, m) => suma + m.ingresoEnBase, 0);
  const proporcion = meta / ingresoTotal;
  const parteIgual = meta / miembros.length;
  return {
    proporcion,
    alcanza: proporcion <= 1,
    aportes: miembros.map((m) => ({
      id: m.id,
      aporte: m.ingreso * proporcion,
      llega: m.ingresoEnBase * proporcion,
      proporcionSiIguales: parteIgual / m.ingresoEnBase,
    })),
  };
}

export function categoriaPermitida(categoria, categorias) {
  const buscada = llano(categoria);
  return (categorias || []).find((c) => llano(c) === buscada) ?? null;
}

function sumaCuadra(lectura) {
  const renglones = (lectura.items || []).filter((i) => Number.isFinite(i.valor));
  if (!renglones.length || !esPositivo(lectura.total)) return null;
  const suma = renglones.reduce((s, i) => s + i.valor, 0);
  const margen = Math.max(1, lectura.total * TOLERANCIA_SUMA);
  const conImpuestos = suma + (Number.isFinite(lectura.impuestos) ? lectura.impuestos : 0);
  return Math.abs(suma - lectura.total) <= margen || Math.abs(conImpuestos - lectura.total) <= margen;
}

const mismoGasto = (a, b) => llano(a.comercio) === llano(b.comercio) && a.total === b.total && (a.fecha || "") === (b.fecha || "");

// Revisa un gasto contra las reglas de la alcancía. `costo` y `saldo` van en la moneda de la alcancía.
// Cada chequeo queda en «ok», «aviso» (la persona decide) o «falla» (así no se puede pagar).
export function revisarGasto({ lectura, alcancia, costo, saldo, gastosPrevios = [] }) {
  const chequeos = [];
  const anotar = (id, estado, texto) => chequeos.push({ id, estado, texto });

  const legible = Boolean(lectura.es_factura) && lectura.legible !== "mal" && esPositivo(lectura.total);
  if (legible) anotar("lectura", lectura.legible === "regular" ? "aviso" : "ok", lectura.legible === "regular" ? "La foto se lee a medias. Conviene mirarla." : "La foto se lee bien.");
  else anotar("lectura", "falla", lectura.es_factura ? "No se alcanza a leer el total. Toma la foto otra vez." : "La foto no parece una factura ni una cuenta de cobro.");

  const categoria = categoriaPermitida(lectura.categoria, alcancia.categorias);
  const coincide = legible && lectura.coincide === "si" && Boolean(categoria);
  if (coincide) anotar("proposito", "ok", `Cabe en lo acordado: ${categoria}.`);
  else if (legible && lectura.coincide === "dudoso") anotar("proposito", "aviso", "No queda claro si cabe en lo acordado.");
  else if (legible) anotar("proposito", "aviso", "No cabe en lo acordado para esta alcancía.");

  const cuadra = legible ? sumaCuadra(lectura) : null;
  if (cuadra === true) anotar("suma", "ok", "Los renglones suman el total.");
  if (cuadra === false) anotar("suma", "aviso", "Los renglones no suman el total de la factura.");

  const repetido = legible && gastosPrevios.some((g) => g.estado !== "rechazado" && mismoGasto(g.lectura, lectura));
  if (repetido) anotar("repetido", "aviso", "Ya hay una solicitud con el mismo comercio, fecha y total.");

  const conCosto = esPositivo(costo);
  const alcanza = conCosto && costo <= saldo;
  if (legible && !conCosto) anotar("saldo", "falla", "No se pudo calcular el costo en la moneda de la alcancía.");
  else if (legible && alcanza) anotar("saldo", "ok", "La alcancía tiene saldo para pagarlo.");
  else if (legible) anotar("saldo", "falla", "No alcanza el saldo de la alcancía.");

  const requiereSegunda = legible && conCosto && esPositivo(alcancia.tope) && costo > alcancia.tope;
  if (requiereSegunda) anotar("tope", "aviso", "Pasa el tope: hacen falta dos aprobaciones.");

  const fallas = chequeos.some((c) => c.estado === "falla");
  const avisos = chequeos.some((c) => c.estado === "aviso" && c.id !== "tope");
  return {
    chequeos,
    coincide,
    repetido,
    alcanza,
    requiereSegunda,
    falta: legible && conCosto && !alcanza ? costo - saldo : 0,
    puedePagarse: legible && alcanza,
    veredicto: !legible ? "ilegible" : !alcanza ? "sin_saldo" : fallas || avisos ? "revisar" : "cumple",
  };
}

// Quiénes tienen que aprobar: la dueña y, si pasa el tope, otra persona que aporta. Quien pide no aprueba su propio gasto.
export function aprobadoresNecesarios({ alcancia, requiereSegunda, pide }) {
  const pueden = alcancia.miembros.filter((m) => m.rol !== "gasta" && m.id !== pide);
  const duenia = pueden.find((m) => m.id === alcancia.duenia) ?? pueden[0];
  const segunda = requiereSegunda ? pueden.find((m) => m.id !== duenia?.id) : null;
  return [duenia, segunda].filter(Boolean).map((m) => m.id);
}

export const faltanPorAprobar = (gasto) => gasto.aprobadores.filter((id) => !gasto.aprobaciones.includes(id));

export function resumen({ meta, movimientos }) {
  const aportes = movimientos.filter((m) => m.tipo === "aporte");
  const pagados = movimientos.filter((m) => m.tipo === "gasto" && m.estado === "aprobado");
  const enEspera = movimientos.filter((m) => m.tipo === "gasto" && m.estado === "espera");
  const aportado = aportes.reduce((s, m) => s + m.llega, 0);
  const gastado = pagados.reduce((s, m) => s + m.costo, 0);
  const porCategoria = {};
  for (const g of pagados) porCategoria[g.categoria] = (porCategoria[g.categoria] || 0) + g.costo;
  return {
    aportado,
    gastado,
    saldo: aportado - gastado,
    enEspera: enEspera.reduce((s, m) => s + m.costo, 0),
    avance: esPositivo(meta) ? Math.min(1, aportado / meta) : 0,
    porCategoria,
  };
}
