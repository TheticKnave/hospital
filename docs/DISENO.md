# Documento de diseño — Hospital (versión prototipo 0.5)

## Concepto
Terror en primera persona con estética de cámara corporal: grano, marca REC, hora en pantalla, linterna. Un hospital abandonado construido sobre un viejo estudio de animación. Referencia de ritmo y estructura: juegos de terror de Roblox como "Mouse" (buscar objetos, esconderse, escapar).

## Público y plataforma
- 13+.
- Navegador, prioridad celular en horizontal. También juega con teclado y mouse.

## Historia
- El jugador es un explorador urbano que graba lugares abandonados con su cámara corporal para su canal.
- Recibe un mensaje anónimo con la ubicación del Hospital San Elías del Valle, cerrado desde hace 30 años y construido sobre un antiguo estudio de animación. Dice: "Él sigue ahí. Ayúdalo a salir." Trae la foto de un viejo muñeco de perro de caricatura.
- Va esa noche. Al entrar, la puerta se azota y no abre. Una voz suave en su radio lo guía al cuarto con luz, que es el cuarto seguro.

## Cinemática de introducción
Es el video `media/intro.mp4`, a pantalla completa y con sonido. Al terminar empieza el juego en el cuarto seguro.

- Sale sola la primera vez en cada dispositivo, al tocar EMPEZAR. Se guarda en localStorage (`hospital_video_visto`) al terminarla o saltarla. JUGAR OTRA VEZ no la repite.
- "Ver introducción", en la pantalla de inicio, la vuelve a mostrar y luego empieza el juego.
- SALTAR está siempre visible y lleva directo al juego. En computadora también funciona Escape.
- El video va dentro de `#app`, así que gira con `layout()`. Se ve completo, sin recortes: si la pantalla es más ancha que el video, quedan franjas negras. En iPhone no abre el reproductor del sistema (`playsinline`).
- Si se cambia de app, el video se pausa y sigue al volver. Si el sistema no lo deja seguir solo, pide tocar la pantalla.
- Para cambiarlo basta con reemplazar el archivo. Conviene MP4 con video H.264 y audio AAC, que funciona en todos los celulares, y que pese poco.

### Respaldo
Si el video falta, falla o pasa 10 segundos sin avanzar, sale la cinemática anterior con las mismas reglas. Dura 35 segundos y está en `intro.js`, hecha con formas simples en el mismo motor. Todo el sonido es de Web Audio.
1. Mensaje (5 s): pantalla negra, notificación y texto letra por letra, con la foto del muñeco.
2. Camino (8 s): noche, viento y grillos. Avanza por la tierra hacia la reja oxidada, con el hospital al fondo y una sola ventana iluminada.
3. Reja (6 s): la empuja, rechina, camina a la entrada y enciende la linterna.
4. Vestíbulo (8 s): la puerta se azota detrás, gira, jala y no abre. Se oye un graznido lejano, el mismo del villano.
5. Radio (5 s): estática y la voz suave: "Por aquí. Ven al cuarto con luz. Aquí estás a salvo." Se enciende una luz al fondo del pasillo.
6. Fundido a negro (3 s) y empieza el juego en el cuarto seguro.

- Conserva grano, REC, hora y vaivén al caminar, y lleva subtítulos. La hora termina en 02:13:07, donde empieza el juego.
- La voz de la radio es un murmullo sintetizado; el texto se entiende por el subtítulo. Lo que dice el jugador va solo en subtítulo.
- La foto del perro es provisional, hasta definir su diseño.
- Los tiempos están en `T1` a `FIN`, los textos en `SUBS` y los sonidos en `CUES`.

## Personajes (nombres y diseño pendientes, deben ser originales)
- **El perro:** mascota de caricatura antigua. Sus 5 partes (cabeza, 2 brazos, 2 piernas) están escondidas en el hospital.
- **La guía:** espera en el cuarto seguro y da pistas.
- **El villano:** mascota deformada que patrulla y persigue al jugador.

## Ciclo de juego
1. Empiezas en el cuarto seguro. La guía explica el objetivo. El villano no puede entrar ahí.
2. Revisas muebles (camas, burós, excusados, lavabos, escritorios, archiveros, estantes, cajas) para encontrar las 5 partes. Cambian de lugar en cada partida.
3. El villano patrulla. Si te ve, grita y te persigue.
   - Caminando, él es más rápido que tú. Corriendo, tú eres más rápido, pero la estamina se agota y puedes tropezar (ver Estamina y Tropiezos).
   - Puedes esconderte en armarios. Si te vio entrar, espera afuera 3 a 5 segundos y se va lejos.
   - Si te atrapa pierdes una vida (de 3), hay un susto de 1.5 segundos y reapareces en el cuarto seguro. Con 0 vidas pierdes.
4. Con las 5 partes, las colocas en el símbolo del ritual del cuarto seguro.
5. El perro revive, el villano desaparece por el resto de la partida y el perro te guía a la salida. Llegar a la salida es ganar.

