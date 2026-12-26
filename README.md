# Para Juno — Perdóname. Y quédate a ver la luz.

Carta web estática en cuatro tiempos: una portada con **aurora boreal en ASCII** y un **pueblo nevado en pixel art**, el perdón, la canción «My Kind of Woman» de Mac DeMarco y un cielo para que tú escribas lo que quieras decirme. Todo se dibuja en vivo con Canvas 2D, sin frameworks, sin compilación y sin conexión.

La noche es una sola de principio a fin: un fondo verde pino profundo recorre todas las secciones, cosido por una **guirnalda de luces** (`assets/img/guirnalda.svg`) y acentos de oro cálido, frambuesa, acebo y crema. Los textos son breves a propósito; la postal y el árbol llevan el peso visual.

## Cómo abrirla

- **Doble clic** en `index.html` (funciona con `file://`). Las fuentes locales se cargan desde una copia incrustada en `assets/css/fonts-embedded.css`, porque Chrome bloquea los `.woff2` por CORS al abrir archivos locales. La canción también se reproduce desde `file://`.
- O sirve la carpeta con cualquier servidor estático, por ejemplo:
  `python -m http.server 8000` y entra en `http://localhost:8000/navidad-aurora/`.

No requiere compilación ni instalar nada.

## El recorrido

| Momento | Qué pasa |
| --- | --- |
| **Portada** (`#inicio`) | «Perdóname. Y quédate a ver la luz», bajo la guirnalda. La aurora ASCII de tonos oro, acebo y frambuesa, la cordillera, la aldea pixel art, el lago con reflejos, la nieve y el trineo reaccionan muy leve al cursor. «Empieza por el perdón» baja al capítulo 01; «Pon la canción» arranca la música y lleva al reproductor. |
| **01 · El perdón** (`#noche`) | El perdón sin excusas y tres promesas. Acompaña un árbol de Navidad hecho con glifos ASCII que se mece con el cursor; un clic en el árbol o en «Sacudir» lo agita y enciende sus luces. |
| **02 · La canción** (`#cancion`) | «My Kind of Woman», de Mac DeMarco (3:17), con un reproductor propio: play/pausa, barra de progreso, tiempo, volumen y silencio. El disco gira solo mientras suena. |
| **03 · Tu respuesta** (`#deseo`) | Escribe lo que quieras decirme (hasta 36 caracteres) y se escribe en el cielo de la postal. Elige paleta (**Navidad**, **Frambuesa**, **Hielo**), ajusta la **Ventisca** (0–100: de *Brisa* a *Copos* y *Ventisca*), sacude la nieve y guarda la postal en PNG de 1600 × 1000. En escritorio la postal acompaña con scroll fijo mientras rellenas el formulario. |
| **Cierre** (`#creditos`) | «No te pido que me perdones esta noche». Un cierre breve, la firma «Te quiero.» y el enlace para volver al principio. |

El hilo visual une las secciones: la misma noche verde pino con grano de estrellas, marcos y tarjetas de papel crema, la guirnalda luminosa al inicio de cada capítulo, un revelado suave al entrar en pantalla (`[data-reveal]`) y una línea fina de progreso de lectura bajo la cabecera (`#scrollProgress`).

## La canción

- **Tema**: «My Kind of Woman» — Mac DeMarco, del álbum *2* (2012, Captured Tracks). Duración: 3:17.
- **Archivo**: `assets/audio/my-kind-of-woman.mp3` (MP3 VBR ~160 kbps, 3,9 MB), convertido desde el `.m4a` original para que lo reproduzcan todos los navegadores.
- **Comportamiento**: nunca suena sola. Solo empieza al pulsar play o «Pon la canción»; el botón de pausa de la escena no detiene la música.
- **Controles**: play/pausa, progreso con búsqueda, tiempo transcurrido y total, volumen (se oculta en pantallas de menos de 720 px; queda el botón de silencio) y silencio. Todos son accesibles por teclado y anuncian su estado.
- **Derechos**: la canción es propiedad de sus autores y titulares. Se incluye aquí como regalo personal, no bajo una licencia libre. Si publicas el repositorio, ten en cuenta que el audio queda expuesto públicamente.

## Controles y accesibilidad

- Botón **Pausar / Reanudar** en la cabecera (`aria-pressed`, etiqueta accesible dinámica). En pausa la escena se congela, pero los cambios de mensaje, paleta, ventisca, nieve y canción se siguen dibujando o reproduciendo.
- Respeta `prefers-reduced-motion: reduce`: la página arranca en pausa, se desactivan las animaciones decorativas (incluido el giro del disco) y el revelado al hacer scroll se muestra completo de inmediato; se puede reanudar a mano.
- Navegación completa por teclado con foco visible, enlace «Saltar al contenido», `lang="es"` y regiones `aria-live` para lectores de pantalla.
- Los lienzos tienen texto alternativo; los mensajes importantes también están en HTML.
- Si la canción no se puede cargar, el reproductor lo explica en lugar de fallar en silencio. Si el navegador no puede generar el PNG, se muestra un error visible.

