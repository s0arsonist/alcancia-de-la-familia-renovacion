# Ojo

Juntar y mandar plata entre países sin sorpresas: sin cuentas congeladas, sin costos escondidos y sin estafas. La familia junta en una cajita compartida, antes de enviar se ve cuánto llega y cuándo, y si un movimiento se frena, la billetera pregunta en vez de congelar la cuenta.

Prototipo para el reto de Belo «Plata sin fronteras» del Hackathon 30X (noviembre de 2026). No es la app oficial de Belo ni usa su marca. Todos los datos son simulados.

## El problema

Quien mueve plata entre países de Latinoamérica se encuentra con tres sorpresas, y las tres vienen de que la billetera decide sin explicar:

- **No sabe cuánto va a llegar.** La cotización que ve no siempre es la que le cobran, y sin saldo no puede simular el envío.
- **La plata se frena sin aviso.** Un cobro queda retenido varios días o la cuenta se pausa por algo tan común como juntar plata de la familia.
- **Lo estafan.** Nadie revisa el motivo del envío, y cuando la cuenta está pausada aparece un falso soporte por redes sociales.

Partimos de reseñas públicas de usuarios en las tiendas de apps y en sitios de reclamos. El recorrido de la app y dónde encaja cada parte están en [notas/app-belo.md](notas/app-belo.md).

## Qué hace

| Momento | Dónde vive en la billetera | Qué ve la persona |
| --- | --- | --- |
| Cajita compartida | Alcancías | Varias personas juntan plata, cada una desde su país y en su moneda. La persona lo cuenta en una frase y la IA arma la cajita: meta, quiénes aportan, cada cuánto y a dónde va. Como la billetera ya sabe para qué es esa plata, los aportes no quedan en espera |
| Antes de mandar | Transferir | Cuánto llega con el costo total («de cada 100 que mandas, llegan 99,50»), cuándo llega por cada ruta y, si pega el chat de quien le pidió la plata, si huele a estafa y por qué |
| Antes de pausar | Un movimiento en espera | Tres preguntas en vez de una cuenta congelada. La IA arma un resumen para el analista, que es quien decide |
| ¿Es real este mensaje? | Centro de ayuda | Pega el mensaje del supuesto soporte y sabe si es falso, con las razones |

La IA nunca mueve plata. Informa y explica; decide la persona o el analista.

**Protección reforzada.** Quien está siendo estafado rara vez piensa en pegar el chat. Con esta opción, antes de confirmar un envío a alguien nuevo, Ojo pregunta: «¿Alguien te pidió esta plata por mensaje o por llamada?». Si la respuesta es sí, la persona pega el chat o cuenta qué le dijeron, y Ojo lo revisa. Viene prendida para personas de 60 años o más y para cuentas nuevas, y cualquiera la puede prender o apagar en Perfil → Seguridad.

## Cómo correrlo

Necesitas Node 20 o más reciente y [Claude Code](https://claude.com/claude-code) instalado y con sesión iniciada: el servidor le pide cada revisión a `claude` por la terminal, así que el código no guarda ninguna clave.

```bash
node servidor.mjs
```

Abre `http://localhost:4173`. Cada pantalla trae ejemplos listos para probar. Sin Claude Code, marca «Modo sin internet»: los ejemplos responden con respuestas guardadas.

Otros comandos:

```bash
node herramientas/generar-respaldo.mjs
```

```bash
node herramientas/evaluar.mjs
```

El primero vuelve a generar las respuestas guardadas de los ejemplos. El segundo corre la prueba con casos simulados y escribe [notas/evaluacion.md](notas/evaluacion.md).

## Prueba

Corrimos 40 casos simulados por la IA real, dos veces seguidas (28 de noviembre de 2026). El total fue 39 de 40 en las dos corridas.

| Qué se midió | Corrida 1 | Corrida 2 |
| --- | --- | --- |
| Estafas que recibieron alerta | 10 de 10 | 10 de 10 |
| Envíos normales que pasaron sin alarma | 8 de 8 | 8 de 8 |
| Falsos soportes detectados | 6 de 6 | 6 de 6 |
| Mensajes oficiales reconocidos | 4 de 4 | 4 de 4 |
| Cuentas mula o víctimas enviadas a revisión | 3 de 3 | 3 de 3 |
| Personas honestas que no se escalaron | 7 de 7 | 7 de 7 |
| Decisión exacta en «antes de pausar» | 9 de 10 | 9 de 10 |

El fallo fue distinto en cada corrida y siempre en el mismo límite: liberar o pedir un documento. Ahí la IA no es estable, y por eso la decisión es del analista.

Hay que leer estos números con cuidado. Los casos son inventados y los escribió otro agente de IA, que no vio las instrucciones del detector pero es de la misma familia de modelos, así que es probable que la prueba sea más fácil que la realidad. Incluye estafas educadas y sin apuro, envíos normales que parecen estafa, tres casos en portugués y un chat que intenta darle órdenes a la IA. El detalle de la última corrida está en [notas/evaluacion.md](notas/evaluacion.md).

## Qué es real y qué es simulado

- **Real:** las respuestas de la IA y las tasas de cambio de mercado, que salen de un servicio público (open.er-api.com) con una copia en `datos/tasas.json` por si no hay internet.
- **Simulado:** personas, cuentas, saldos y movimientos. Las comisiones, el margen de cambio y los plazos son de ejemplo y están en `motor/cotizar.mjs`.

## Cómo está armado

- `servidor.mjs`: sirve las pantallas y expone `/api/revisar` y `/api/cotizar`.
- `motor/instrucciones.mjs`: lo que sabe la IA en cada momento.
- `motor/esquemas.mjs`: la forma fija de cada respuesta. El servidor la valida antes de mostrarla.
- `motor/ia.mjs`: llama a Claude y devuelve la respuesta ya validada.
- `motor/pedidos.mjs`: arma el pedido. El texto pegado va entre marcas para que la IA lo trate como material y no como órdenes.
- `motor/cotizar.mjs`: calcula cuánto llega y cuándo por cada ruta, y da las tasas con las que la cajita muestra cada aporte en la moneda de quien lo pone.
- `publico/`: las pantallas, en HTML, CSS y JavaScript sin dependencias.
- `datos/`: ejemplos de la demo, respuestas guardadas, tasas guardadas y casos de prueba.

## Límites

- Es un prototipo: no se conecta a ninguna billetera ni procesa plata.
- La prueba usa casos inventados y son pocos. No dice cómo se comportaría con usuarios reales.
- Una revisión de la IA tarda entre 5 y 25 segundos.
- No lee capturas de pantalla; hay que pegar el texto.
- En la cajita, los aportes de los demás se simulan con un botón, y la prueba de 40 casos no la cubre.
