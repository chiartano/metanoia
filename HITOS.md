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
- [x] Lo que no esté aprobado en su ficha se muestra con imágenes provisionales. Ya no quedan: ver «Personaje animado y accesorios».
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

### Personaje animado y accesorios

Aprobado por Andrés (14 de diciembre de 2026). Reemplaza los dibujos provisionales y la decisión de los estandartes:

- **Personaje:** un cachorro de zorro humanoide. Respira, parpadea, mueve las orejas y la cola, y la cara sigue su ánimo. Saluda con el brazo al abrir la app y al volver tras `minutos_para_saludar` (30) fuera. Cuando está contento, salta.
- **Accesorios:** 70, solo con el paso del tiempo. Cada atributo da 10, del nivel 2 al 18 o 19. Hay 9 más por días ganados, de 3 a 180, y la medalla por derrotar un jefe de Cuerpo. Lo ya ganado cuenta de una vez.
- **Lo que lleva puesto:** 28 accesorios, uno por sitio del cuerpo. Lleva el más nuevo de cada sitio, y en Personaje se elige otro o «Nada». Si gana uno nuevo en ese sitio, vuelve a ponerse el más nuevo.
- **Su cuarto:** los otros 42 se acomodan en repisas, piso y paredes, en Personaje. Ninguno reemplaza a otro. Los 3 más nuevos quedan junto a la puerta, en Hoy.
- **Etapas:** solo Cuerpo cambia la forma del cuerpo, y faltan los dibujos de las etapas 2 a 5. Mientras falten, no se anuncian.

Detalles de implementación:

- El personaje se dibuja por piezas en un lienzo, con las medidas del dibujo original (864 × 1152). Un solo reloj mueve todas las figuras y se detiene cuando ninguna se ve. Con «reducir movimiento», queda quieto.
- La camiseta viene en verde plano `#00b140` en `cuerpo`, `brazo_i` y `brazo_d`, y se tiñe del color elegido.
- Los detalles ganados antes de este cambio se conservan. Los que ya no existen en el catálogo no se muestran.
- Con más de 3 cosas nuevas a la vez, el aviso solo las cuenta: «Tu personaje ganó N cosas nuevas».

### Cómo cambiar el personaje

1. Las imágenes están en `imagenes/personaje/`, en webp con fondo transparente, con el nombre que tienen en `datos/personaje.json`.
2. En `datos/personaje.json`, `piezas` dice dónde va cada pieza sobre el lienzo de 864 × 1152. Cada accesorio dice su nivel, su nombre y su sitio. Si se lleva puesto, también sus capas; si va en el cuarto, su lugar (`[x, y, alto]`).
3. Para las etapas 2 a 5 de Cuerpo, agrega en `atributos.cuerpo.etapas` una carpeta con las mismas piezas del cuerpo.
4. Las frases de una ficha se usan cuando tiene `"aprobada": true`.
5. Ejecuta `npm run sellar` y `npm test` antes de publicar. Las pruebas revisan que cada imagen del catálogo exista.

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

## Menos prototipo (16 de diciembre de 2026)

Andrés probó la app a las 5:30 a. m. para organizar los pendientes del negocio y lo primero que pidió fue «Caminar 10 minutos». Además, la app no avisaba al terminar el tiempo y el reloj se detenía al cumplirlo.

