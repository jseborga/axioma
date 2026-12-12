# Rescate Peludo

Aventura de laberintos para rescatar mascotas perdidas sin que te vean los
**atrapabots**, y después cuidarlas en tu **Jardín Refugio**.
Menú → **Rescate Peludo** (o la tarjeta de la portada, en «Arcade y mascotas»).

Sin vidas, sin reloj, sin anuncios ni compras. Si te atrapan, vuelves a la entrada y la
última mascota de la fila se vuelve a esconder. Las mascotas nunca se ponen malas ni se van.

## En el laberinto

| Acción | Cómo |
| --- | --- |
| Moverse | Deslizar el dedo, cruceta (Ajustes) o tocar una casilla para ir sola; flechas o W A S D |
| Rescatar | Pasar por la casilla de la mascota: se pone en fila detrás de ti |
| Jaulas | Las que tienen candado necesitan una llave 🔑 |
| Esconderse | Dentro de los arbustos los atrapabots no te ven |
| Silbato 📯 | Marea a los atrapabots cercanos unos segundos (Espacio) |

- Los atrapabots patrullan con una **linterna** que muestra hasta dónde ven. Si te ven,
  te persiguen (❗); si los pierdes, buscan un rato (❓) y vuelven a patrullar.
- **Estrellas**: llegar a la salida con todas las mascotas, y menos sustos = más estrellas.
- Las golosinas dan **huesos** 🦴.
- Una **flecha** en el borde señala la mascota o la salida más cercana (se apaga en Ajustes).

## Zonas

Cada 5 niveles cambia la zona: 🌳 Parque Soleado, 🍄 Bosque Encantado, 🏘️ Barrio de
Ladrillo, ❄️ Valle Nevado, 🌙 Jardín de Noche (solo ves lo que alumbra tu linterna) y
🏖️ Playa Dorada. Los laberintos crecen poco a poco y tienen más bucles y plazas para
poder escapar. Se generan con semilla y se comprueba que todo es alcanzable.

## Jardín Refugio

| Herramienta | Qué hace |
| --- | --- |
| 🍽️ Comida | Llena el cuenco con carne, pescado, zanahoria, semillas, fruta o lechuga. Con la comida favorita ganan el doble |
| 🎾 Pelota | La lanzas y corren a por ella |
| 🤚 Mimos | Acariciar con el dedo |
| 🌸 Decorar | Flores, camita, farolito, banco, casita, árbol, fuente, piscina de pelotas, estanque y arcoíris (se pagan con ❤️) |
| 📖 Álbum | Las 10 especies (comunes, especiales y raras, algunas con brillo ✨), fichas y quién está en el jardín (hasta 12) |

- Cuidar da **corazones** ❤️ y **amistad**. Con 5 corazones de amistad se puede buscar
  una **familia que la adopte** (+30 🦴 y +10 ❤️) y queda en el álbum.
- El jardín sigue la hora del teléfono: de noche las mascotas duermen.

## Técnica

- `public/rescate-motor.js` (`AxRescate`): datos, generación de niveles y búsqueda de
  caminos. Funciona también en Node para probar los niveles.
- `public/rescate-ui.js` (`AxRescateUI`): pantallas, laberinto y jardín en lienzo.
- Progreso: `localStorage` (`ax-rescate-v1`) y `GET/POST /api/progreso/rescate`
  (`src/progreso.js`, tabla `juego_prog`).
