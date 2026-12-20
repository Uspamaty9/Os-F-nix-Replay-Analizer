#!/usr/bin/env bash
# Arma el zip v4 desde el v3 (intacto) + módulos nuevos + parches. Uso: bash wip-scouting/build-zip.sh   (desde la raíz del repo)
set -euo pipefail
R="$(cd "$(dirname "$0")/.." && pwd)"; V3="$R/Os-Fenix-Replay-Analyzer-Motor-Reproduccion-v3.zip"; OUT="$R/Os-Fenix-Replay-Analyzer-Motor-Reproduccion-v4-Scouting.zip"
T="$(mktemp -d)"; cd "$T"; unzip -q "$V3"; PRJ="$T/haxball-replay-analyzer.github.io-react"; P="$PRJ/src"
cp -r "$R/wip-scouting/src/scouting" "$P/"                       # centro de análisis
cp "$R/wip-scouting/src/extras.js" "$R/wip-scouting/src/settings.js" "$P/"
cp "$R/wip-scouting/src/components/"*.js "$R/wip-scouting/src/components/"*.scss "$P/components/"   # Home, Ajustes, pantalla Analizando…
rm -f "$P/components/ThemeEditor.js"                              # temas quitados
cp "$R/wip-scouting/brand/app.png" "$P/../public/brand/app.png"   # icono de la app
cp -r "$R/wip-tactics/src/tactics" "$P/"; mv "$P/tactics/scoutingProvider.js.optional" "$P/tactics/scoutingProvider.js"
python3 "$R/wip-tactics/integrate.py" "$P/index.js"               # pizarra sobre la repetición (2 líneas)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-sin-espera.patch" )   # entrar directo a la repetición
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-cartel-gol.patch" )   # el motor avisa cuándo dibuja el cartel de gol (para las sombras)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-capa-pizarra.patch" )   # capa de la pizarra bajo jugadores y aviso al salir de la repetición
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/fluidez.patch" )   # cámara cine con velocidad real del balón y grabación de video con cadencia pareja
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-fin-repeticion.patch" )   # aviso al llegar al final de la repetición (partidos unidos seguidos)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-avatares.patch" )   # el motor publica el avatar de HaxBall de cada jugador (para la bandeja de la pizarra)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-muestras.patch" )   # posiciones por segundo, tick de cada toque y x de las porterías
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-posicion.patch" )   # el motor publica la posición de la repetición (marcas de eventos)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-retroceso.patch" )   # retroceder en la repetición adapta el salto a la velocidad del dispositivo
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-cuadro.patch" )   # avanzar la repetición cuadro a cuadro (highlights reales rápidos)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-fotograma.patch" )   # cada toque guarda el fotograma real de la repetición (sincronía exacta de highlights)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-pausas.patch" )   # huella de posiciones: detectar pausas de la repetición (highlights las saltan)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-pista.patch" )   # velocidad del balón tras cada toque, fotograma en cada muestra, sonidos y cámara de director expuestos
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-gol-tiempo.patch" )   # cada gol guarda su tick y fotograma exactos (también los autogoles, que no tienen toque)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-cartel-tiempo.patch" )   # el cartel de gol del motor avanza con el tiempo del video y se vacía al cambiar de clip
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-camara-seguir.patch" )   # cámara «seguir balón» suave y limitada al mapa para los highlights
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/android-instalar-apk.patch" )   # actualizar dentro de la app: descarga el APK y abre el instalador (FenixNative.installApk)
( cd "$PRJ" && patch -p1 < "$R/wip-scouting/patches/game2-tiros.patch" )   # tiros a puerta en cualquier mapa: sentido según la portería rival, rozamiento del balón y rebotes en paredes (simulación ligera)
rm -f "$OUT"; zip -qr "$OUT" haxball-replay-analyzer.github.io-react; echo "OK $OUT"; echo "$T" > /tmp/build-zip-last
