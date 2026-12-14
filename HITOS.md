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

- [ ] Capturar 5 tareas toma menos de 60 segundos. *Son 3 toques más escribir; falta cronometrarlo en el teléfono.*
- [x] Capturar, editar y planear dan 0 XP.
- [x] Las misiones duras piden su plan «si pasa X, entonces hago Y».

Decisiones y detalles:

- El primer jefe se crea con 3 golpes de igual tamaño y un solo plan. Aprobado por Andrés el 14 de diciembre de 2026.
- El primer uso también pregunta cuál pendiente es el más fácil, porque por ese empieza la primera mazmorra.
- La lista de todas las misiones está plegada al final de Hoy, para no crear una pantalla que sirva solo para organizar.
- Las misiones se archivan, no se borran.
- Hoy todavía no muestra el cofre (hito 5) ni «Día malo» (hito 4).