- **Prioridad fija:** `config.personaje.prioridad` pone el negocio primero, después la habitación (Calma) y después el cuerpo. Lo que ya tuvo un inicio hoy pasa al final. Si el negocio no tiene nada anotado y no se atendió hoy, el primer pedido es anotar lo pendiente: lleva a `#captura/negocio`. Las misiones del catálogo, como caminar, ya no se proponen de entrada.
- **Plantillas en la captura** (`reglas/plantillas.js`): clientes, proveedor y obra, habitación y cuerpo. Un toque agrega la línea; las que terminan en «:» esperan el nombre del cliente. Cada una trae atributo, dificultad y un primer paso de 2 minutos, que se ve en la mazmorra.
- **Tiempo de más:** al cumplir el plan, el reloj sigue contando hacia arriba («+7:04») y la sesión guarda los minutos de verdad. La XP de la sesión sigue saliendo del plan.
- **Mientras juegas:** la pantalla se queda encendida (Wake Lock), y al minuto 5 y al final suena y vibra.
- **Avisos con la app cerrada** (`datos/avisos.js`): una PWA no puede programar avisos sola, así que se programan en ntfy.sh y los muestra la app ntfy de Android, suscrita a un tema secreto. Se activan en Ajustes. Hay 4 tipos:
  - Fin de la partida, urgente. Se cancela al terminar o salir.
  - Mensaje de la mañana (6:00 por defecto) con lo más evitado del negocio.
  - Seguimiento (10:00 por defecto) si no has empezado. Se cancela al ganar el día.
  - Regreso: pasado mañana, y se corre cada vez que abres la app. Solo llega si pasas dos días sin abrirla.
- Hoy y mañana se programan cada vez que se abre Hoy, como máximo 2 avisos del personaje al día. Solo se reenvía lo que cambió.

# Especificación v1: la casa del zorro (17 de diciembre de 2026)

La fuente única es `/mnt/project-files/metanoia/METANOIA-v1-especificacion.md` (doc «METANOIA v1, especificación»). Se construye por sus 8 hitos.

## Hito 1. Retiro y vocabulario

- [x] No queda a la vista ningún botín, cofre, ticket, título, escudo ni probabilidad.
- [x] Los datos siguen intactos y lo guardado se puede volver a encender: `CONFIG.apagado` en `config.js`.
- [x] Ninguna pantalla usa «mazmorra», «misión», «jefe» ni «botín». Revisado con un recorrido automático por recibidor, libreta, taller, salida, sala, ajustes, rescate y conversación.

Detalles:

- La barra tiene Recibidor, Libreta (+) y Sala. Ajustes se abre desde la Sala.
- Las pantallas de piezas apagadas (cofre, probabilidades, jefes) llevan al recibidor.
- Con Hardcore apagado, sus interruptores se leen como apagados, pero lo guardado no cambia.
- Con los jefes apagados, el paso pendiente de cada uno aparece como una tarea más, y el zorro lo pide como «el siguiente paso de…».
- Sin botín, el minuto 5 ya no saca del taller. Al terminar hay una salida sencilla: «Día ganado», «Tarea hecha» o «Avanzaste». La salida completa llega en el hito 3.
- Los nombres internos (rutas, archivos y datos) siguen siendo los de antes, para no tocar el motor.

## Hito 2. Recibidor

- [x] Lo primero que se ve es el zorro y el primer paso. El único número es la racha, pequeña arriba.
- [x] Volver tras días de ausencia no pasa por pantallas especiales: el zorro dice «Te esperaba» y pide lo mismo de siempre. Regreso y conversación quedan apagados con `CONFIG.apagado.regreso`.
- [x] «Lo hice en la obra» gana el día sin temporizador. Se guarda como un rescate con `origen: 'obra'`, atributo Negocio.

Detalles:

- Entrar lleva directo a lo que pide el zorro, sin pasar por la búsqueda.
- «¿Día malo? 2 minutos» y «Lo hice en la obra» se ven mientras el día no esté ganado y no haya una sesión en curso.
- La lista de tareas y su edición pasaron a la Libreta, en «Tus tareas», cada una con su Entrar. Los pasos de las tareas grandes también están ahí.
- Días ganados y racha se ven en la Sala, en «Tu camino».

## Hito 3. Taller y salida

