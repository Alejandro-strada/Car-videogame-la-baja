# Baja Salvaje

[**Jugar en el navegador**](https://alejandro-strada.github.io/Car-videogame-la-baja/)

![Carrera en Los Cardones con el Mustang Boss 429](capturas/Carrera-Mustang.jpg)

[Descarga el juego](https://raw.githubusercontent.com/Alejandro-strada/Car-videogame-la-baja/main/index.html) y guarda el archivo como `index.html`. También puedes descargar el repositorio completo desde **Code → Download ZIP** y descomprimirlo.

Abre `index.html` en Chrome o Safari con WebGL 2. Todo el juego está incluido en ese archivo. Puedes elegir 1, 3 o 5 vueltas. Se guarda el mejor tiempo de cada combinación de coche y pista en el navegador cuando el almacenamiento local está disponible. Si cambias de navegador, perfil o ubicación del archivo, los récords pueden quedar separados.

## Modos de juego

En Carrera normal compites contra tres o siete rivales. Elige Fácil, Media, Difícil o Experto. Los bots varían la velocidad y la aceleración según las curvas y el clima. Intentan adelantar y bloquear. El contacto con el jugador afecta el control, la velocidad y el daño. En Contrarreloj corres a solas. Los dos modos comparten tu récord por coche y circuito.

El Mustang Boss 429 de 1969 es una interpretación 3D del clásico estadounidense. Los demás modelos y los seis trazados son ficticios. Los postes blancos con punta roja se rompen al golpearlos y reaparecen al reiniciar la carrera.

El mapa muestra el relieve del circuito y la posición de los pilotos. En carrera puedes ver el nombre de cada rival sobre su coche. Al terminar, la cámara presenta el coche ganador junto a tus resultados.

## Versión 2.10 · Choques entre coches

La orientación y el tamaño de las carrocerías determinan dónde se tocan. Los alcances transfieren velocidad y los golpes descentrados hacen girar los coches. El daño y el sonido dependen de la velocidad de aproximación. Las masas del juego son estimaciones para equilibrar los impactos.

VEX, NITRO, KRYPT, RUSH, ONYX, BLITZ y FANG conservan sus gamertags durante el campeonato.

## Versión 2.9 · Gráficos móviles

En **HD → Automática**, el juego mide la frecuencia de cuadros durante la carrera y adapta la resolución, la distancia de dibujo y los reflejos. Reduce la carga si el ritmo cae y espera una recuperación estable antes de subir la calidad. El tamaño de los controles se mantiene al cambiar la resolución. Se conservan las preferencias manuales guardadas.

En teléfono se simplifican los detalles pequeños de los rivales, los cactus y el relieve distante. El minimapa se actualiza por separado. La calidad automática es la opción inicial en pantallas táctiles.

## Versión 2.8 · Teléfonos

Abre la misma web en un navegador con WebGL 2. Juega en vertical u horizontal. Desliza el panel de configuración para ver más opciones. El botón de inicio queda fijo.

Usa la izquierda para girar y la derecha para acelerar, frenar o derrapar. Puedes deslizar el dedo entre botones del mismo grupo. En Controles puedes elegir el volante y activar la aceleración automática, que deja de acelerar al frenar o derrapar. Puedes cambiar la calidad en HD.

## Versión 2.7

Cada clásico tiene su propio perfil de techo, ventanillas, salpicaderas y pliegues laterales. El Mustang Boss 429 incorpora una parrilla redondeada, cofre con toma de aire integrada, entradas laterales y una cajuela con borde elevado. El Cóndor RX y el Fulmine 1600 llevan arcos de rueda ensanchados con fijaciones visibles.

## Versión 2.6

El relieve y la velocidad determinan los saltos. La suspensión responde al aterrizar, frenar y girar. La lluvia y la nieve alargan la frenada. Frena antes de entrar a una curva para reservar agarre para la dirección.

En calidad Alta o Ultra la pintura y los cristales reflejan el entorno en movimiento. Baja y Media conservan los reflejos locales en el garaje y el podio. Los efectos de polvo, barro y nieve cambian según la superficie.

## Campeonato y garaje

El campeonato recorre Los Cardones, Costa Brava, Sierra Roja, Alpes Blancos, Monte Sakura y Ruta Nocturna. Arranca en Los Cardones. Suma puntos por posición durante seis etapas en una sesión. Volver a selección deja el campeonato. La clasificación de cada etapa simula el trayecto restante de los rivales tras tu llegada.

El garaje conserva localmente créditos, experiencia, compras y opciones de cada coche. Hay cuatro clásicos iniciales y dos variantes desbloqueables. Puedes cambiar los acabados, instalar un alerón y mejorar motor, suspensión, frenos y neumáticos. El botón HD ajusta sombras, resolución y distancia de dibujo.

## Manejo

- Usa W o ↑ para acelerar y S o ↓ para frenar y dar reversa.
- Gira con A y D o con ← y →. Prueba toques cortos en las curvas abiertas.
- Para derrapar, gira y toca Espacio. Suelta el freno de mano y corrige en dirección contraria.
- C alterna entre vista trasera, cofre, cámara alta y piloto. Mantén B para mirar atrás. R te devuelve al centro y suma 3 segundos.
- Esc pausa la carrera. M activa o apaga el sonido.
- En la selección, ↑ y ↓ cambian el circuito. ← y → cambian el coche. Enter inicia la carrera.

- En Controles puedes alternar entre flechas táctiles, volante virtual y teclado. Se recomienda orientación horizontal.
- Con mando estándar usa el stick izquierdo, RT/R2 y LT/L2. A o cruz derrapa, Y o triángulo cambia la vista y Start pausa.

## Proyecto editable

Para modificar el juego, instala Node.js y ejecuta estos comandos desde la raíz del repositorio.

```sh
npm ci
npm test
npm run build
```

La compilación regenera `index.html`. Edita los archivos fuente para conservar tus cambios. El juego no necesita conexión para correr. La primera instalación de las dependencias de desarrollo sí requiere acceso a npm.

- plantilla.html define el menú y los indicadores.
- sim.mjs define curvas, clima por distancia, agarre, dirección y derrape.
- car.js contiene las carrocerías, llantas y accesorios.
- world.js crea el paisaje, las señales y la terracería.
- navigation.js dibuja el mapa 3D y los nombres de los pilotos.
- dynamics-test.mjs comprueba frenadas, curvas, pendientes, saltos y aterrizajes.
- reflections.js actualiza los reflejos de la carrocería.
- render.js gestiona las cámaras, la iluminación y la lluvia en Three.js.
- spray.js dibuja el polvo y las salpicaduras de los cuatro coches.
- game.js contiene los controles, audio, cronómetro y récords.
- test.mjs simula 36 vueltas y prueba el contravolante.
- race.mjs controla las posiciones y los rivales. rivals.js anima los coches y los postes. race-test.mjs prueba la carrera y los impactos.
- inputs.mjs gestiona controles táctiles y mandos. garage.mjs gestiona el progreso.
- balance.mjs compara conducción a fondo y con frenadas. progress-test.mjs comprueba vueltas, progresión e inputs.
- build.mjs integra las fuentes, la portada y los módulos en un solo HTML.

La simulación es arcade y limita el recorrido a la pista y sus márgenes. La portada se generó con la herramienta integrada de generación de imágenes de OpenAI. El texto usado está en portada.txt. Los avisos de licencia de Three.js y las tipografías se incluyen en el HTML compilado.

## Gráficos y créditos

Los modelos de los coches se generan a partir de superficies curvas en car.js. nature.js construye la vegetación y las formaciones de roca. materials.js integra la iluminación HDR y las superficies de grava, con reflejos de los faros y de las luces traseras aproximados en el material del camino. Las texturas y la panorámica se empaquetan desde media en el HTML.

Recursos de Poly Haven bajo licencia [CC0](https://polyhaven.com/license). Las fotografías sirven para los materiales y la iluminación de los paisajes ficticios.

- [Goegap Road](https://polyhaven.com/a/goegap_road) para la iluminación ambiental y los reflejos.
- [Gravel Road](https://polyhaven.com/a/gravel_road) para el color y el relieve del camino.
- [Quarry Wall 02](https://polyhaven.com/a/quarry_wall_02) para los paredones de roca.
- [Red Dirt Mud 01](https://polyhaven.com/a/red_dirt_mud_01) para la terracería.
- [Coast Land Rocks 01](https://polyhaven.com/a/coast_land_rocks_01) para el terreno de la sierra.

## Circuitos

![Terracería en Los Cardones](capturas/Los-Cardones.jpg)

![Derrape en Costa Brava](capturas/Costa-Brava.jpg)
