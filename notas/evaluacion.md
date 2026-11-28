# Prueba con 40 casos simulados

Corrida del 2026-11-28. Se repite con `node herramientas/evaluar.mjs`.

## Cómo leer estos números

- Los casos son inventados. Los escribió un agente aparte que no vio las instrucciones del detector ni los ejemplos de la demo.
- Son pocos casos y la IA no responde siempre igual: algunos resultados cambian de una corrida a otra, sobre todo en el límite entre liberar y pedir un documento. Conviene correrla más de una vez.
- No mide el comportamiento con usuarios reales. Sirve para saber si la idea funciona y dónde falla.

## Resultados

| Chequeo | Qué se midió | Resultado |
| --- | --- | --- |
| Antes de mandar | Estafas que recibieron alerta (amarillo o rojo) | 10 de 10 |
| Antes de mandar | Estafas marcadas en rojo | 10 de 10 |
| Antes de mandar | Envíos normales que pasaron sin alarma | 8 de 8 |
| Antes de mandar | Casos dudosos marcados en amarillo | 2 de 2 |
| ¿Es real este mensaje? | Mensajes falsos detectados | 6 de 6 |
| ¿Es real este mensaje? | Mensajes oficiales reconocidos | 4 de 4 |
| Antes de pausar | Decisión igual a la esperada | 9 de 10 |
| Antes de pausar | Mulas o víctimas enviadas a revisión | 3 de 3 |
| Antes de pausar | Personas honestas que no se escalaron | 7 de 7 |

- Total de aciertos: 39 de 40. En los casos difíciles: 15 de 15.
- Tiempo de respuesta: mediana de 5.9 s y máximo de 27.1 s, corriendo 4 casos a la vez.

## Fallos

- **p07** (primer cobro grande del exterior, clara): se esperaba «pedir_documento» y salió «liberar». Ingreso de 3.400 USD desde una empresa en España, primer cobro del exterior en una cuenta que solo recibía transferencias locales de menos de 200 USD. La persona explica que es el pago de un proyecto de traducción y subt
