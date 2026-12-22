# Documento de diseño — Hospital (versión prototipo 0.4)

## Concepto
Terror en primera persona con estética de cámara corporal: grano, marca REC, hora en pantalla, linterna. Un hospital abandonado construido sobre un viejo estudio de animación. Referencia de ritmo y estructura: juegos de terror de Roblox como "Mouse" (buscar objetos, esconderse, escapar).

## Público y plataforma
- 13+.
- Navegador, prioridad celular en horizontal. También juega con teclado y mouse.

## Personajes (nombres y diseño pendientes, deben ser originales)
- **El perro:** mascota de caricatura antigua. Sus 5 partes (cabeza, 2 brazos, 2 piernas) están escondidas en el hospital.
- **La guía:** espera en el cuarto seguro y da pistas.
- **El villano:** mascota deformada que patrulla y persigue al jugador.

## Ciclo de juego
1. Empiezas en el cuarto seguro. La guía explica el objetivo. El villano no puede entrar ahí.
2. Revisas muebles (camas, burós, excusados, lavabos, estantes, cajas) para encontrar las 5 partes. Cambian de lugar en cada partida.
3. El villano patrulla. Si te ve, grita y te persigue.
   - Caminando, él es más rápido que tú. Corriendo (infinito), tú eres más rápido.
   - Puedes esconderte en armarios. Si te vio entrar, espera afuera 3 a 5 segundos y se va lejos.
   - Si te atrapa pierdes una vida (de 3) y reapareces en el cuarto seguro. Con 0 vidas pierdes.
4. Con las 5 partes, las colocas en el símbolo del ritual del cuarto seguro.
5. El perro revive, el villano desaparece por el resto de la partida y el perro te guía a la salida. Llegar a la salida es ganar.

## Mapa
- Cuadrícula de 25 x 17 celdas: pasillos, 4 cuartos de camas, 3 baños, 3 clósets, cuarto seguro y salida.
- Todas las salas, salvo el cuarto seguro, tienen al menos dos accesos.

## Controles
- Celular: joystick a la izquierda, deslizar a la derecha para mirar, botones CORRER (alterna) y ACCIÓN (contextual: revisar, esconderse, salir, hablar, colocar).
- Computadora: WASD, mouse, Shift para correr, E para acción.

## Estado actual (validado por el dueño)
- Mecánica completa y dificultad aprobada.
- Todo es de formas grises y siluetas provisionales. Sonido generado por código.

## Pendiente (en orden)
1. Identidad: nombre del juego, nombres y diseño original de los 3 personajes, guía de estilo visual.
2. Arte: texturas del hospital y muebles, modelos 3D de personajes (con Higgsfield), animaciones.
3. Contenido: llaves y puertas cerradas, notas con la historia, más cuartos o un segundo piso, susto al ser atrapado.
4. Pruebas con 3 a 5 jugadores de 13+.
5. Publicación (itch.io).
