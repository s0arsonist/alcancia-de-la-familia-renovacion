# Cómo es la app de Belo hoy

Dos recorridos por la app real (versión 7.26.0 R1, cuenta de Colombia con saldo 0), el 27 y el 28 de noviembre de 2026. Solo se miraron pantallas: no se activó, aceptó ni confirmó nada. Las pantallas recreadas en la demo están en `publico/billetera.js`.

## Mapa de pantallas

- **Inicio:** `$belotag` y tres íconos arriba (ayuda, uno que lleva a «La sección a la que quieres acceder no está disponible» y notificaciones).
  - «Tus primeros pasos» (0/5): recarga pesos, haz crecer tu plata, abre la cuenta en USD, pide tu tarjeta global y envía plata («a más de 50 países»).
  - «Disponible para usar»: moneda de referencia (COP o USD₮), ojo para ocultar el saldo, «Activa tus rendimientos», y Recargar, Intercambiar y Transferir.
  - «Crear alcancía», un carrusel de promociones y la fila «Atajos».
- **Barra inferior:** Inicio, Fondos, QR, Tarjetas y Más.
- **Más:** cuatro secciones. Atajos (gift cards, intercambiar monedas, pagar con Pix, pagar en LATAM), Usar fondos (compra automática, monedas de pago, belopay, recargar BTC, tarjeta global, mis alcancías, beneficios, hospedajes, belo air), Recargar fondos (Payoneer, USDT, pesos) y Cruza fronteras.
- **Fondos:** valor total, COLt con su rendimiento, alcancías y «Todas las monedas» (COLt 14,21 %, USD₮ 10 %, USDC 2,32 %, ARGt 19 %, BRAt 17,30 %, MEXt 4,50 %).
- **Alcancías:** «Planifica con propósito». Seis tipos: viajes, gastos, auto, ahorro, estudios y personalizado. Se les pone nombre y meta. No hay opción de compartir ni de invitar.
- **Tarjetas:** tarjeta global virtual Visa. Exige saldo mayor a 25 USD₮.
- **QR:** pagar con saldo en Argentina, Perú, Bolivia, Colombia y Brasil.
- **Centro de ayuda:** tarjeta «Evita estafas», canales oficiales (chat de la app y hola@belo.app), preguntas frecuentes, «Tu cuenta», «¿Cómo recibir dólares?» y «Contacta a soporte», que abre un chat.
- **Mi perfil:** datos personales, seguridad (solo clave y Face ID) y ajustes (idioma, notificaciones, permisos, moneda local, tema, vibración).

## Recargas, con sus comisiones y plazos

| Qué se recarga | Vía | Comisión | Plazo |
| --- | --- | --- | --- |
| Pesos colombianos | Por `$belotag` | Gratis | Inmediata |
| Pesos colombianos | Link de pago (PSE, Bancolombia, Daviplata o Bre-B) | Sin comisión | Inmediata |
| Pesos colombianos | Blockchain | Sin comisión | Desde 1 minuto |
| Dólares | FedNow | 3 USDC | Inmediata |
| Dólares | ACH | 3 USDC | 2 a 4 días hábiles |
| Dólares | Wire | 20 USDC | 2 a 4 días hábiles |
| Dólares | Link de pago para usuarios de Cash App | Sin comisión | Inmediata |
| Reales | Pix | 0 % | Inmediata |
| Euros | SEPA | 3 USDC | 1 a 2 días hábiles |
| Saldo de Payoneer | Vinculando la cuenta | 4 % | No lo dice |
| Saldo de Airtm | Red Stellar | Sin comisión por comprar | Inmediata, hasta 10 minutos |

## Lo que encontramos

1. **Con saldo 0 casi todo está cerrado.** Transferir, Intercambiar, «Envía plata», QR, belopay, Beneficios, «Cruza fronteras» y el detalle de cada moneda responden «Recarga fondos para habilitar todas las funcionalidades». Quien llega por primera vez no puede ver cómo es un envío ni cuánto costaría antes de poner plata.
2. **La app invita a recibir plata de terceros.** El link de pago dice «Recibe transferencias desde tus propias cuentas o de terceros» con «Acreditación inmediata», y su artículo de ayuda habla de compartirlo «para recibir dinero de otras personas». La ayuda de Belo lista «recibir pagos familiares» entre los motivos de bloqueo, y las reseñas cuentan cobros retenidos de 7 a 15 días.
3. **Los plazos se muestran como rangos fijos.** «2-4 días hábiles» en ACH y Wire; no hay una fecha estimada ni seguimiento.
4. **Pausar la cuenta en una emergencia depende de soporte.** El artículo «¿Cómo pausar mi cuenta?» pide escribir al chat o a hola@belo.app. En Seguridad no hay un botón para hacerlo.
5. **La ayuda no está adaptada a Colombia.** El artículo de límites habla de pesos argentinos y remite a «Límites de cuenta, dentro de tu perfil», que en esta cuenta no aparece. «¿Cómo recibir dólares?» trae un artículo sobre cuentas bancarias en Argentina.
6. **Seguridad tiene dos opciones:** cambiar la clave y pedir Face ID al iniciar.
7. **Las alcancías son individuales.**

## Dónde encaja cada pieza de Ojo

| Pieza de Ojo | Lugar en la app de hoy |
| --- | --- |
| Antes de mandar | Transferir, antes de confirmar |
| Antes de pausar | Un movimiento retenido; hoy es la Solicitud de Respaldo de Fondos |
| ¿Es real este mensaje? | Centro de ayuda, junto a «Evita estafas» |
| Alcancía compartida | Alcancías, como un séptimo tipo |
| Protección reforzada | Mi perfil → Seguridad |
