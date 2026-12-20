# METANOIA: estado al 19 de diciembre de 2026

Lee esto primero si continúas el trabajo en un chat nuevo.

## Dónde está todo

- **App:** PWA en el repo GitHub `chiartano/metanoia`. Está publicada en https://chiartano.github.io/metanoia/ y cada push a `main` la publica.
- **Especificación (fuente única):** `/mnt/project-files/metanoia/METANOIA-v1-especificacion.md`, con la casa del zorro y 8 hitos.
- **Bitácora técnica de lo hecho:** `HITOS.md` en el repo. Allí está, por hito, qué se marcó como hecho y qué se decidió.
- **Capturas recientes:** `/mnt/project-files/metanoia/capturas/`. Ojo: usan datos de prueba, no los del celular de Andrés.
- **Antes de publicar:**
  - Corre `npm run sellar`, que sella el `sw.js`, y luego `npm test`. Hoy pasan 187 de 187 (18 dic, tras el replanteo del recibidor).
  - `tests/config.test.js` exige que cada número de `reglas/config.js` cambie la "fotografía". Si agregas un número, súmalo ahí.
  - Para probar en local: `node herramientas/servir.js` (puerto 5173) y Playwright con Chrome en `/usr/bin/google-chrome`.

## Lo hecho

Los 8 hitos de la especificación v1 están publicados:

1. Retiro y vocabulario: botín, cofre, XP, jefes, ruleta, etc. quedan apagados con `CONFIG.apagado` y sin borrar datos (e15fbfa).
2. Recibidor con una sola cosa, racha y "Lo hice en la obra" (c2303b8).
3. Taller con cronómetro y salida con tiempo total (b4d5b7a).
4. Cierre de la noche, ruta `#noche`, con el primer paso de mañana (eb83d7d).
5. Avisos del zorro por ntfy.sh con botones, tope de 3 al día y vigilante en GitHub Actions (89341ee).
6. Detector de encogimiento y conversación dentro del recibidor (456d48b).
7. Una pieza al azar por sesión, repisa de plantas en la Sala y revisión de los domingos en `#revision` (c3582b8).
8. Luz según la hora (madrugada tenue de 4 a 7, noche cálida desde las 7 pm o la hora del cierre) y musgo que se limpia con cada inicio (a2f0b65).

Arreglos pedidos por Andrés:

- **Racha honesta** (dbe59a3): solo cuenta días ganados seguidos de verdad y vuelve a 0 si pierde uno, sin escudos. La primera entrada del día muestra la hoja de "Un día más".
- **Taller** (7aa76ec): tiempo pequeño y tenue, planta que crece, ayudas como pastillas, primer paso concreto según el verbo de la tarea, Salir discreto abajo y sin barra.

Revisión pantalla por pantalla, que es la fase actual:

- **Recompensa / salida** (a8af18e):
  - Dos acciones del mismo tamaño en letra normal: "Empezar otra tarea" va fuerte de día y "Volver al recibidor" va fuerte de noche.
  - "Anotar el próximo paso" quedó como pastilla.
  - El premio se muestra como "Ganaste / Nombre / Por ganar el día".
  - Lo ganado brilla en su sitio y el encuadre se acerca a eso. Lo del cuarto cae al lado del zorro.
- **Recibidor**, segunda ronda (replanteo completo, ver HITOS.md):
  - Sin racha arriba y sin "5 minutos". Una sola puerta: el globo dice "¿Abrimos con «X»?" y "Un primer movimiento. Sin reloj.", sin "Vamos".
  - "No es esta" en vez de "Otra": "Me bloquea" o "Hoy prefiero otra cosa" (lista corta, sin ruleta).
  - "Me cuesta entrar" es botón lateral y abre: mirar el cuarto, la tarea me bloquea, hoy no puedo (descanso del día o 2 minutos).
  - Día ganado tiene su estado: "Hoy ya está ganado…", "Entrar sin presión" y "Solo ver mi cuarto".
  - El + de la barra dice "Nueva tarea" y es del tamaño de los otros.
- **Assets de Andrés** (19 dic): muro de piedra, puerta en 4 momentos, botones verdes con dorado e ícono del zorro asomado, en `imagenes/escena/` e `iconos/`. Ver HITOS.md.
  - Decisión: el zorro queda de frente con gestos breves, sin 4 u 8 direcciones.
