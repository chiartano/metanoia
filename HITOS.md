# METANOIA v1: avance por hitos

La especificación es el PDF de esta carpeta. Se construye un hito a la vez.

| Comando | Para qué |
| --- | --- |
| `npm run servir` | Abrir la app en http://localhost:5173 |
| `npm test` | Correr las pruebas |
| `npm run sellar` | Actualizar la versión en `sw.js`; siempre antes de publicar |

## Hito 0. Base

Publicada en https://chiartano.github.io/metanoia/. Probada por Andrés en su Android el 14 de diciembre de 2026.

- [x] Se instala en un teléfono Android desde GitHub Pages.
- [x] Abre sin conexión.
- [x] Exportar, borrar los datos e importar recupera todo.

## Hito 1. Motor de reglas

- [x] Las pruebas cubren XP con cada multiplicador, rendimientos decrecientes, curva de niveles, racha y escudos, botín y cofre con generador aleatorio fijo, piedad y selección ponderada.
- [x] Cambiar un número en `config.js` cambia el comportamiento sin tocar otro archivo.

### Decisiones sobre puntos abiertos de la especificación

Aprobadas por Andrés el 14 de diciembre de 2026:

1. La XP del botín, el cofre y los regalos es fija: sin multiplicadores y solo para el nivel general.
2. Los rendimientos decrecientes reducen tanto el atributo como el nivel general.
3. Una sesión completa paga 16, 40 u 80 XP por 10, 25 o 50 minutos.
4. Hay una segunda tirada de botín al terminar, con «Hecho» o «Avancé».
5. El día cambia a las 4 a. m.

Detalles de implementación:

- Cada evento guarda `xp_final` (la fórmula) y `xp_contada` (lo que suma a los niveles). Así, cambiar `config.js` no altera la XP ya ganada.
- Los días perdidos guardan si se usó escudo y si «racha a cero» estaba activo. Así, cambiar Hardcore no reescribe la racha pasada.
- El cofre de un jefe no avanza ni reinicia el contador de piedad.
- Derrotar al jefe el mismo día de la fecha gana la apuesta.

## Hito 2. Misiones, captura y Hoy

- [ ] Capturar 5 tareas toma menos de 60 segundos. *Es escribir y un toque; falta cronometrarlo en el teléfono.*
- [x] Capturar, editar y planear dan 0 XP.
- [x] Las misiones duras piden su plan «si pasa X, entonces hago Y».

Decisiones y detalles:

- El primer jefe se crea con 3 golpes de igual tamaño y un solo plan. Aprobado por Andrés el 14 de diciembre de 2026.
- La lista de todas las misiones está plegada al final de Hoy, para no crear una pantalla que sirva solo para organizar.
- Las misiones se archivan, no se borran.
- Hoy todavía no muestra el cofre (hito 5) ni «Día malo» (hito 4).

### Rediseño del 14 de diciembre de 2026

Andrés pidió una identidad visual propia y menos decisiones por paso.

- **Primer uso, distinto de la especificación:** solo pregunta qué evitas, algo fácil para hoy y cuándo das el primer golpe. Nombre, atributos de foco y hora del cofre quedan en Ajustes, con valores por defecto. Las tentaciones se piden en el hito 5, cuando sirven para algo.
- El primer jefe nace con 3 golpes generales. Dividirlo a medida llega con la pantalla Jefes (hito 6).
- El plan de una misión dura se elige con un toque. La acción siempre es entrar a la mazmorra.
- La captura es una sola pantalla: lo escrito se clasifica solo y corregirlo es opcional.
- Hoy es una puerta que se abre más con cada inicio evitado de la semana.
- **Color, distinto de la especificación:** Andrés descartó el negro azulado con dorado por sobreexplotado. La paleta parte de una idea, el musgo crece sobre lo que se deja quieto, y de la combinación 348 de Sanzo Wada (oliva, púrpura cotinga y verde).
  - Musgo: fondo y muro. Se retira de las piedras con cada inicio de la semana.
  - Piedra rosada: arco, escalones y lo que queda limpio.
  - Lila: la luz del otro lado. Solo marca lo ganado, lo elegido o lo que hay que hacer.
  - Coral: solo los jefes y borrar datos.
- Cada jefe tiene un sello generado a partir de su nombre, con un tramo de anillo por golpe.

## Hito 3. Mazmorra

- [x] De abrir la app a tener el temporizador corriendo hay como máximo 3 toques: Entrar, emoción y Empezar.
- [x] Salir en los primeros 5 minutos no cuenta ni castiga.
- [x] El minuto 5 gana el día y lanza la tirada de botín.

