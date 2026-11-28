# Mentorías del sábado 28 de noviembre

Cada una dura unos 15 minutos: 30 segundos de idea, 2 minutos de demo, 2 preguntas y el resto para escuchar. Anota una línea por mentor apenas cuelgues.

## Antes de empezar

- Abre `http://localhost:4173`. Si no carga, corre `node servidor.mjs` en la carpeta del proyecto.
- Comparte solo la pestaña de la demo.
- Si el internet está lento, marca «Modo sin internet» en el panel de la derecha: los ejemplos responden al instante con respuestas guardadas.

## La idea en 30 segundos

> Belo ya frena cobros y cuentas cuando algo no le cuadra. Lo dicen sus propios términos: los cobros por Pix dependen de un sistema de reputación, y recibir plata de familiares puede restringir la cuenta. El problema es que el cliente no sabe por qué ni hasta cuándo. Ahí se va, o le escribe un falso soporte y lo estafan.
>
> Ojo hace tres preguntas en vez de congelar, le explica al cliente qué pasa y le deja el caso resumido al analista, que es quien decide. Lo probé con 40 casos simulados: mandó a revisión las 3 cuentas mula y no escaló a ninguna de las 7 personas honestas.

## La demo en 2 minutos

Probado el 28/11 a las 8:06 con la IA real. Cada revisión tarda entre 6 y 7 segundos.

1. **Inicio.** Señala la tarjeta «Un movimiento quedó en espera» y toca «Responder ahora».
2. **Las 3 preguntas.** Toca el ejemplo «Plata de hermanos para mamá», luego «Responder 3 preguntas» y «Enviar respuestas».
3. **Las dos vistas.** A la izquierda, lo que ve la persona: solo ese movimiento queda en espera y el resto de la cuenta sigue. A la derecha, lo que ve el analista: el resumen, las señales y la sugerencia. Toca «Liberar»: el teléfono dice «Tu plata está liberada».
4. **Que no es ingenuo.** Vuelve a Inicio, marca «Modo sin internet» y repite con el ejemplo «"Trabajo" de Telegram»: lo manda a revisión humana por cuenta mula. En vivo ese caso tarda unos 25 segundos, por eso el modo sin internet.
5. **Cierre.** Centro de ayuda → «Revisar un mensaje» → «Instagram de una "asesora"» → «Es falso».

No muestres más que eso, salvo que pregunten. La alcancía compartida, la cotización y la protección por edad quedan de reserva.

## Preguntas por mentor

### 9:20 · Ari Lara (líder de diseño de producto de Belo)

Ari dio la charla de preparación del hackatón; el resumen está en [charla-belo.md](charla-belo.md). Esta reunión sirve más para descubrir que para vender: muestra la demo en un minuto y dedica el resto a preguntar. Lo que necesitas saber al salir es **qué problema construirían ellos primero**.

Abre así: «Vi tu charla y recorrí la app completa. Tengo un prototipo funcionando, pero antes de seguir quiero que me digas dónde les duele más.»

**Lo más útil que puedes sacar de esta reunión:** léele estas tres ideas y pregúntale cuál cambiaría más a Belo. Las tres salen de apps que ya funcionan; lo nuevo es hacerlas entre países.

- **La cuenta de la familia.** Hoy Belo es una cuenta personal. Con esto, una familia repartida en varios países comparte un fondo: cada uno aporta desde su país y en su moneda, aunque no tenga Belo, y quien recibe paga con QR o tarjeta sin sacar la plata.
  - De dónde sale: Cash App (cuentas de familia, y fondos donde aporta gente sin cuenta por un enlace), Revolut, Nubank y Mercado Pago. Entre países no la vimos en ninguna de las 15 apps comparadas.
  - Pregúntale: «Dijiste que les faltan finanzas compartidas. ¿Recibir plata de familiares es un uso que quieren permitir bien, o hay una razón legal para no hacerlo?» Su ayuda dice que administrar pagos familiares puede restringir la cuenta, y su página de Colombia invita a recibir de familiares.
  - Puedes mostrarle la alcancía compartida, que ya funciona: Inicio → «Crear alcancía» → «Crear una alcancía» → «Compartida».