- **Estilo ilustrado** (19 dic, segunda hoja de Andrés): nota de papel rasgado, placa verde para Entrar, tabla de madera para "Me cuesta entrar", papelitos en el pie y barra de madera con arco, casa y medallón dibujados.
- **Zorro nuevo** (19 dic): la pose base del zorro de 6 poses de Andrés, recortada por piezas para el muñeco (cabeza, orejas, ojos, cejas, cuerpo, brazos, pies). Los accesorios siguen encajando. Color nuevo de camiseta "Azul noche" (el primero de la lista): Andrés debe elegirlo en el vestidor para que coincida con su dibujo. Las otras 5 poses quedan guardadas (podrían servir para un ejercicio de respiración); el saludo y la respiración se animan en código.
- **Poses dibujadas** (19 dic, tras la crítica de Andrés): el zorro ya no salta, no se estira ni dobla los brazos. Saludar (y celebrar) es su pose "Saludando"; respirar hondo en el taller alterna sus poses "Inhalando" y "Exhalando". La cola es la suya, recortada, y apenas se mece. Los gestos estirarse, caminar, balancearse y flexión quedan quietos hasta tener sus poses.
  - Lo rosado de los accesorios pasó a mostaza, musgo o azul noche mientras él los redibuja.
  - Lista de assets pedida: doc https://claude.ai/artifact/YGTpQKPAjmSRY9XdRF5sxi (11 poses y caras, 28 accesorios, 42 objetos del cuarto, reglas y paleta).
- **Zorro de 13 poses** (20 dic): Andrés mandó 13 poses (base, ojos cerrados, contento, concentrado, cansado, pidiendo, saludo en 2 cuadros, celebrando, estirándose, caminando en 2 cuadros, músculo). El muñeco por piezas se retiró: cada ánimo es una pose, parpadea con "ojos cerrados", saluda alternando 2 cuadros, celebra con los brazos arriba, y los gestos aprendidos son poses (estirarse, caminar, músculo, respirar hondo). Cabezas y cuerpos igualados para que no salte al cambiar.
  - La camiseta se tiñe con una máscara por pose (`pose_x_ropa.png`). Los accesorios se llevan a cada pose con matrices (`POSES` en dibujo-personaje.js); los de muñeca y mano se ocultan cuando esa mano está ocupada.
  - Inhalar/exhalar siguen siendo de la hoja vieja (igualados): si Andrés los manda en el estilo nuevo, se cambian.
- **Sala** (da3b864):
  - Tres zonas: Tu progreso, Tu personaje y su cuarto, y Lo que evitas.
  - Cifras en una línea y en singular.
  - Vestidor plegable.
  - "Por qué evito" vacío invita a hablarlo.
  - El cuarto ya no muestra el "de 70".

## Cómo trabaja Andrés en esta fase

- Manda una captura de una pantalla con una crítica detallada en puntos (A, B, C…).
- Se aplican todos los puntos, se publica y se le devuelven capturas.
- Lo que le gusta:
  - Una sola acción primaria.
  - La serifa solo para títulos.
  - Un eje único en la pantalla.
  - Recompensas visibles e inmediatas, con su causa ("como carita feliz de niño").
  - Respuestas cortas, en español y desde el celular.
- Al mandarle capturas, avisa que usan datos de prueba. Él confundió el pin ausente y el "4 de 70" con sus datos reales.

## Lo que falta probar en su Android

- Que "Voy" en un aviso abra la app instalada y no el navegador.
- Las pantallas nuevas en su celular: recompensa, recibidor replanteado (tres estados, "Me cuesta entrar" y los assets dibujados) y Sala en zonas.
- Que el ícono nuevo se vea bien al reinstalar la app (Android guarda el viejo hasta reinstalar).
- Que la luz a las 5:30 no deslumbre y que el musgo se limpie al volver de una sesión.
- Que en la Sala el zorro lleve lo mismo que en el recibidor, como la camisa y el pin.
- El zorro nuevo en su celular, con "Azul noche" elegido en el vestidor.

## Pendiente

0. Poses listas (20 dic). Los 27 accesorios redibujados ya están puestos (20 dic; falta la medalla, que sigue siendo la vieja). Faltan los 42 objetos del cuarto redibujados; cuando lleguen, ubicarlos.

1. En el taller, "Hecho" o "Avancé" aparecen desde el minuto 5 y el día se gana ahí (`CONFIG.mazmorra.minutos_libres`). Andrés pidió una sesión con cierre positivo ("Terminé por ahora") y no solo el reloj: pendiente de su visto bueno.
2. Seguir la revisión pantalla por pantalla. Faltan, entre otras: Libreta/captura (+), taller (ya tuvo una ronda), cierre de la noche, revisión de la semana, rescate (2 minutos), Ajustes y primer uso.
3. Diseñar los premios raros y legendarios. Los 70 accesorios actuales quedan como comunes porque a él no le gustan para premios mayores. También conviene revisar la curva para que el cuarto no se vea vacío las primeras semanas.
4. El secreto `NTFY_TEMA` en GitHub, que el vigilante de las 7:30 am necesita. Puede ponerlo él en https://github.com/chiartano/metanoia/settings/secrets/actions/new o mandar el tema.
5. La barra negra de Android abajo no se puede cambiar desde la app. Se quita si él activa la navegación por gestos en su celular.