- [x] Del aviso al reloj corriendo hay 2 toques como máximo: Entrar en el recibidor ya arranca el cronómetro (1 toque). La búsqueda al azar queda apagada con `CONFIG.apagado.ruleta`.
- [x] El piso de 5 minutos no se puede bajar desde ningún ajuste (solo vive en `config.js`), y durante la sesión no se ve ninguna meta ni cuenta hacia él: el cronómetro cuenta hacia arriba y el reloj con límite cuenta hacia el límite elegido, sin marcar el minuto 5.

Detalles:

- Por defecto el taller es un cronómetro. «Ponerle un límite» (10, 25 o 50 minutos) aparece al principio y cambia a cuenta atrás, con aviso, vibración y sonido al cumplirse.
- «Me cuesta» pregunta qué sientes (opcional) y el zorro responde con un paso. No detiene el tiempo.
- El minuto 5 gana el día en silencio. Salir antes no gana el día: el zorro dice «Casi. Un ratito más y ganamos el día.».
- Desde el minuto 5 aparecen Hecho y Avancé. Con cronómetro, Avancé no exige tiempo mínimo más allá de ese piso.
- Tras 90 minutos sin tocar nada, el zorro pregunta «¿Sigues?». Sin respuesta en 10 minutos, la sesión se cierra como Avancé en el minuto 90. Los números están en `CONFIG.taller`.
- La salida muestra «Día ganado», «Tarea hecha» o «Avanzaste», el tiempo sumado al total («+14 min · 41 h 34 min») y «¿Qué sigue?». Tras Avancé, lo escrito queda como próximo paso de la misma tarea; si no, se crea una tarea nueva en el mismo espacio.

## Hito 4. Cierre de la noche

- [x] Lo elegido en la noche es lo que trae el aviso de la mañana: «Buenos días. Lo primero: abrir la cotización de Ruiz y anotar las medidas. 5 minutos.». En el recibidor, el zorro lo pide primero («Lo primero, como quedamos anoche: …») y Entrar abre el taller con ese paso a la vista.
- [x] Cerrar el día toma menos de un minuto: tres pantallas de toques, con la tarea de mañana ya elegida y plantillas de primer paso.

Detalles:

- Pantalla nueva `#noche`, sin lugar en la barra. Se abre desde el aviso de la noche («Cerremos. ¿Qué va primero mañana?») y desde «Cerrar el día» en el recibidor, a partir de la hora elegida en Ajustes (8:00 p. m. por defecto) y mientras no se haya cerrado.
- 1 de 3, «¿Qué hiciste hoy?»: lo hecho en el taller, las tareas para marcar como terminadas con un toque y «Lo hice en la obra».
- 2 de 3, «¿Qué quedó?»: lo pendiente y un campo para anotar algo más, con plantillas de clientes.
- 3 de 3, «¿Qué va primero mañana?»: la tarea del negocio que más lleva esperando va elegida; el primer paso se escribe con plantillas («Abrir la cotización de … y anotar las medidas»). No acepta pasos vagos: menos de tres palabras, un «…» sin llenar o solo el nombre de la tarea.
- Sin cierre, el aviso de la mañana trae el primer paso de la tarea del negocio más vieja.
- Avisos por día: mañana, seguimiento y noche (tope de 3). Al cerrar, se cancela el de la noche y se reprograma el de mañana.
- Los cierres se guardan en un almacén nuevo, `cierres` (base de datos versión 3; el respaldo pasa a formato 3 y sigue leyendo los anteriores).

## Hito 5. Avisos del zorro

- [x] «Voy» abre el taller con el reloj corriendo: el botón abre `#respuesta/<aviso>.voy`, que anota la respuesta y entra al taller, donde el cronómetro arranca solo.
- [x] Nunca llegan más de 3 avisos en un día: mañana, recordatorio y noche. La búsqueda ocupa el lugar del recordatorio. Probado con todas las combinaciones en `tests/avisos.test.js`. El aviso de «Tiempo cumplido» no cuenta: solo llega si tú le pusiste límite a la sesión.
- [x] Contestar un aviso queda registrado aunque no se abra la app: «Hoy no puedo» publica la respuesta en un segundo tema de ntfy (`<tema>-r`) con 71 horas de espera, así ntfy la guarda casi 3 días. La app la copia al abrirse (almacén `respuestas`, base de datos versión 4).

