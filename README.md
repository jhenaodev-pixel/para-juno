# Para Juno — Perdóname. Y quédate a ver la luz.

Carta web estática en cuatro tiempos: una portada con **aurora boreal en ASCII** y un **pueblo nevado en pixel art**, el perdón, la canción «My Kind of Woman» de Mac DeMarco y un cielo para que tú escribas lo que quieras decirme. Todo se dibuja en vivo con Canvas 2D, sin frameworks, sin compilación y sin conexión.

## Cómo abrirla

- **Doble clic** en `index.html` (funciona con `file://`). Las fuentes locales se cargan desde una copia incrustada en `assets/css/fonts-embedded.css`, porque Chrome bloquea los `.woff2` por CORS al abrir archivos locales. La canción también se reproduce desde `file://`.
- O sirve la carpeta con cualquier servidor estático, por ejemplo:
  `python -m http.server 8000` y entra en `http://localhost:8000/navidad-aurora/`.

No requiere compilación ni instalar nada.

## El recorrido

| Momento | Qué pasa |
| --- | --- |
| **Portada** (`#inicio`) | «Perdóname. Y quédate a ver la luz». La aurora ASCII de tres bandas, la cordillera, la aldea pixel art, el lago con reflejos, la nieve y el trineo reaccionan muy leve al cursor. Los botones llevan al perdón o ponen la canción. |
| **01 · El perdón** (`#noche`) | El perdón sin excusas y tres promesas. Acompaña un árbol de Navidad hecho con glifos ASCII que se mece con el cursor; un clic en el árbol o en «Sacudir» lo agita y enciende sus luces. |
| **02 · La canción** (`#cancion`) | «My Kind of Woman», de Mac DeMarco (3:17), con un reproductor propio: play/pausa, barra de progreso, tiempo, volumen y silencio. El disco gira solo mientras suena. |
| **03 · Tu respuesta** (`#deseo`) | Escribe lo que quieras decirme (hasta 36 caracteres) y se escribe en el cielo de la postal. Elige paleta (**Bosque**, **Frambuesa**, **Hielo**), ajusta el **Viento solar** (0–100), sacude la nieve y guarda la postal en PNG de 1600 × 1000. |
| **Cierre** (`#creditos`) | «No te pido que me perdones esta noche». Un cierre breve y el enlace para volver al principio. |

El hilo visual une las secciones: la noche continúa de una sección a otra con el mismo grano de estrellas, la luz pasa del verde lima al oro y luego al papel, y unas costuras de píxeles marcan el paso del cielo oscuro a la postal y de vuelta al cierre.

## La canción

- **Tema**: «My Kind of Woman» — Mac DeMarco, del álbum *2* (2012, Captured Tracks). Duración: 3:17.
- **Archivo**: `assets/audio/my-kind-of-woman.mp3` (MP3 VBR ~160 kbps, 3,9 MB), convertido desde el `.m4a` original para que lo reproduzcan todos los navegadores.
- **Comportamiento**: nunca suena sola. Solo empieza al pulsar play o «Pon la canción»; el botón de pausa de la escena no detiene la música.
- **Controles**: play/pausa, progreso con búsqueda, tiempo transcurrido y total, volumen (se oculta en pantallas de menos de 720 px; queda el botón de silencio) y silencio. Todos son accesibles por teclado y anuncian su estado.
- **Derechos**: la canción es propiedad de sus autores y titulares. Se incluye aquí como regalo personal, no bajo una licencia libre. Si publicas el repositorio, ten en cuenta que el audio queda expuesto públicamente.

## Controles y accesibilidad

- Botón **Pausar / Reanudar** en la cabecera (`aria-pressed`, etiqueta accesible dinámica). En pausa la escena se congela, pero los cambios de mensaje, paleta, viento, nieve y canción se siguen dibujando o reproduciendo.
- Respeta `prefers-reduced-motion: reduce`: la página arranca en pausa, se desactivan las animaciones decorativas (incluido el giro del disco) y se puede reanudar a mano.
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
    │   ├── style.css              estilos (paletas, capítulos, reproductor, responsive, movimiento reducido)
    │   └── fonts-embedded.css     fuentes en data: URI solo para file:// (generado)
    ├── fonts/
    │   ├── *.woff2                Fraunces, Manrope, Space Mono y Silkscreen
    │   └── OFL.txt                licencia SIL Open Font License 1.1
    └── js/
        ├── aurora-util.js         paletas, caracteres, atlas de glifos, ruido y utilidades
        ├── aurora-scene.js        motor de la escena: aurora, resplandor, reflejos, mensaje
        ├── aurora-land.js         montañas, colinas, orilla y luces del paisaje
        ├── aurora-village.js      pinos, casas, bancos de nieve, trineo y partículas
        ├── aurora-marks.js        texto en el cielo, sello (JUNO), matasellos y firma de la postal
        ├── tree-scene.js          árbol ASCII interactivo de «El perdón»
        └── app.js                 estado, bucle de animación, reproductor, controles y descarga
```

Los scripts son clásicos (sin módulos ES) y comparten el espacio de nombres `window.AuroraNoel`, para que la página funcione igual desde `file://`.

### Notas para mantenerla

- **Nombre**: «Juno» aparece en el `<title>`, la cabecera, la portada, el cierre, el sello y la firma de la postal (`aurora-marks.js`), el nombre del archivo descargado (`app.js`) y los textos accesibles. Busca «Juno» si quieres cambiarlo.
- **Mensaje inicial**: «Quédate esta noche» vive en el `value` de `#wishInput` y como respaldo en `app.js`, `aurora-scene.js` y `aurora-marks.js`. El máximo es de 36 caracteres (`WISH_MAX` y `maxlength`).
- **Colores**: las paletas viven en `aurora-util.js` (`AN.PALETTES`). Los nombres «Bosque», «Frambuesa» e «Hielo» del HTML deben coincidir con esas claves.
- **Rendimiento**: cuando una sección no está en pantalla, su escena deja de dibujarse; en pausa solo se repinta lo que cambia.
- **Fuentes**: si se cambian los `.woff2` de `assets/fonts/`, hay que regenerar `assets/css/fonts-embedded.css` incrustando los nuevos archivos en base64 con los mismos `@font-face`.
- **Exportación**: la postal se compone en un lienzo propio de 1600 × 1000 con la paleta, el viento y el mensaje activos en ese momento.
- **Canción**: si se cambia el audio, actualiza el archivo, el título y el artista visibles en `index.html` y las constantes `SONG_NAME` y `SONG_DEFAULT_VOLUME` en `app.js`.

## Créditos

- Tipografías: Fraunces, Manrope, Space Mono y Silkscreen, bajo SIL Open Font License 1.1 (ver `assets/fonts/OFL.txt`).
- Canción: «My Kind of Woman», escrita e interpretada por Mac DeMarco, del álbum *2* (2012, Captured Tracks). Todos los derechos pertenecen a sus titulares.
- Diseño, ilustración generativa, reproductor y código: hechos para esta carta. Sin imágenes ni recursos gráficos de terceros.

Hecho con cariño para Juno.
