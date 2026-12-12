# Turbo Neón

Carreras de autos arcade en 3D retro (carretera pseudo-3D dibujada en lienzo, como los
arcades de los 80, pero con luces de neón, niebla, clima y fondos en paralaje).
Menú → **Turbo Neón** (o la tarjeta de la portada, en «Arcade y mascotas»).

Sin vidas, sin anuncios ni compras. Chocar solo frena; salirse de la pista frena un poco.
El progreso se guarda en el teléfono y, con sesión iniciada, también en la cuenta.

## Cómo se conduce

| Control | Teléfono | Teclado |
| --- | --- | --- |
| Girar | ◀ ▶ abajo a la izquierda, o **inclinar** el teléfono (Ajustes) | ← → o A D |
| Acelerar | ▲ (o **acelera solo**, en Ajustes) | ↑ o W |
| Frenar | ▼ | ↓ o S |
| Nitro | 🔥 | Espacio o Mayúsculas |
| Pausa | botón ❚❚ (o al salir de la app) | P |

- **Nitro**: se carga derrapando en las curvas, yendo en el rebufo de otro auto y
  recogiendo las esferas azules «N». Con la mejora de nitro dura más y carga antes.
- **Salida perfecta**: acelera justo cuando el semáforo se pone verde.
- **Monedas** sobre la carretera y por puesto (60 al ganar, 40 al 2.º…).

## Modos

| Modo | Qué es |
| --- | --- |
| **Circuitos** | 3 vueltas contra 7 rivales. Terminar en el podio abre el siguiente circuito. |
| **Contrarreloj** | Solo, contra tu **fantasma** (auto azul transparente que repite tu mejor vuelta). |
| **Circuito del día** | Uno nuevo cada día, igual para todos; resultado para compartir. |

## Circuitos

| Circuito | Paisaje |
| --- | --- |
| 🌅 Costa Atardecer | Curvas suaves junto al mar y palmeras |
| 🌃 Ciudad Neón | De noche entre rascacielos y carteles de luz |
| 🏜️ Cañón Rojo | Rectas largas, colinas y saltos en el desierto |
| 🏔️ Pico Nevado | Pinos, nieve que cae y curvas cerradas |
| 🌋 Volcán Ardiente | Ríos de lava, ceniza y eses peligrosas |
| 🪐 Autopista Galáctica | Entre estrellas, cristales y planetas |
| 🕹️ Ruta Retro 84 | Sol synthwave, rejilla de neón infinita y palmeras de los 80 |
| 🌴 Selva Esmeralda | Árboles gigantes, helechos, ruinas y hojas que caen |
| 🌧️ Metrópolis Lluvia | Noche de lluvia: el asfalto mojado refleja faroles y luces de freno |
| 🍂 Valle Otoñal | Atardecer dorado entre arces, granjas y hojas que caen |
| 🌌 Aurora Polar | Hielo, iglús y una aurora que se mueve en el cielo |
| 🌀 Túnel Cibernético | Túneles de anillos de neón, pantallas y curvas rápidas |

Los circuitos se abren en orden: terminar en el podio abre el siguiente.

## Garaje

Nueve autos (Rayo, Toro, Duna, Clásico 60, Titán, Mini, Cuña 84, Flecha y Fórmula Neón), cada uno con velocidad,
aceleración y manejo propios; 10 pinturas, 5 luces de neón y mejoras de **motor**,
**nitro** y **agarre** (3 niveles). Todo se compra con monedas ganadas corriendo.

Los autos son modelos **3D low-poly** (como los arcades 3D de los 90): casco por secciones con
pasos de rueda, cabina con cristales, llantas, alerones y luces que brillan. En el garaje el auto
gira sobre una plataforma de neón y se puede girar con el dedo.

## Para peques y accesibilidad

- Dificultad **Paseo / Normal / Pro**.
- **Asistencia** que mantiene el auto en la carretera y **aceleración automática**:
  con las dos, basta con girar.
- **Filtro retro** (líneas de pantalla antigua y viñeta) y **Menos movimiento** se
  cambian en Ajustes.
- Sonido y vibración se apagan en Ajustes. Se pausa solo al salir de la app.

## Técnica

- `public/autos-3d.js` (`AxAuto3D`): los autos en 3D. Cada modelo es una malla pequeña
  (secciones del casco, cabina, ruedas cilíndricas, cajas y barras) que se proyecta con
  perspectiva, se ordena por profundidad, descarta las caras de atrás y se sombrea con una
  luz fija y brillo especular. Para la carrera se pre-dibuja en 7 ángulos (el jugador) y 5
  (los rivales); en el garaje se dibuja en vivo.
- `public/autos.js` (`AxAutosUI`): el resto del juego. La pista se construye con tramos
  (rectas, curvas, colinas) a partir de una semilla; se dibuja de delante hacia atrás
  recortando por la línea del horizonte, y los objetos de atrás hacia delante.
- Los autos y decorados se pre-dibujan en lienzos y se reutilizan. El motor suena con
  WebAudio (sin archivos).
- Progreso: `localStorage` (`ax-autos-v1`) y `GET/POST /api/progreso/autos`
  (`src/progreso.js`, tabla `juego_prog`). Los fantasmas solo se guardan en el teléfono.