Detalles:

- Cada aviso lleva la cara del zorro (`iconos/icono-192.png`) y sus botones: mañana «Voy · Hoy no puedo · Me cuesta», recordatorio «Voy · 2 minutos», noche «Cerrar el día» y búsqueda «Algo pequeño». Tocar el aviso también cuenta como respuesta.
- «Hoy no puedo»: al abrir la app, el zorro dice «Está bien, sin reproche. ¿2 minutos y ganamos el día?» y lleva al rescate.
- «Me cuesta» abre la pregunta de qué te frena sobre lo que pide el zorro hoy, y propone un paso más pequeño. La respuesta queda guardada para la revisión de los domingos.
- Cada vez que se abre, la app deja programados 3 días. Si para pasado mañana no ha vuelto, el recordatorio de ese día es la búsqueda: «Te esperaba. Algo pequeño y ganamos el día.».
- Baja automática: si los últimos 3 avisos que llegaron no tuvieron respuesta, se programa uno solo al día. Contestar cualquiera vuelve a lo normal la siguiente vez que se abre la app.
- Vigilante: `.github/workflows/vigilante.yml` corre a las 7:30 a. m. de Colombia. Si ya no queda ningún aviso por llegar (la app lleva unos 3 días cerrada), manda una búsqueda, como máximo una al día. Necesita el secreto `NTFY_TEMA` en GitHub; sin él no hace nada.

## Arreglo: racha honesta y un día más (18 dic, pedido de Andrés)

- La racha que se ve son días ganados seguidos de verdad (`diasSeguidos` en `reglas/racha.js`). Antes, un día perdido no se contaba hasta volver a ganar, la racha solo bajaba a la mitad y los escudos (apagados) seguían cubriendo días. Por eso decía «2 días» sin haber entrado ayer ni antier.
- Un día sin ganar deja la racha en cero. Días ganados, el cuarto y el tiempo total nunca bajan. La regla «perder un día nunca reinicia nada» del hito 6 queda para esas medidas, no para la racha.
- En el recibidor: «3 días seguidos. Hoy va el 4» mientras hoy está en juego.
- La primera vez que se abre en el día pasa la hoja: la fecha de la última visita se va, llega la de hoy y el zorro dice «Un día más».
- Al ganar el día, la salida muestra la racha subiendo: el número de ayer se va y llega el de hoy.

## Hito 6. Reglas

- [x] Tres días seguidos de sesiones de 5 o 6 minutos en la misma tarea hacen que el zorro pregunte por ella: «¿Está muy grande o poco clara?». Con «Muy grande» se escribe el pedacito más pequeño; con «Poco clara», cómo se vería terminada. Queda como primer paso de la tarea. Números en `CONFIG.encogimiento`.
- [x] Perder un día nunca reinicia nada de lo acumulado: días ganados, cuarto y tiempo total solo suben. La racha sí vuelve a cero, por decisión de Andrés (18 dic): debe contar días seguidos de verdad.

Detalles:

- La conversación sobre qué frena ahora ocurre dentro del recibidor, en el lugar del pedido, sin pantalla aparte. Se abre con «Me cuesta» (debajo de Entrar o desde el aviso de la mañana), sola tras 2 días sin ganar («Te esperaba. ¿Qué te frenó estos días?») o con una tarea encogida. Mientras se conversa, Entrar se esconde.
- Se responde con un toque y el zorro propone un paso más pequeño, con «Entrar 5 minutos». «Pasó algo» lleva al rescate de 2 minutos. «Ahora no» la cierra por ese día.
- Las respuestas se guardan en `evitaciones` (una por día, y otra para la tarea encogida) para la revisión de los domingos.
- Días ganados es la medida que nunca baja; se ve en la Sala y en la hoja del día nuevo.