Aprobado por Andrés el 14 de diciembre de 2026:

- Una misión cuenta como pospuesta solo cuando la mazmorra la elige y el usuario la cambia. Los golpes de jefe no se cuentan.
- El tiempo sigue corriendo con el teléfono bloqueado o la app cerrada. Todo sale de la hora de entrada.

Detalles de implementación:

- La partida pertenece al día y la hora en que se entró, aunque se cobre después.
- El día que se gana ya cuenta en el bono de racha de ese día.
- «Hecho» se puede marcar desde el minuto 5. Antes de cumplir el tiempo paga la misión, pero no la sesión completa.
- Salir después del minuto 5 conserva lo cobrado y no lanza la segunda tirada.
- Al ganar un día se cierran los días perdidos anteriores, con sus escudos. 
- Las tablas de probabilidad del botín se ven en la pantalla Botín.
- Al cruzar la puerta los colores se invierten: luz lila al buscar y cobrar, penumbra púrpura al trabajar.

## Hito 4. Días ganados, racha, día malo y regreso

- [x] Una misión de rescate gana el día.
- [x] Tras 2 días sin ganar aparece la pantalla de Regreso con el bono activo.
- [x] Los escudos se ganan y se usan solos.

Aprobado por Andrés el 14 de diciembre de 2026:

- El rescate se confirma tocando «Hecho», sin temporizador.
- Gana el día y da sus 10 XP de base, sin tirada de botín y una sola vez al día.

Detalles de implementación:

- El rescate solo se ofrece mientras el día no esté ganado. No cuenta como inicio ni sube el combo.
- Sus 10 XP llevan los bonos de racha, regreso y Hardcore, como toda la XP de base. No llevan el de evitación.
- Cada rescate suma a un atributo: escritorio a Calma, mensaje a Vínculos, caminar a Cuerpo. La línea sobre lo que se evita suma al atributo de esa tarea y solo aparece si hay una tarea evitada.
- «Estoy cansado» promete ganar el día en 2 minutos, pero la mazmorra pide 5. Por eso ahí se ofrece el rescate.
- Regreso aparece al abrir la app, una vez por apertura, hasta que se gane el día. No dice cuántos días faltó.
- Los días perdidos se cierran al abrir la app, después de cobrar la partida pendiente. Si hay una partida de antes de las 4 a. m. sin cobrar, su día sigue abierto.

## Hito 5. Cofre, tickets, tentaciones y títulos

- [x] El cofre se ve con cuenta atrás y solo se abre si el día fue ganado.
- [x] La piedad garantiza el legendario en el cofre 60.
- [x] Canjear una tentación descuenta sus tickets.

Decidido sin respuesta de la especificación. Andrés pidió seguir y revisar todo al final (14 de diciembre de 2026):

- Un cofre que no se abre esa noche espera hasta que se abra. Los días ganados antes de este hito también tienen el suyo.
- Los nombres de los títulos: 12 por hitos, 12 raros y 6 legendarios, en `reglas/titulos.js`. Las metas (1, 25 y 100 inicios evitados; 7, 30 y 100 días; 1, 5 y 10 jefes; niveles 10, 20 y 30) están en `config.js`.

Detalles de implementación:

- Los cofres no se guardan hasta abrirlos: salen de comparar los días ganados con los cofres ya abiertos. Se abren del más antiguo al más nuevo, para que la piedad cuente en orden.
- Una hora de cofre entre la medianoche y las 4 a. m. cae en la madrugada siguiente, que todavía es el mismo día del juego.
- Los 3 fragmentos se convierten solos en un título raro. Si algún día se ganan todos, los fragmentos se conservan.
- Los títulos no se repiten. El primero que se gana se muestra solo; después se elige en Personaje.
- Las tentaciones van de primeras en Ajustes, con un máximo de 3. Hoy invita a crearlas cuando hay al menos un ticket.
- Los canjes guardan el nombre y el precio de ese momento.
- Las tablas de botín y cofre se ven juntas en Probabilidades, desde Ajustes.

## Hito 6. Personaje y conversación de evitación

La especificación del 14 de diciembre de 2026 agregó este hito. Jefes y Hardcore, que ya estaba publicado como hito 6, pasó a ser el 7. La prueba de dos semanas empieza al cerrar este.

- [x] Reemplazar una imagen o editar el catálogo cambia el personaje sin tocar código.
- [x] Lo que no esté aprobado en su ficha se muestra con imágenes provisionales.
- [x] Nada hace retroceder una etapa del personaje.
- [x] Tras 2 días sin inicios aparece la conversación, y desde una respuesta se llega a Entrar en 2 toques.