- **Mandar a cualquiera.** Le mandas plata a alguien con solo su número. Le llega un enlace y la reclama al verificarse. Cada envío trae un usuario nuevo, que llega con plata esperándolo.
  - De dónde sale: Wise (envío por enlace), Chime (quien no es cliente reclama en 14 días o la plata vuelve) y Nequi (giros por enlace desde Estados Unidos).
  - Pregúntale: «Su blog dice que el cuello de botella de las remesas es que el familiar logre recibir. ¿Han pensado en que la plata lo espere en un enlace?»
- **Cupo sin historial.** Lo que guardas en tu alcancía se vuelve tu cupo, y pagar a tiempo lo hace crecer.
  - De dónde sale: Nubank (límite igual a lo guardado, sin estudio de crédito) y Chime.
  - Pregúntale: «¿El crédito que anunciaron es para personas o solo para empresas?»

1. «Dijiste que no quieren ser un pasamanos y que en el centro falta organizar la plata y tener finanzas compartidas. Si este fin de semana alguien les resolviera una sola de esas cosas, ¿cuál sería?»
2. «Seguí tu consejo de explorar la app. Con saldo 0 casi todo está cerrado y no pude ver cómo es un envío ni cuánto cuesta. ¿Cuánta gente se registra y no llega a hacer su primera operación?»
3. «Sobre fraude dijiste que lo ideal es acompañar en el momento. ¿Qué tienen hoy y qué les falta?»
4. Si le interesa lo de finanzas compartidas, muéstrale la alcancía compartida: Inicio → «Crear alcancía» → «Crear una alcancía» → «Compartida». Pregúntale si hay una razón regulatoria para no tenerla hoy.
5. Si queda tiempo: «¿Puedo usar el nombre y el logo de Belo en la demo y en el repositorio público?»

Anota los números que dé, las palabras exactas que use para nombrar el problema y cuál de las ideas le cambia la cara.

### 10:00 · Adelaida Díaz-Roa (técnica)

1. «Uso la IA para conversar y resumir, no para decidir. ¿Se ve necesaria o de adorno?»
2. «En mi prueba el único fallo siempre cae entre liberar y pedir un documento. ¿Cómo harías más estable ese límite?»

### 10:30 · Pedro Restrepo (CTO, ha ganado hackatones)

1. «¿Qué tenían los proyectos que ganaron y no tenían los que solo funcionaban?»
2. «Mi demo corre en mi Mac. Para el enlace público, ¿basta un video o tiene que estar en línea?»

### 11:30 · Diana Parra (Tech Lead en Belo)

1. «Si quisieran probar esto en dos semanas, ¿dónde se conectaría: en el chat de soporte, en la solicitud de respaldo de fondos o en la cola de cumplimiento?»
2. «¿Qué ve hoy el analista cuando revisa un caso? Quiero que mi demo muestre exactamente eso.»
3. Si no se lo preguntaste a Ariel: lo del nombre y el logo.

### 11:55 · Valentina Villalobos (MVP y pitch)

1. «Con lo que me dijeron los cuatro, ¿con qué pieza me quedo y qué quito?» Léele tus notas.
2. «¿Cómo cuento esto en 2 minutos para que el jurado lo entienda a la primera?»

## Si te preguntan

- **«¿Eso no lo hace ya Belo?»** Belo ya pide respaldo de fondos y retiene por reputación. Lo que no hace es explicarle al cliente ni dejarlo dar contexto en el momento.
- **«¿La IA decide?»** No. Sugiere y explica; decide el analista. En la prueba, el único fallo fue entre liberar y pedir un documento, y por eso no decide sola.
- **«¿De dónde salen los números?»** De 40 casos simulados que escribió otro agente sin ver el detector. Es una prueba optimista; no son usuarios reales.
- **«¿Usa datos reales?»** Ninguno. Personas, cuentas y movimientos son inventados. Las tasas de cambio salen de un servicio público.
- **«¿Cuánto cuesta cada revisión?»** Unos 2 centavos de dólar y 6 segundos, medido hoy con el modelo que usa la demo.
- **«¿En qué se apoya?»** En el centro de ayuda de Belo, que leí completo, en unas 750 reseñas de las tiendas y en el recorrido de la app.

## Al terminar, a las 12:10

Pásame una línea por mentor. Con eso decidimos qué se queda, y sigue esto, en orden:

1. Recortar la demo a lo que elijan los mentores.
2. Repositorio público, con tu visto bueno.
3. Video de la demo y pitch.
4. Enviar el formulario antes de las 10:00 del domingo; cierra a las 12:00.
5. Publicaciones de Construye en Público.