## Arreglo: el taller según la revisión de Andrés (18 dic)

- El tiempo queda pequeño y tenue, con «llevas» delante para que no se lea como cuenta atrás.
- Lo que se construye se ve: una planta crece en su maceta junto al zorro mientras trabajas (hojas en los minutos 1, 4, 8, 13, 19 y 25; flor a los 30). Nunca se marchita. En el hito 7 pasa al cuarto.
- «Salir» está pequeño y al fondo, y solo mientras hace falta. «Me cuesta» y «Ponerle un límite» son botones con borde e icono.
- En el taller no está la barra de navegación.
- El primer paso sale de la tarea cuando no tiene uno: «Anotar…» da «Abre donde los llevas y anota solo el primero.» (`pasoParaTarea` en `ia/sin-ia.js`). La frase genérica de la emoción ya no reemplaza al primer paso.
- Encabezado centrado, el «+» de la barra con más contraste y el fondo de la página del mismo color que la pantalla.

## Hito 7. Cuarto y sala

- [x] Cada día ganado cambia el cuarto, y lo que aparece no es predecible: cada sesión que contó (y cada día ganado sin sesión, como «Lo hice en la obra») tira un accesorio al azar entre los que faltan (`reglas/piezas.js`). La primera pieza del día sale del cuarto. Con la XP apagada, los accesorios ya no llegan por nivel ni por días.
- [x] La revisión de los domingos muestra los días ganados de la semana, lo que avanzó del negocio (sesiones, minutos y tareas terminadas) y las razones de evitación más repetidas (`#revision`, `reglas/revision.js`). Los domingos aparece en el recibidor; siempre está en la Sala.

Detalles:

- Las tiradas empiezan desde la primera vez que se abre esta versión: las sesiones de antes no tiran. Lo que salió queda en `personaje.piezas`.
- La Sala muestra días ganados, días seguidos y tiempo construido, y «Tu repisa»: la planta de cada sesión, del tamaño que alcanzó. Las de 30 minutos o más florecen.
- La salida dice «Tu planta quedó en la repisa de la Sala» y nombra la pieza nueva.
- Los premios raros y legendarios siguen pendientes de diseño: por ahora la tirada da solo comunes.

## Hito 8. Luz y musgo

- [x] A las 5:30 el recibidor no deslumbra: de 4 a 7 am la escena usa una paleta de madrugada más oscura y apagada (también la barra del teléfono). De 7 a 7 pm es de día; desde las 7 pm, o desde la hora del cierre si es antes, la luz es cálida como en el cierre (`reglas/ambiente.js`, `CONFIG.ambiente`).
- [x] Cada inicio limpia musgo de forma visible: el musgo cubre piedras según lo pendiente del negocio y cuánto lleva esperando; cada inicio de hoy quita el 35% del que queda. Al volver al recibidor, las piedras se destapan una a una (`CONFIG.musgo`, `metanoia-musgo` en localStorage recuerda lo último visto).

Detalles:

- Arreglado de paso: «Entrar» se montaba sobre los enlaces de abajo cuando había tres. Ahora se apoya siempre encima de ellos.

## Revisión pantalla por pantalla: salida (18 de diciembre de 2026)

Por la revisión de Andrés de la pantalla de recompensa:

- Dos acciones del mismo tamaño y en letra normal: «Empezar otra tarea» (fuerte) y «Volver al recibidor» (con borde). De noche se invierten, para cerrar en calma.
- «¿Qué sigue?» pasó a ser una pastilla discreta, «Anotar el próximo paso»: el zorro lo usa al día siguiente.
- El premio se nombra con calidez y con su causa: «Ganaste / Pin de estrella / Por ganar el día».
- Lo ganado brilla en su sitio y el encuadre se acerca a él una vez. Lo del cuarto cae al lado del zorro.
- Todo centrado en un solo eje; la letra con serifa queda para títulos y el nombre del premio.
- En el mundo de luz, el + se ve oscuro para no perderse.

