# Baja Salvaje

[**Jugar en el navegador**](https://alejandro-strada.github.io/Car-videogame-la-baja/)

![Carrera en Los Cardones con el Mustang Boss 429](capturas/Carrera-Mustang.jpg)

[Descarga el juego](https://raw.githubusercontent.com/Alejandro-strada/Car-videogame-la-baja/main/index.html) y guarda el archivo como `index.html`. También puedes descargar el repositorio completo desde **Code → Download ZIP** y descomprimirlo.

Abre `index.html` en Chrome o Safari con WebGL 2. Todo el juego está incluido en ese archivo. Cada intento es de una vuelta. Se guarda el mejor tiempo de cada combinación de coche y pista en el navegador cuando el almacenamiento local está disponible. Si cambias de navegador, perfil o ubicación del archivo, los récords pueden quedar separados.

## Modos de juego

En Carrera normal compites contra tres rivales. Elige Fácil, Media o Difícil antes de arrancar. Los bots varían la velocidad y la aceleración según las curvas y el clima. Se apartan para adelantar, aunque no se simulan choques físicos entre coches. En Contrarreloj corres a solas. Los dos modos comparten tu récord por coche y circuito.

El Mustang Boss 429 de 1969 es una interpretación 3D del clásico estadounidense. Los demás modelos y los tres trazados son ficticios. Los postes blancos con punta roja se rompen al golpearlos y reaparecen al reiniciar la carrera.

El mapa muestra el relieve del circuito y la posición de los pilotos. En carrera puedes ver el nombre de cada rival sobre su coche. Al terminar, la cámara presenta el coche ganador junto a tus resultados.

## Manejo

- Usa W o ↑ para acelerar y S o ↓ para frenar y dar reversa.
- Gira con A y D o con ← y →. Prueba toques cortos en las curvas abiertas.
- Para derrapar, gira y toca Espacio. Suelta el freno de mano y corrige en dirección contraria.
- C cambia entre cámara trasera, cofre y cámara alta. R te devuelve al centro y suma 3 segundos.
- Esc pausa la carrera. M activa o apaga el sonido.
- En la selección, ↑ y ↓ cambian el circuito. ← y → cambian el coche. Enter inicia la carrera.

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
- render.js gestiona las cámaras, la iluminación y la lluvia en Three.js.
- spray.js dibuja el polvo y las salpicaduras de los cuatro coches.
- game.js contiene los controles, audio, cronómetro y récords.
- test.mjs simula doce vueltas y prueba el contravolante.
- race.mjs controla las posiciones y los rivales. rivals.js anima los coches y los postes. race-test.mjs prueba la carrera y los impactos.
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
