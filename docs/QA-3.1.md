# Baja Salvaje 3.1 — revisión de entrega

La versión mantiene el menú, los siete vehículos, los seis circuitos, el garaje, la puesta a punto, las carreras rápidas, contrarreloj y campeonato de 3.0. No cambia el modelo físico ni las partidas guardadas.

## Verificación

- `npm test`: 42 vueltas individuales, 96 carreras de rivales, contactos, mandos, regresiones de movimiento, fantasma, clasificación estable y los nuevos tests de cronometraje y copiloto.
- `npm run build`: genera el mismo archivo autónomo `index.html`, sin herramientas de depuración. Se comprobó el menú público del HTML mediante Playwright MCP en Chrome aislado servido desde localhost.
- Playwright en Chrome: controles de teclado, garaje, persistencia de ajustes, caja manual, impulso, mapa, reparación y vuelta a pista con penalización, pausa/reinicio, rotación de pantalla y controles táctiles emulados. Sin errores de consola durante ese recorrido.
- Simulación determinista en el navegador con el motor del juego: carrera de tres vueltas y cinco vueltas de Los Cardones con el Lince TT, sin saltar la física. La suma de los parciales coincide con el tiempo oficial. La mejor vuelta se resalta, y al reiniciar se limpia el parcial. Se verificó el fantasma y el flujo completo de seis etapas del campeonato (los finales de las etapas se aceleraron para probar la clasificación y la navegación, no son tiempos de conducción humana).
- Revisión visible de resultados, cronómetro y aviso de curvas en 1400 × 830, 1280 × 720, 390 × 844, 320 × 568 y 844 × 390. Los botones de repetir y salir permanecen visibles; la lista de sectores se desplaza en pantallas pequeñas. Con movimiento reducido, la llegada omite la cámara lenta y el confeti.

Las capturas proceden del propio render del juego con datos de prueba. La emulación no sustituye la prueba en un iPhone físico ni en un mando físico; quedan como comprobaciones de dispositivo, no como resultados afirmados.