## Estructura

```
navidad-aurora/
├── index.html
├── README.md
└── assets/
    ├── audio/
    │   └── my-kind-of-woman.mp3   canción local lista para el navegador
    ├── css/
    │   ├── style.css              estilos (noche verde pino, guirnalda, tarjetas, reproductor, responsive, movimiento reducido)
    │   └── fonts-embedded.css     fuentes en data: URI solo para file:// (generado)
    ├── fonts/
    │   ├── *.woff2                Fraunces, Manrope, Space Mono y Silkscreen
    │   └── OFL.txt                licencia SIL Open Font License 1.1
    ├── img/
    │   └── guirnalda.svg          guirnalda de luces repetible (240 × 72) usada por .festoon
    └── js/
        ├── aurora-util.js         paletas, caracteres, atlas de glifos, ruido y utilidades
        ├── aurora-scene.js        motor de la escena: aurora, resplandor, reflejos, mensaje
        ├── aurora-land.js         montañas, colinas, orilla y luces del paisaje
        ├── aurora-village.js      pinos, casas, bancos de nieve, trineo y partículas
        ├── aurora-marks.js        texto en el cielo, sello (JUNO), matasellos y firma de la postal
        ├── tree-scene.js          árbol ASCII interactivo de «El perdón»
        └── app.js                 estado, bucle de animación, revelado al scroll, progreso, reproductor, controles y descarga
```

Los scripts son clásicos (sin módulos ES) y comparten el espacio de nombres `window.AuroraNoel`, para que la página funcione igual desde `file://`.

### Notas para mantenerla

- **Nombre**: «Juno» aparece en el `<title>`, la cabecera, la portada, el cierre, el sello y la firma de la postal (`aurora-marks.js`), el nombre del archivo descargado (`app.js`) y los textos accesibles. Busca «Juno» si quieres cambiarlo.
- **Mensaje inicial**: «Quédate esta noche» vive en el `value` de `#wishInput` y como respaldo en `app.js`, `aurora-scene.js` y `aurora-marks.js`. El máximo es de 36 caracteres (`WISH_MAX` y `maxlength`).
- **Colores**: las paletas viven en `aurora-util.js` (`AN.PALETTES`, claves `bosque`, `frambuesa`, `hielo`). Los nombres visibles «Navidad», «Frambuesa» e «Hielo» del HTML deben coincidir con sus etiquetas y con los puntos de color (`.swatch__dots`). El fondo, los acentos y la guirnalda se controlan con las variables CSS de `assets/css/style.css` y con `assets/img/guirnalda.svg`.
- **Ventisca**: el vocabulario (`Brisa` < 28, `Copos` < 72, `Ventisca` ≥ 72) está en `windWordFor()` dentro de `app.js` y en los textos estáticos de `index.html` («Ventisca», «Copos», extremos del deslizador). Si cambias los cortes, actualiza ambos.
- **Revelado y movimiento**: `setupReveal()` en `app.js` añade `reveal-ready` a `<html>` y observa los `[data-reveal]`; los grupos `[data-reveal-group]` reciben un retardo escalonado en `--rd`. Con movimiento reducido se muestra todo sin animación. La portada usa `[data-enter]` con `--d`.
- **Rendimiento**: cuando una sección no está en pantalla, su escena deja de dibujarse; en pausa solo se repinta lo que cambia. El revelado usa `IntersectionObserver` y deja de observar cada elemento en cuanto aparece.
- **Fuentes**: si se cambian los `.woff2` de `assets/fonts/`, hay que regenerar `assets/css/fonts-embedded.css` incrustando los nuevos archivos en base64 con los mismos `@font-face`.
- **Exportación**: la postal se compone en un lienzo propio de 1600 × 1000 con la paleta, el viento y el mensaje activos en ese momento.
- **Canción**: si se cambia el audio, actualiza el archivo, el título y el artista visibles en `index.html` y las constantes `SONG_NAME` y `SONG_DEFAULT_VOLUME` en `app.js`.

## Créditos

- Tipografías: Fraunces, Manrope, Space Mono y Silkscreen, bajo SIL Open Font License 1.1 (ver `assets/fonts/OFL.txt`).
- Canción: «My Kind of Woman», escrita e interpretada por Mac DeMarco, del álbum *2* (2012, Captured Tracks). Todos los derechos pertenecen a sus titulares.
- Diseño, ilustración generativa, guirnalda SVG, reproductor y código: hechos para esta carta. Sin imágenes ni recursos gráficos de terceros.

Hecho con cariño para Juno.
