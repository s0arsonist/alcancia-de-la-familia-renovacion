# Qué evidencia real hay detrás de cada pieza

Revisión del 28/11/2026. Regla de trabajo: antes de construir algo, mirar qué tiene Belo hoy y si hay pruebas de que el problema existe.

**Nota del 28/11 en la noche.** Esta revisión se hizo en la mañana, sobre la primera versión («Ojo»). Después de hablar con mentores del hackatón, la alcancía compartida se rediseñó para el riesgo que aparece en la tabla: cada persona conserva su cuenta, el grupo declara por adelantado para qué es la plata y cada gasto lleva su factura. El resultado es la «Alcancía de la familia», que está en el [README](../README.md). Las reglas de Belo sobre pagos familiares siguen siendo un punto abierto, y definirlo le corresponde a Belo.

## Fuentes

- **Lo que Belo dice por escrito:** su centro de ayuda completo (234 artículos en español, leídos el 28/11) y sus términos y condiciones. Los enlaces son `https://intercom.help/belo/es/articles/<número>`.
- **Lo que Belo muestra:** dos recorridos de la app, versión 7.26.0, con una cuenta de Colombia sin saldo ([app-belo.md](app-belo.md)).
- **Lo que dicen sus usuarios:** 588 reseñas de la App Store (427 de 1 a 3 estrellas) y 161 de 1 estrella de Google Play. Los conteos salen de buscar palabras clave y son aproximados.
- **Prensa:** el fallo judicial de Tucumán (julio de 2026) y las normas antifraude del BCRA.

## Pieza por pieza

| Pieza de Ojo | Qué dice o muestra Belo | Qué dicen los usuarios | Veredicto |
| --- | --- | --- | --- |
| Antes de pausar (3 preguntas) | Los cobros por Pix dependen de un «sistema de reputación» y pueden demorarse sin plazo máximo (artículo 8160654). Recibir y gestionar plata de otros, «por ejemplo, administrar pagos familiares», puede restringir la cuenta (10561690). Los bloqueos no tienen plazo, salvo en Colombia | 35 reseñas de App Store y unas 30 de Play sobre plata o cuenta frenada; 13 sobre justificar fondos; cobros por Pix retenidos de 7 a 15 días | Fuerte. Mejora procesos que Belo ya tiene y que hoy no le explican nada al cliente |
| Antes de mandar: chequeo de estafa | No hay un proceso general para estafas: solo el MED de Pix y las disputas de la tarjeta. Los términos de Colombia dicen que las pérdidas por operaciones fraudulentas «pueden resultar no recuperables» (16874899). Una transferencia equivocada no se recupera | Unos 12 casos concretos, sobre todo falso soporte | Media. Si no hay cómo recuperar, prevenir antes de enviar es la única defensa |
| ¿Es real este mensaje? | Publica sus canales oficiales y una lista de correos (10290654). En la app es un texto fijo | Falso soporte por Instagram y WhatsApp en Play, App Store, Trustpilot y el caso de Tucumán | Media. Se apoya en algo que Belo ya publica |
| Antes de mandar: cuánto llega | El envío ya muestra «la cotización del momento» y «una estimación del tiempo de demora» (8548674), y se digita lo que debe llegar. No hay tarifas públicas por país, el spread va aparte de las promociones «sin comisión» y con saldo 0 la app no deja entrar al envío | Unas 18 reseñas dicen que la cotización mostrada no es la cobrada | Débil como novedad: quien tiene saldo ya ve casi lo mismo. El hueco real es verlo antes de recargar |
| Alcancía compartida | Las alcancías son individuales y solo se llenan con saldo propio (15588575). La cuenta es personal, y los términos de Bre-B prohíben «recaudar fondos de terceros» con la llave (16848951). En Colombia el usuario declara que no usa el servicio para necesidades «privadas, familiares o domésticas» (16874899) | Ninguna reseña pide compartir, juntar o ahorrar en grupo | Riesgosa. Encaja con la app, pero hoy va contra sus reglas. Solo vale si Belo dice que la quiere |
| Protección reforzada | Seguridad solo tiene clave y Face ID | Ninguna reseña la pide | Débil. Es un detalle de diseño |

## Lo que encontramos y no hemos tocado

- **La app está cerrada para quien no tiene saldo.** Transferir, Intercambiar, QR y casi todo el menú Más responden «Recarga fondos para habilitar todas las funcionalidades». El reto propone justo eso como idea: «Tu primera vez».
- **Pausar la cuenta en una emergencia exige escribirle a soporte** (6304324). No hay un botón.
- **La verificación de identidad que falla:** unas 117 reseñas de App Store. La ayuda solo dice que hay que escribir a un correo, sin causas ni plazos (6047564). En México solo se acepta la INE.
- **Soporte sin plazos publicados:** unas 107 reseñas. El sitio promete atención humana las 24 horas.
- **La ayuda no está adaptada a Colombia** y se contradice en varios puntos: países del QR, comisión de Bre-B, demora de SEPA y comisión de la tarjeta.
- **En Colombia hay un procedimiento con plazos** antes de una medida: aviso con sustento, 5 días hábiles para defenderse y decisión en 10 (anexo de 16874899). Es el lugar natural para «antes de pausar».

## Preguntas para confirmar con Belo

1. ¿Cuántos cobros o cuentas quedan en revisión al mes, cuánto tardan en resolverse y cuántos terminan siendo de gente honesta?
2. ¿Qué le dicen hoy al cliente mientras su cobro por Pix está retenido por reputación?
3. ¿Recibir plata de familiares es un uso prohibido o un uso que les gustaría poder permitir bien?
4. ¿Les han pedido alcancías compartidas? ¿Hay una razón regulatoria para no tenerlas?
5. ¿Quien no tiene saldo puede ver cuánto costaría un envío?

El inventario completo del centro de ayuda y los textos originales están en `referencias/`, que no se sube al repositorio.

## Precios reales de Belo

Belo tiene un servicio público de precios, sin clave: `https://api.belo.app/public/price`. Devuelve 167 pares con precio de compra, precio de venta y la diferencia entre ambos. Lectura del 28/11/2026:

| Par | Diferencia entre compra y venta |
| --- | --- |
| USD₮ y pesos argentinos | 1,2 % |
| USD₮ y reales (BRAt) | 1,4 % |
| USD₮ y pesos colombianos (COLt) | 2,2 % |
| USD₮ y pesos mexicanos o chilenos | 2,9 % |
| Pesos colombianos y reales | 3,6 % |
| Pesos colombianos y pesos mexicanos o chilenos | 5,0 % |
| Pesos colombianos y soles | 6,9 % |

Los cambios entre dos monedas locales cuestan la suma de sus dos tramos contra el dólar digital. La app dice «sin comisión»; el costo está en esta diferencia. Con este servicio se puede calcular, sin tener cuenta ni saldo, cuánto queda de verdad al convertir.