## Revisión pantalla por pantalla: recibidor y Sala (18 de diciembre de 2026)

Recibidor:
- Lo que pide el zorro es una nota redonda con cola hacia él; el texto arriba y la acción aparte: «Vamos →» como botón y «Otra» para cambiar de tarea antes de entrar (Entrar sigue a la elegida).
- «Entrar» tiene un umbral: un arco translúcido sobre el escalón, que es lo único tocable.
- La racha va en una cápsula que lleva a la Sala.
- El + es discreto en los mundos oscuros (arco del color del muro, + en lila) y se invierte en el de luz.

Sala, en tres zonas con su fondo:
- Tu progreso: cifras en una sola línea («1 día ganado», en singular), la revisión como tarjeta y la repisa.
- Tu personaje y su cuarto: antes y después, un vestidor plegable (color y lo que lleva puesto) y el cuarto, sin el «de 70».
- Lo que evitas: los inicios por semana y por qué evito juntos; sin respuestas, invita a hablarlo.

## Recibidor replanteado: un umbral sin deuda (18 de diciembre de 2026)

Andrés vio cuatro modelos mentales en la misma pantalla (negociar 5 minutos, dos puertas, «día ganado» bajo un Entrar genérico y «Me cuesta» como letra pequeña). Ahora:
- Arriba no hay racha: vive en la Sala. La hoja «Un día más» de la primera entrada se mantiene.
- Una sola puerta. El globo es el contenido de la puerta, sin «Vamos»: «¿Abrimos con «X»?» y «Un primer movimiento. Sin reloj.». Entrar lleva a esa tarea; si el pedido es del catálogo, la crea al entrar (`escena` acepta un destino que se prepara).
- Sin ruleta: «No es esta» pregunta «Me bloquea» (abre la conversación para hacerla más pequeña) u «Hoy prefiero otra cosa» (hasta 3 tareas a la vista y «Anotar otra tarea»).
- «Me cuesta entrar» es un botón lateral del ancho de la puerta. Abre en el globo: «Solo quiero mirar el cuarto», «La tarea me bloquea» y «Hoy no puedo». Este último ofrece «Cerrar por hoy» (descanso del día en `localStorage`, sin puerta, sin el aviso de seguimiento, con «Cambié de idea») o «Hacer algo de 2 minutos». El aviso «Me cuesta» de ntfy (`#hoy/cuesta`) abre este menú.
- Día ganado, estado propio: «Hoy ya está ganado. Puedes entrar sin obligación o cerrar aquí.», la tarea que tocaría, Entrar con la nota «sin presión» y «Solo ver mi cuarto» como puerta lateral.
- «¿Día malo? 2 minutos» salió del pie: está dentro de «Me cuesta». Abajo quedan «Lo hice en la obra», «Cerrar el día» de noche y la revisión los domingos.
- Fuera los «5 minutos» de lo que dice el zorro, de los avisos de ntfy, de «Entrar con ese paso» en la conversación y de los pasos por emoción.
- El + de la barra se llama «Nueva tarea» y tiene el tamaño de los otros dos.

## Assets dibujados de Andrés en el recibidor (19 de diciembre de 2026)

