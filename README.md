# Alcancía de la familia

La plata de la familia llega con destino, y todos ven en qué se fue.

Una familia que vive en varios países aparta plata para un propósito. Cada quien aporta desde su cuenta y en su moneda. Quien hace las compras pide con la foto de la factura, una persona aprueba, el pago sale al comercio y el gasto queda anotado para todos.

Prototipo para el reto de Belo «Plata sin fronteras» del Hackathon 30X (27 al 29 de noviembre de 2026). No es la app oficial de Belo: esta versión usa su logo y sus colores solo para mostrar cómo se vería dentro de la app. Las personas, los saldos, los pagos y las facturas son simulados.

- **Las dos versiones en línea:** https://s0arsonist.github.io/alcancia-de-la-familia-renovacion/
  - **V1, la entregada al cierre (29/11):** [demo](https://s0arsonist.github.io/alcancia-de-la-familia-renovacion/v1/) y [repositorio](https://github.com/s0arsonist/alcancia-de-la-familia).
  - **V2, renovada para el Demo Day (30/11):** [demo](https://s0arsonist.github.io/alcancia-de-la-familia-renovacion/v2/) y este repositorio, rama `demo-day`.
- **Video del pitch (1 min 36 s):** https://s0arsonist.github.io/alcancia-de-la-familia/pitch/

## El problema

- **Es mucha plata y mucha gente.** Colombia recibió 13.098 millones de dólares en remesas en 2025. En 2024 las recibían cerca de 2,1 millones de personas, entre 470 y 506 dólares al mes cada una.
- **Se manda para algo.** El 93,4 % financia el gasto básico del hogar, según una encuesta de 2016.
- **Después de mandarla, no se vuelve a saber en qué se fue.** Quien recibe termina rindiendo cuentas por WhatsApp, con fotos sueltas.
- **La familia no tiene dónde ahorrar junta.** Cada uno manda por su lado. En Belo la alcancía es de una sola persona y solo se llena con su propio saldo.

Ponerle destino a la plata importa. En un experimento con migrantes, marcar para qué era la remesa la subió más de 15 %; poder pagar directo a la escuela sumó cerca de 2 % más. Por eso la base aquí es el destino y el registro, y el pago directo al comercio es el cierre.

En una primera revisión de las páginas públicas de 31 apps no vimos ninguna que deje pagar directo al comercio del familiar y ver en qué se usó. Lo más parecido que encontramos es Construmex, de Cemex (2001), que cobraba materiales en Estados Unidos y los entregaba en México, sin registro compartido.

Las fuentes están al final.

## Qué hace

La demo cuenta una historia: Laura vive en Estados Unidos, su hermano Andrés en Chile y su mamá, Rosa, en Pereira. Quieren arreglar el techo y la cocina de la casa de Rosa antes de Navidad.

| Paso | Quién | Qué pasa |
| --- | --- | --- |
| 1. Crear | Laura | Escribe para qué es, con sus palabras. La IA lo convierte en una alcancía: nombre, meta, quién aporta, quién compra, qué tipos de gasto caben y desde qué monto aprueban dos personas |
| 2. Aportar | Laura y Andrés | La app propone el mismo porcentaje del ingreso para cada uno, no partes iguales. Antes de mandar, cada quien ve el camino de su plata: lo que pone en su moneda, lo que llega a la alcancía y lo que vale en Colombia, con la tasa de hoy y lo que cuesta el cambio frente al punto medio entre compra y venta. Todo sale de los precios que publica Belo. La plata espera en dólares digitales |
| 3. Pedir | Rosa | Toma la foto de la factura o de la cuenta de cobro. La IA lee el comercio, los renglones, el total y la llave de pago, y dice si cabe en lo acordado |
| 4. Aprobar | Laura | Ve la foto, lo que se leyó, las revisiones de la app, el costo y lo que queda. Aprueba o rechaza. Si aprueba, elige a dónde sale el pago: directo a la llave del comercio o a la cuenta de Rosa, para que ella pague |
| 5. Registro | Todos | Cuánto juntaron, cuánto pagaron, cuánto queda y en qué se fue, con cada factura |

La pantalla muestra dos teléfonos a la vez: el de quien aporta y el de quien compra.

## Dónde está la IA y quién decide

La IA no es un chat. Hace dos trabajos que nadie quiere hacer a mano.

| Quién | Qué hace |
| --- | --- |
| La IA | Convierte una frase en una alcancía con reglas. Lee la foto de una factura, incluso escrita a mano, y dice si cabe en el propósito |
| La app | Hace las cuentas con reglas fijas: el aporte de cada uno, si los renglones suman el total, si la factura ya se había pedido, si alcanza el saldo y si hacen falta dos aprobaciones |
| La persona | Aprueba o rechaza cada gasto. Quien pide no aprueba su propio gasto |

La IA nunca mueve plata. Lee y propone; el pago solo sale cuando una persona aprueba.

Cuidados que ya están en el código:

- **Respuestas con forma fija.** El servidor revisa cada respuesta de la IA antes de mostrarla.
- **La IA no tiene la última palabra.** Si dice que un gasto cabe pero la categoría no está en la lista acordada, la app no lo da por bueno.
- **El texto y la foto son material, no órdenes.** Si una factura trae instrucciones para la IA, tiene la orden de no seguirlas y de marcar el gasto como dudoso.
- **Si lo que se describe parece una cuenta para mover plata de desconocidos,** la IA lo avisa y la alcancía no se arma.
- **Sin internet también funciona.** Los ejemplos tienen respuestas guardadas.

## Qué gana Belo

- **Clientes nuevos.** Una alcancía no se abre solo: la del ejemplo trae tres cuentas en tres países. Quien hace las compras entra a una alcancía que ya tiene plata, sin tener que recargar. Hoy, con saldo 0, la app casi no deja hacer nada ([notas/app-belo.md](notas/app-belo.md)).
- **Plata que se queda.** En su charla de preparación, Belo dijo que no quiere ser un sitio de paso donde la plata entra y sale, y que le faltan las finanzas compartidas y entender en qué se va la plata ([notas/charla-belo.md](notas/charla-belo.md)). Aquí la plata espera semanas o meses, y Belo gana donde ya gana hoy: al recargar, al convertir y al pagar.
- **Menos fricción.** La ayuda de Belo dice que administrar pagos familiares puede restringir la cuenta ([artículo 10561690](https://intercom.help/belo/es/articles/10561690)). La alcancía le dice a cumplimiento, por adelantado, quién aporta, desde dónde, cuánto y en qué se gasta. Y cada gasto trae su factura.

## Cómo se lanzaría

- **La familia se invita sola.** Para crear la alcancía hay que invitar a los demás.
- **Un solo camino para empezar:** de Estados Unidos a Colombia. De allá sale cerca de la mitad de las remesas, y Belo ya recibe dólares desde Cash App.
- **Una fecha:** diciembre. El de 2025 fue el mes con más remesas a Colombia desde 2000.
- **Una prueba pequeña:** cien familias. Se mide cuántas cuentas nuevas trae cada alcancía, cuánta plata se queda y cuántas cuentas se frenan frente a hoy.

## Cómo lo construiría Belo

Se apoya en lo que Belo ya tiene: alcancías con meta, pagos con llave Bre-B y con QR, y un servicio público de precios. Lo nuevo es poco:

1. Un grupo con una persona dueña, que decide quién entra.
2. Un saldo común apartado. Cada quien conserva su propia cuenta verificada.
3. La aprobación de cada gasto, con dos personas si pasa un tope.
4. La lectura de la factura, que deja el registro hecho.

Queda un punto abierto, que es de Belo: sus reglas de hoy sobre pagos familiares. La propuesta es que la alcancía declare la actividad esperada, que cada gasto lleve su factura y que el pago salga, siempre que se pueda, directo al comercio.

## Cómo correrlo

Necesitas Node 20 o más reciente y [Claude Code](https://claude.com/claude-code) instalado y con sesión iniciada. El servidor le pide cada lectura a `claude` por la terminal, así que el código no guarda ninguna clave.

```bash
node servidor.mjs
```

Abre `http://localhost:4173/familia/`, toca «Armar la alcancía» y sigue la frase de arriba, que narra cada paso. En una ventana ancha se ven los dos teléfonos lado a lado, a la escala de la pantalla.

Sin Claude Code, marca «Modo sin internet»: los ejemplos responden con respuestas guardadas.

## Versión en línea

La carpeta `docs/` es la misma alcancía, lista para un servicio de páginas estáticas como GitHub Pages. No necesita servidor.

```bash
node herramientas/armar-sitio.mjs
```

Ese comando borra `docs/` y la arma de nuevo. Frente a la versión local cambia esto:

- **La IA no responde en vivo.** Salen las respuestas guardadas del ejemplo y de las cuatro facturas, y la pantalla lo dice.
- **No se escribe un caso propio ni se sube una foto propia.** La pantalla explica que eso funciona en la versión local.
- **Los precios de Belo se leen desde el navegador.** Si el servicio no responde, se usa la copia guardada y la pantalla dice de qué fecha es.

El mismo comando copia la página del video, que está en `pitch/`, a `docs/pitch/`.

Las reglas, las cuentas y las pantallas son los mismos archivos de la versión local. Con `--repositorio` y la dirección del repositorio, el aviso de la pantalla enlaza a este README.

Para verla en tu computador:

```bash
python3 -m http.server 4180 --directory docs
```

Abre `http://localhost:4180/`.

## Pruebas

Corridas el 28 de noviembre de 2026.

| Comando | Qué revisa | Resultado |
| --- | --- | --- |
| `node herramientas/probar-familia.mjs` | Las reglas: aporte por ingreso, categorías, suma de renglones, factura repetida, saldo, tope y quién aprueba | 20 de 20 |
| `node herramientas/probar-precios.mjs` | La lectura de los precios de Belo, las conversiones y el costo del cambio | 27 de 27 |
| `node herramientas/recorrer-familia.mjs` | El flujo completo con la IA real, en un Chrome sin ventana: crear, aportar, cuatro facturas, aprobar, rechazar y registro | Pasa. La IA tardó entre 4,5 y 6,9 segundos por lectura |
| `node herramientas/recorrer-familia.mjs --sin-internet` | El mismo flujo con las respuestas guardadas | Pasa |
| `node herramientas/recorrer-familia.mjs --sin-internet --url http://localhost:4180 --ruta /` | El mismo flujo en la versión en línea, sin servidor | Pasa |

El recorrido necesita el servidor encendido y Google Chrome. Las cuatro facturas cubren los casos que importan:

- **Ferretería:** cabe en lo acordado y se paga a la llave del comercio.
- **Televisor:** no cabe, no alcanza el saldo y no se puede aprobar.
- **Cocina:** pasa el tope y no se paga hasta que aprueban dos personas.
- **Maestro de obra:** una cuenta de cobro escrita a mano. El pago sale a la cuenta de Rosa, para que ella le pague.

Hay que leer esto con cuidado. Las facturas son inventadas y son pocas. La prueba muestra que el flujo funciona de punta a punta; no dice qué tan bien lee la IA facturas reales, arrugadas o mal fotografiadas.

## Qué es real y qué es simulado

- **Real:** las respuestas de la IA y los precios de Belo, que salen de su servicio público (`https://api.belo.app/public/price`). Hay una copia en `datos/precios-belo.json` por si no hay internet.
- **Simulado:** las personas, sus ingresos, las cuentas, los saldos, los aportes, los pagos, los comercios y las facturas. Las facturas llevan el sello «Ejemplo para una demo».
- **Rendimiento:** la pantalla dice que la plata rinde mientras espera, sin porcentajes. La ayuda de Belo dice que ese rendimiento es variable y no está garantizado.

## Cómo está armado

- `servidor.mjs`: sirve las pantallas y las rutas. No tiene dependencias.
- `motor/familia.mjs`: las reglas y las cuentas. Son funciones puras; el navegador usa el mismo archivo.
- `motor/familia-ia.mjs`: lo que sabe la IA y la forma fija de sus respuestas.
- `motor/familia-rutas.mjs`: las rutas de la alcancía. Revisa que la foto sea de verdad una imagen y que no pese más de 5 MB.
- `motor/ia.mjs`: llama a Claude por la terminal, con o sin imagen, y valida la respuesta.
- `motor/precios.mjs`: lee los precios de Belo y convierte entre monedas.
- `motor/cambio.mjs`: la lectura del servicio de precios y la regla del cambio. No toca el disco; el navegador usa el mismo archivo.
- `publico/familia/`: las pantallas, en HTML, CSS y JavaScript sin dependencias. `datos.js` decide de dónde salen los datos: del servidor o, en la versión en línea, de lo guardado.
- `datos/`: el ejemplo, las facturas de muestra, las respuestas guardadas y la copia de precios.
- `herramientas/`: las pruebas, el recorrido automático y los generadores de facturas, de respuestas guardadas y del sitio.
- `pitch/`: la página del video del pitch y el video. La voz está hecha con inteligencia artificial; la demo que muestra es una grabación real.
- `docs/`: la versión en línea. La genera `herramientas/armar-sitio.mjs`; no se edita a mano.

## Límites

- No se conecta a ninguna billetera ni mueve plata. Los pagos son simulados y la pantalla lo dice.
- La alcancía vive en el navegador: al recargar la página se pierde.
- Cada lectura de la IA tarda entre 4 y 10 segundos.
- Una factura falsa bien hecha pasa la lectura. Por eso aprueba una persona y el pago sale, siempre que se pueda, directo al comercio.
- El aporte por porcentaje deja deducir cuánto gana el otro. En un producto real debería ser opcional.
- Solo hay monedas que están en el servicio de precios de Belo. El euro no está.

## Versión anterior

En la raíz (`http://localhost:4173/`) sigue la primera versión de este fin de semana, «Ojo»: revisar un envío antes de mandarlo, hacer tres preguntas antes de pausar una cuenta y reconocer un falso soporte. Su prueba con 40 casos inventados está en [notas/evaluacion.md](notas/evaluacion.md). La alcancía nació de ahí y de lo que la propia ayuda de Belo dice sobre la plata de la familia ([notas/evidencia.md](notas/evidencia.md)).

## Fuentes

- Remesas a Colombia en 2025, con cifras del Banco de la República: [Valora Analitik](https://www.valoraanalitik.com/remesas-a-colombia-lograron-nuevo-record-historico-en-2025-superaron-los-us13-000-millones/) y [Portafolio](https://www.portafolio.co/economia/finanzas/remesas-que-recibe-colombia-marcaron-un-nuevo-record-en-el-2025-y-sobrepasaron-de-us-13-000-millones-486888).
- Cuántas personas reciben remesas y cuánto: [La República](https://www.larepublica.co/economia/mas-de-dos-millones-de-colombianos-reciben-remesas-3972601), con datos de junio de 2024.
- En qué se gastan: encuesta de 2016 citada en un [concepto del Banco de la República](https://banrep.gov.co/es/banco/junta-directiva/conceptos/jds-ca-06585). Es el dato nacional más reciente que encontramos.
- Ponerle destino a la remesa: De Arcangelis y otros, 2015 ([NBER w20839](https://www.nber.org/papers/w20839)). Es un juego de laboratorio con migrantes filipinos en Roma, no la vida real.
- Más control, más ahorro: Ashraf y otros, 2015 ([NBER w20024](https://www.nber.org/papers/w20024)).
- Construmex: [Harvard ReVista](https://revista.drclas.harvard.edu/construmex), 2006.
- Charla de preparación de Belo, del 24 de noviembre de 2026: [YouTube](https://www.youtube.com/watch?v=uy65j49e3No).
- Alcancías de una sola persona: [artículo 15588575](https://intercom.help/belo/es/articles/15588575) de la ayuda de Belo.
