<p align="center"><img src="https://playavalonnow.com/assets/brand-mark-dark.png" width="64" height="64" alt="Avalon Online"></p>
<h1 align="center">PlayAvalonNow · Avalon Online</h1>
<p align="center"><a href="../../README.md">English</a> · <a href="zh-CN.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ru.md">Русский</a> · <a href="es.md"><strong>Español</strong></a> · <a href="pt.md">Português</a> · <a href="vi.md">Tiếng Việt</a> · <a href="ja.md">日本語</a> · <a href="ko.md">한국어</a></p>
<p align="center">Adaptación no oficial de <em>The Resistance: Avalon</em> para navegador y <strong>5–10 jugadores</strong>. Crea una sala privada, invita a tus amigos y juega a deducir identidades ocultas. Gratis, sin anuncios, registro de jugador ni descargas.</p>
<p align="center"><a href="https://playavalonnow.com/?lang=es">Jugar</a> · <a href="https://playavalonnow.com/how-to-play/es/">Cómo jugar</a> · <a href="../README.md">Documentación</a> · <a href="https://playavalonnow.com/about/es/">Acerca de</a></p>
<p align="center"><sub>Proyecto independiente de aficionados, sin autorización ni respaldo de los diseñadores o editores originales. Apoya el juego de mesa oficial.</sub></p>

<p align="center"><a href="https://playavalonnow.com/?lang=es"><img src="../screenshots/avalon-poster-five-players-editorial.png" width="960" alt="Cartel de Avalon Online: cinco jugadores con roles ocultos y cartas de votación del equipo."></a></p>

<details>
<summary>Más capturas</summary>

<p align="center"><img src="../screenshots/game-desktop.png" width="900" alt="Partida de Avalon: asientos en la mesa redonda, progreso de misiones y votación del equipo."></p>

<p align="center">
  <img src="../screenshots/game-mobile.png" width="180" alt="Votación del equipo en un teléfono.">
  <img src="../screenshots/result-desktop.png" width="580" alt="Resultado de la partida y roles revelados.">
</p>
</details>

## Juega con amigos

1. Introduce un apodo y crea una sala.
2. Comparte el enlace, el código de sala o el código QR.
3. Elige una configuración de roles y empieza cuando haya 5–10 jugadores.

Hablad en la misma mesa o en vuestra propia llamada de voz. Cada jugador necesita una pantalla privada del navegador.

## Funciones

- Propuestas de equipo, votaciones, cartas secretas de misión, asesinato y revanchas.
- 17 tipos de personaje, configuraciones de roles y módulos opcionales como la Dama del Lago y Excalibur.
- Diseños para móvil y ordenador, con temas claro y oscuro.
- Roles y acciones cifrados, notas locales, reconexión y traspaso explícito del anfitrión.

## Desarrollo local

Requiere **Node.js 24** y **Python 3**. HTML, CSS y JavaScript sin framework ni instalación de paquetes para ejecutar el sitio. El navegador anfitrión ejecuta la lógica; Firebase transmite el estado.

```sh
git clone https://github.com/LorraineWong/avalon.git
cd avalon
node scripts/prepare-site.mjs
python3 -m http.server 4173 --directory dist
```

Usa la [vista previa sin conexión](http://localhost:4173/dev/ui-preview.html?state=home&lang=es) con jugadores simulados. La página principal normal conecta con el backend de Firebase de producción configurado.

Ejecuta `node tests/run-all.mjs` para las comprobaciones sin conexión. Más detalles en [Desarrollo](../development/DEVELOPMENT.md) y [Arquitectura](../development/ARCHITECTURE.md).

`site/` contiene el sitio; `scripts/` lo empaqueta; `tests/` y `dev/` ofrecen pruebas y vistas previas sin conexión; `firebase/` contiene las reglas de la base de datos.

## Idiomas y contribuciones

La interfaz, las guías y el README están disponibles en los nueve idiomas enlazados arriba. La documentación técnica detallada está principalmente en inglés y chino simplificado.

Se agradecen informes reproducibles, PR de alcance concreto y mejoras de traducción. Incluye pasos de reproducción; para cambios de texto, indica el idioma y una propuesta.

[Contribuir](../../CONTRIBUTING.md) · [Localización](../development/LOCALIZATION.md) · [Reglas compatibles](../game/BIG_BOX_RULES.md) · [Índice de documentación](../README.md)

## Proyecto y licencias

Código y documentación: [MIT](../../LICENSE). Las imágenes [quedan excluidas](../../site/assets/LICENSE.md); consulta [NOTICE](../../NOTICE). Los derechos del juego original y las licencias de terceros se tratan por separado.

El navegador anfitrión sigue siendo de confianza pese al cifrado. Consulta la [política de seguridad](../../.github/SECURITY.md) para el modelo de amenazas y los informes privados.

Creado y mantenido por Lorraine Wong para facilitar las partidas entre amigos. El desarrollo utiliza principalmente Claude Code y OpenAI Codex; las imágenes se generaron con GPT. No se usan ilustraciones oficiales de cartas ni se implica respaldo de los proveedores de IA.

[Contacto](mailto:hello@playavalonnow.com) · [Acerca del proyecto y apoyo](https://playavalonnow.com/about/es/) · [Apoyo voluntario](https://ko-fi.com/lorrainewong) · El apoyo no desbloquea funciones ni ventajas de juego.
