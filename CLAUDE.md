# Hospital — instrucciones para Claude Code

Juego de terror en primera persona, estilo cámara corporal (body cam), para navegador y celular en horizontal. Público: 13+.
Diseño completo en `docs/DISENO.md`. Léelo antes de cambiar mecánicas.

## Cómo trabaja el dueño del proyecto
- Trabaja 100% desde el celular (app de Claude). No tiene computadora en el flujo.
- Prueba cada cambio jugando en GitHub Pages desde su celular. Todo cambio debe poder probarse ahí.
- Responde en español, de forma breve y directa. Sin flechas ni símbolos tipo "→".

## Arquitectura
- Sin build ni bundler: `index.html` + `style.css` + `mapa.js` (planta) + `intro.js` (cinemática de introducción) + `game.js` (lógica), en ese orden. Three.js r128 se carga desde cdnjs.
- Si `game.js` crece mucho, se puede dividir en varios archivos `.js` cargados con `<script>` en orden. No introducir npm, bundlers ni frameworks sin preguntar.
- El mapa es una cuadrícula de texto (`MAP` en `mapa.js`), 1 celda = 1 m. Leyenda en el comentario de arriba del mapa. `ROOMS` da nombre a las salas y de ahí salen los letreros de las puertas. Plano: `docs/plano.png` (actualizarlo si cambia la planta).
- Los muebles están en `FL` de `mapa.js` (tipo, x, z, pared). Son revisables si su tipo tiene nombre `n` en `FURN` y no llevan un 0 al final; son 36 a propósito, por la dificultad. Las 5 partes se reparten al azar entre ellos en cada partida.
- Velocidades en constantes: `WALK`, `RUN`, `E_PATROL`, `E_CHASE`. El dueño aprobó la dificultad actual: no cambiarlas sin pedirlo.
- Pantalla: si el celular está en vertical, `layout()` dibuja el juego girado 90° (la app de Claude no gira). Las coordenadas táctiles pasan por `gp()`. Conservar esto.

## Reglas
- Personajes y nombres deben ser 100% originales. No usar personajes, nombres ni diseños de Disney u otras marcas (ni variaciones de sus nombres).
- Contenido apto para 13+: terror y tensión sí, gore explícito no. Las "partes" son de un muñeco/peluche.
- Cada sala (excepto el cuarto seguro) debe tener al menos dos accesos, para no quedar atrapado.
- Antes de cada commit: revisar que no haya errores de JavaScript y que el mapa siga conectado.
- Mensajes de commit en español, cortos.