- Andrés mandó el muro de piedra con suelo, la puerta en cuatro momentos (cerrada, entreabierta, abriéndose, abierta), botones verdes con dorado y un ícono con el zorro asomado. Se recortaron los fondos y viven en `imagenes/escena/` y `iconos/`.
- El muro (con espejos a los lados) y la puerta reemplazan el dibujo geométrico; el vano sigue en `contorno` y `CAJA_VANO` para las otras pantallas.
- La puerta muestra un momento según los inicios de hoy: 0 entreabierta, 1-2 abriéndose, 3 o más abierta. Cerrada solo con el día en descanso. Al entrar pasa por los momentos que faltan.
- El musgo ahora es un velo verde sobre el muro, hasta 45 %, que se aclara con cada inicio. La madrugada y la noche oscurecen y calientan las imágenes con un filtro.
- Entrar usa la placa en arco con hojas doradas, la puerta lateral usa la pastilla y el + de «Nueva tarea» va sobre la moneda redonda. El botón cuadrado queda guardado para botones de ícono.
- El personaje sigue de frente: con 85 capas de accesorios, cada dirección nueva multiplicaría el dibujo.

## Recibidor en estilo ilustrado, con pincel y desgaste (19 de diciembre de 2026)

- Originales en /mnt/project-files/metanoia/assets-andres/. Andrés mandó una hoja con la barra de navegación (tabla de madera, arco y casa en activo e inactivo y el medallón «Nueva tarea»), la nota de papel, la placa verde de Entrar, la tabla de madera de «Me cuesta entrar» y el papelito de «Lo hice en la obra». Se recortaron a `imagenes/escena/`.
- La nota del zorro es el papel rasgado con cola (`border-image`, crece con el texto). El título va con serifa y la segunda línea en cursiva. «No es esta» es una pastilla con flechas en círculo.
- Entrar usa la placa verde con esquinas cortadas. «Me cuesta entrar» y «Solo ver mi cuarto» usan la tabla de madera (con una mano en «Me cuesta entrar»). Los enlaces del pie van en papelitos rasgados, con ✓ en «Lo hice en la obra».
- La barra es la tabla de madera (tapas originales y el centro estirado como veta). Los íconos dibujados se encienden con `aria-current` y el medallón sube sobre la escena.
- Quedaron fuera la placa en arco y la pastilla del día anterior.

## Zorro nuevo de Andrés, por piezas (19 de diciembre de 2026)