Aprobado por Andrés (14 de diciembre de 2026):

- **Cuerpo e imagen:** solo el atributo Cuerpo cambia la figura. Los otros cinco cambian la escena, por ahora con un estandarte en el muro desde su nivel 2 y un punto más por etapa.
- **Color de ropa:** las imágenes del cuerpo llevan la camiseta en verde plano `#00b140`, y la app lo cambia por el color elegido. Empieza en musgo y se cambia en Personaje.
- **Regreso y conversación:** una sola pantalla, con «Regresaste» y el bono primero. Ahí no se cuentan los días.
- **«3 días sin un inicio»:** solo cuentan los atributos con algo pendiente, y el foco va primero.
- **Pedido:** la misión más evitada de ese atributo. Si no tiene ninguna, se crea una fácil del catálogo al tocarlo.
- **Misiones sugeridas:** quedan plegadas en «Entrar directo a otra misión».
- **Primer uso:** siguen siendo tres preguntas.
- **Medalla:** se gana al derrotar un jefe de Cuerpo. Los niveles 9, 18 y 19 de Cuerpo no tienen detalle todavía.
- **Máximo 2 avisos al día:** queda para el hito 9.

Detalles de implementación:

- Los días sin empezar son días completos, sin contar hoy, igual que en el Regreso. Un rescate también cuenta como empezar.
- La conversación aparece sola una vez al día y solo antes del primer inicio. Su botón Entrar empieza el temporizador más corto.
- Cada respuesta queda unida a la sesión que salió de ella. Cambiar de respuesta el mismo día reemplaza la anterior.
- El ánimo no se guarda, aunque el modelo de datos lo nombra: se calcula con los inicios, y así no puede quedar desactualizado.
- Las frases de una ficha también esperan a que esté aprobada. Mientras tanto se usan las generales del catálogo.
- La base de datos pasó a la versión 2 y el respaldo, al formato 2. Los respaldos anteriores se pueden importar.

### Cómo cambiar el personaje

1. Guarda la imagen definitiva en `imagenes/`, con el nombre que tiene en `datos/personaje.json`. El cuerpo mide 1024 × 1536 px y los objetos, 512 × 512 px, todos con fondo transparente.
2. En `datos/personaje.json`, pon `"aprobada": true` en ese atributo. Si falta alguna imagen, se sigue viendo la provisional.
3. Ahí mismo se cambian posiciones, niveles, nombres y frases.
4. Ejecuta `npm run sellar` y `npm test` antes de publicar.

## Hito 7. Jefes y Hardcore

- [x] La app propone convertir en jefe una tarea pospuesta 3 veces.
- [x] Derrotar un jefe abre un cofre épico y crea su trofeo.
- [x] Activar o desactivar Hardcore nunca cambia la XP ya ganada.

Decidido sin respuesta de la especificación. Andrés pidió seguir y revisar todo al final (14 de diciembre de 2026):

- **«Abandono con pérdida» contra «lo ganado nunca se pierde».** Con el interruptor encendido, la tirada del minuto 5 se ve pero queda en juego, sin pagarse, hasta terminar con «Hecho» o «Avancé». Salir antes la deja adentro y reinicia el combo. La XP del inicio, su ticket y el día ganado se conservan siempre. Nunca se borra un evento.
- **Apuestas:** una por jefe, con la fecha que tenga en ese momento. Derrotarlo ese mismo día todavía gana. Apagar el interruptor no cancela una apuesta hecha.
- **Testigo:** la app abre WhatsApp con el mensaje escrito y el contacto se elige allá. No guarda nombres ni números.
- **Jefes que ya no aplican:** se archivan, como las misiones.

Detalles de implementación:

- Una misión convertida conserva sus días de espera, su dificultad y su plan, y sale de la lista de misiones.
- «Dejarla así» no vuelve a proponer esa misión. Sigue disponible «Convertir en jefe» al editarla.
- Los golpes tienen tamaño corto, normal o largo, que reparte la vida. Todos pagan la XP de la dificultad del jefe.
- Después del primer golpe dado solo se pueden cambiar los nombres de los golpes, no cuántos son.
- Un jefe no se edita ni se archiva mientras hay una partida suya en curso.
- Los trofeos y los cofres de jefe salen de los jefes derrotados. Por eso también los tienen los que cayeron antes de este hito.
- Con «sin cambio de misión», salir a Hoy y volver a entrar encuentra la misma misión.
- Los días que ya pasaron se cierran antes de cambiar un interruptor, con las reglas que tenían.
