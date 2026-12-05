# website
Official ArcanaLogic website

## Vista previa local

El repositorio contiene el HTML publicable y sus recursos estáticos. Desde
la raíz de este repositorio:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Abre http://127.0.0.1:8000/. Las rutas `/es/`, `/en/`, `/fr/`, `/pt/`,
`/it/` y `/de/` se pueden abrir directamente. La raíz sirve la versión
española y declara `/es/` como URL canónica.

## Edición y generación

Edita la plantilla de `scripts/build.mjs`, los textos en `content/*.json`
o el estilo en `assets/site.css`. Para regenerar el HTML, el sitemap y
robots.txt con Node.js, ejecuta:

```bash
node scripts/build.mjs
```

El generador local no requiere instalar paquetes. GitHub Pages recibe
los archivos ya generados en la raíz y no necesita ejecutar Node.js.
`CNAME` y `app-ads.txt` son archivos protegidos situados en esa raíz.

Las imágenes del menú y las cartas proceden de los recursos de la app.
La galería usa las tres capturas de la ficha facilitada, con interfaz en
inglés. Las llamadas a Google Play son enlaces de texto alojados en la
página para evitar descargar los distintivos desde un tercero.

El generador incorpora el banner y las preferencias de cookies en los
seis idiomas. La compilación habitual habilita GTM para el dominio de
producción después del consentimiento analítico. Para generar una copia
con la carga desactivada, usa `ARCANALOGIC_ANALYTICS=0 node scripts/build.mjs`.
Las rutas públicas de cookies siguen la configuración de Legal. En una
vista previa conjunta en localhost, los enlaces a cookies apuntan a la
copia local bajo `/legal/`.

Un clic de descarga indica una salida a Google Play, no una instalación.
