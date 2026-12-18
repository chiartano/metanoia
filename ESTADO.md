# METANOIA: estado al 18 de diciembre de 2026

Lee esto primero si continúas el trabajo en un chat nuevo.

## Dónde está todo

- **App:** PWA en el repo GitHub `chiartano/metanoia`. Está publicada en https://chiartano.github.io/metanoia/ y cada push a `main` la publica.
- **Especificación (fuente única):** `/mnt/project-files/metanoia/METANOIA-v1-especificacion.md`, con la casa del zorro y 8 hitos.
- **Bitácora técnica de lo hecho:** `HITOS.md` en el repo. Allí está, por hito, qué se marcó como hecho y qué se decidió.
- **Capturas recientes:** `/mnt/project-files/metanoia/capturas/`. Ojo: usan datos de prueba, no los del celular de Andrés.
- **Antes de publicar:**
  - Corre `npm run sellar`, que sella el `sw.js`, y luego `npm test`. Hoy pasan 187 de 187.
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
- **Recibidor** (da3b864):
  - La burbuja es una nota redonda con "Otra" para cambiar de tarea y "Vamos →".
  - "Entrar" tiene un umbral translúcido, que es lo único tocable.
  - La racha va en una cápsula que lleva a la Sala.
  - El + es discreto en lo oscuro.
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
- Las pantallas nuevas en su celular: recompensa, recibidor con "Otra" y umbral, y Sala en zonas.
- Que la luz a las 5:30 no deslumbre y que el musgo se limpie al volver de una sesión.
- Que en la Sala el zorro lleve lo mismo que en el recibidor, como la camisa gris y el pin.

## Pendiente

1. Seguir la revisión pantalla por pantalla. Faltan, entre otras: Libreta/captura (+), taller (ya tuvo una ronda), cierre de la noche, revisión de la semana, rescate (2 minutos), Ajustes y primer uso.
2. Diseñar los premios raros y legendarios. Los 70 accesorios actuales quedan como comunes porque a él no le gustan para premios mayores. También conviene revisar la curva para que el cuarto no se vea vacío las primeras semanas.
3. El secreto `NTFY_TEMA` en GitHub, que el vigilante de las 7:30 am necesita. Puede ponerlo él en https://github.com/chiartano/metanoia/settings/secrets/actions/new o mandar el tema.
4. La barra negra de Android abajo no se puede cambiar desde la app. Se quita si él activa la navegación por gestos en su celular.