## Mapa
- Un piso de 75 x 51 m (cuadrícula de 1 m). Plano en `docs/plano.png`.
- Tres pasillos principales unidos por dos transversales, con letreros en las puertas.
- Hospitalización: 6 habitaciones con baño compartido, ropería, enfermería y descanso médico.
- Cirugía: 3 quirófanos, esterilización, vestidores y recuperación.
- Imagenología: rayos X, tomografía, sala de control y almacén médico.
- Urgencias: triage, consultorio 2 y sala de urgencias con cubículos. La salida es su puerta de ambulancias.
- Centro: recepción, farmacia, laboratorio, terapia intensiva, consultorio 1 y baños públicos.
- Administración: 2 oficinas, dirección, sala de juntas y archivo.
- Servicios: comedor, cocina, lavandería y morgue, con pasillo trasero.
- 12 armarios para esconderse, cada uno en una sala distinta y al menos uno por zona.
- La capilla es el cuarto seguro: ahí están la guía y el símbolo del ritual.
- Todas las salas, salvo el cuarto seguro, tienen al menos dos accesos.

## Controles
- Celular: joystick a la izquierda, deslizar a la derecha para mirar, botones CORRER (alterna) y ACCIÓN (contextual: revisar, esconderse, salir, hablar, colocar).
- Computadora: WASD, mouse, Shift para correr (mantener), E para acción.

## Estamina
- Correr gasta la barra: llena alcanza para 6 segundos seguidos. Con CORRER encendido pero sin moverse no se gasta.
- Al dejar de correr hay 1 segundo de espera y luego se recarga. De vacía a llena: 8 segundos caminando, 5 quieto, 3 escondido en un armario o en el cuarto seguro.
- Agotamiento: si llega a cero, no se puede correr hasta recuperar el 35%. La barra se pone roja, el botón CORRER se apaga y se ve desactivado, y se escucha una respiración agitada, más rápida y aguda que la del villano.
- Después de agotarse hay que volver a pulsar CORRER o Shift. Las reglas son iguales en celular y computadora.
- La barra está arriba del botón CORRER y se oculta cuando está llena y el jugador no corre.
- Se ajusta en las constantes `STAMINA_` al inicio de `game.js`.

## Tropiezos
- Al correr hay 5% de probabilidad de tropezar por cada segundo de carrera, igual en cualquier celular aunque cambien los cuadros por segundo. Nunca pasa al caminar, escondido o en el cuarto seguro.
- La cámara cae de golpe a 0.4 m del piso, ladeada y con sacudida. Se oye el golpe y un quejido corto, y hay interferencia breve.
- Durante 2 segundos no puedes moverte, correr ni usar ACCIÓN, pero sí mirar alrededor. Luego ya puedes moverte y la cámara sube en 0.4 segundos.
- El modo correr se apaga: hay que volver a pulsar CORRER o Shift ya de pie.
- El villano sigue moviéndose y puede atraparte en el piso. La estamina se recarga como estando quieto.
- Protección: 4 segundos sin volver a tropezar después de levantarte.
- Si el celular pide reducir movimiento, casi no se sacude.
- Se ajusta en las constantes `TROPIEZO_` al inicio de `game.js`.

## Sonido ambiental
- Todo se genera con Web Audio, sin archivos.
- Zumbido de lámparas fluorescentes, más fuerte junto a las que parpadean.
- Goteo que sale del lavabo más cercano.
- Crujidos y golpes lejanos al azar cada 10 a 40 segundos. Llevan eco para no confundirse con los pasos del villano.

## Voz del villano
- Patrullando: respiración pesada. Buscando o esperando junto al armario: gruñido. Persiguiendo: grito al verte y otra vez cada 4 a 7 segundos.
- El volumen depende de la distancia y el lado (izquierda o derecha) de dónde está respecto a la vista del jugador. Cambian en vivo.
- Alcance: respiración 22 m, gruñido 28 m, grito 45 m. Se ajusta en `VOZ` de `game.js`.

## Susto al ser atrapado
- Dura 1.5 segundos: la cámara gira hacia el villano, su cara queda de cerca, hay interferencia fuerte y un grito. También sale al perder la última vida.
- Sin sangre ni destellos de pantalla completa. Si el celular pide reducir movimiento, casi no se sacude.
- Se ajusta en `SUSTO` de `game.js`. La cara es provisional, hasta definir el diseño del villano.

## Estado actual (validado por el dueño)
- Mecánica completa y dificultad aprobada.
- Todo es de formas grises y siluetas provisionales. Sonido generado por código.

## Pendiente (en orden)
1. Identidad: nombre del juego, nombres y diseño original de los 3 personajes, guía de estilo visual.
2. Arte: texturas del hospital y muebles, modelos 3D de personajes (con Higgsfield), animaciones.
3. Contenido: llaves y puertas cerradas, notas con la historia, un segundo piso.
4. Pruebas con 3 a 5 jugadores de 13+.
5. Publicación (itch.io).