- Andrés eligió que se recortara su zorro de 6 poses (original en /mnt/project-files/metanoia/assets-andres/zorro-6-poses.jpg). Se usó la pose base. La cabeza se escaló con la distancia entre los ojos (141 del lienzo) y el cuerpo con el alto de cuello a pies; todo en las unidades de siempre (864 × 1152, pies en 432, 1046).
- Ojos, cejas y boca se sacaron de la cabeza y el hueco se rellenó con pelaje (inpaint); la boca sigue dibujada en código. Las orejas se cortan en su base para doblarse.
- La camiseta pasa al verde clave para teñirse, con la franja clara de los hombros y sin tocar los contornos (que quedan oscuros en cualquier color). El cuerpo se guarda sin pérdida: con pérdida, el verde se corría al jean.
- Cada manga se corta por su dobladillo medido; el brazo empieza justo debajo y lleva un trozo oculto bajo la manga para cuando sube. El derecho es el espejo del izquierdo, 17 unidades más adentro (`BRAZO_D_ADENTRO`).
- Puntos nuevos del muñeco (hombro, codo, mano, base de la oreja, boca, cola) y colores de la cola tomados del dibujo. Muñequeras, pulsera y reloj se movieron a la muñeca nueva.
- Color nuevo «Azul noche» (#2f3652), el primero de la lista, igual al dibujo. Lo guardado por el usuario no cambia.

## Poses dibujadas en vez de movimientos por código (19 de diciembre de 2026)

- Andrés vio raros el salto, el estirón y los brazos que se doblan. Ahora el cuerpo no se deforma: solo parpadea, mueve un poco las orejas (60 % del ángulo de antes) y la cabeza respira 1 px.
- Sus poses Saludando, Inhalando y Exhalando entran enteras (`pose_saludo`, `pose_inhala`, `pose_exhala`). Se alinearon con la base por las piernas y la cabeza (SIFT + similitud), con la cabeza a la escala de las piezas y la camiseta en verde clave. Los pies van aparte para que sirvan los tenis.
- `POSES` en dibujo-personaje.js dice cómo se mueve lo de la cabeza en cada pose y dónde queda la muñeca levantada del saludo. Celebrar es saludar contento. Respirar hondo alterna inhala y exhala cada 3 s.
- La cola es la de su dibujo (`cola.webp`), girando unos grados desde su raíz.
- Lo rosado de 37 accesorios y objetos se pasó a mostaza, musgo o azul noche, con sus sombras. El mechón de la banda quedó del color del pelo nuevo.
- Scripts: /mnt/project-files/metanoia/herramientas/ (zorro-por-piezas.py, poses-enteras.py, cola.py, sin-rosado.py).

## El zorro pasa a 13 poses dibujadas (20 de diciembre de 2026)

- Hojas originales: /mnt/project-files/metanoia/assets-andres/poses-13-{a,b,c,d}.jpg. Scripts en /mnt/project-files/metanoia/herramientas/ (p13_*.py).
- Cada pose se recorta sin fondo ni sombra y se iguala con la base: el cuerpo por el largo de cuello a pies (las hojas venían a escalas distintas) y la cabeza por la distancia entre los ojos, escalada desde la barbilla (en otras hojas la cabeza venía hasta 13 % más grande). Estirándose no se separa la cabeza (los puños la tocan) y se reparte la diferencia.
- Se guardan con pérdida (unos 80 KB cada una) y con la máscara de la camiseta aparte; `tenir` usa la máscara y conserva las sombras con la mediana de luz de la camiseta.
- dibujo-personaje.js se reescribió: ánimo → pose, parpadeo con «cerrados» solo en la base, saludo de 2 cuadros cada 0,3 s, celebrar = «celebra», tocar = saludar, gestos: estirarse y flexión una vez, caminar 4 pasos cada 8 s, respirar hondo alterna inhala y exhala cada 3 s.
- Accesorios: medidas viejas llevadas a cada pose. Cabeza por la nariz y la inclinación; cuerpo con una sola matriz; muñecas medidas a mano por pose; los tenis por pie, siguiendo al que se levanta; lo que agarra la mano se oculta si esa mano está arriba u ocupada.
- Se borraron las piezas del muñeco (cuerpo, brazos, cabeza, ojos, cejas, orejas, pies, cola).

## Los 28 accesorios redibujados por Andrés (20 de diciembre de 2026)

- Hojas originales: /mnt/project-files/metanoia/assets-andres/accesorios/hoja1..4. Scripts en /mnt/project-files/metanoia/herramientas/accesorios/ (cajas, cortar, farol, capas, prep, colocar, json_upd, pos.json).
- Cada «asset suelto» se recorta sin fondo (relleno desde el borde y huecos de papel). Se colocan pensando en el lienzo de la pose base (`pos.json`: centro, ancho y giro) y `colocar.py` los lleva a las unidades viejas, así las matrices de cada pose siguen sirviendo.
- Arreglos: la banda sin el arco de atrás (y sin el mechón aparte: trae el suyo); pañuelo, pañoleta y audífonos sin la parte que va detrás del cuello; las correas de la cámara estiradas hasta el cuello; el reloj acostado; el lápiz en espejo; el bastón en espejo para que el mango quede detrás de la mano.
- Al farol se le quitó la pata dibujada y se le dibujó el asa entera.
- Capas en dos partes: atrás va la capa entera y delante solo el cuello. La capa corta ahora también tiene parte de atrás (`capa_corta_atras`). La «parte trasera» de la capa larga no se usa porque el zorro siempre mira de frente.
- Lo que agarra la mano se dibuja dos veces: entero detrás de la mano y, de los dedos para abajo (`DEDOS`), delante del cuerpo y la cola.
- La medalla sigue siendo la vieja: no venía en las hojas.
