#!/usr/bin/env bash
# Собирает GNU Go 3.8 под Windows в .work/ogs/bin/gnugo.exe. Запускать из корня проекта в Git Bash.
# Сначала распаковать: gnugo-3.8.tar.gz с ftp.gnu.org в .work/ogs/gnugo-src, колесо ziglang с pypi.org
# в .work/ogs/zig. На Mac и Linux сборка не нужна: `brew install gnugo` или `apt install gnugo`.
set -e
W=$PWD/.work/ogs
S=$W/gnugo-src/gnugo-3.8
P=$S/patterns
O=$W/build
D=$O/gen
Z=$W/zig/ziglang/zig.exe
rm -rf "$O"
mkdir -p "$D" "$W/bin"
ZIG_GLOBAL_CACHE_DIR=$(cygpath -m "$O/cache")
export ZIG_GLOBAL_CACHE_DIR ZIG_LOCAL_CACHE_DIR=$ZIG_GLOBAL_CACHE_DIR
[ -f "$S/config.h" ] || grep -v HAVE_CRTDBG_H "$S/config.vc" > "$S/config.h"
CC="$Z cc -target x86_64-windows-gnu -fno-sanitize=all -std=gnu89 -fcommon -w -DHAVE_CONFIG_H"
CC="$CC -I$S -I$S/engine -I$S/sgf -I$S/utils -I$P"

# С -O2 вспомогательные файлы ломают программу: она падает на первом ходу. Счёт ходов лежит в engine
# и в шаблонах, их ускорять можно: ходы совпадают со сборкой совсем без -O2.
compile() {
  local level=$1 && shift
  for file in "$@"; do
    echo "$level -c $file -o $O/$(basename "$(dirname "$file")")_$(basename "$file" .c).o"
  done | xargs -P 12 -L 1 $CC -fwrapv -fno-strict-aliasing
}
compile -O2 "$S"/engine/*.c
compile -O0 "$S"/utils/{getopt,getopt1,random,gg_utils,winsocket}.c "$S"/sgf/{sgf_utils,sgfnode,sgftree}.c \
  "$S"/interface/{main,play_ascii,play_gmp,play_gtp,play_solo,play_test,gmp,gtp}.c \
  "$P"/{mkpat,transform,dfa,joseki,mkeyes,mkmcpat,uncompress_fuseki,connections,helpers}.c

cd "$O"
"$Z" ar rcs engine.a engine_*.o
BASE="$(ls sgf_*.o utils_*.o | tr '\n' ' ') -lws2_32"
$CC patterns_{mkpat,transform,dfa}.o $BASE -o mkpat.exe
for tool in joseki mkeyes mkmcpat uncompress_fuseki; do $CC patterns_$tool.o engine.a $BASE -o $tool.exe; done

# Шаблоны: порядок и ключи из patterns/CMakeLists.txt.
JOSEKI=""
for pair in gogo:JG hoshi_keima:JHK hoshi_other:JHO komoku:JK sansan:JS mokuhazushi:JM takamoku:JT; do
  ./joseki.exe "${pair#*:}" "$P/${pair%:*}.sgf" > "$D/${pair%:*}.db"
  JOSEKI="$JOSEKI -i $D/${pair%:*}.db"
done
./mkpat.exe -X attpat -i "$P/attack.db" -o "$D/apatterns.c"
./mkpat.exe defpat -i "$P/defense.db" -o "$D/dpatterns.c"
./mkpat.exe -b handipat -i "$P/handicap.db" -o "$D/handipat.c"
./mkpat.exe -c influencepat -i "$P/influence.db" -o "$D/influence.c"
./mkpat.exe -c -b barrierspat -i "$P/barriers.db" -o "$D/barriers.c"
./mkpat.exe -b endpat -i "$P/endgame.db" -o "$D/endgame.c"
./mkpat.exe -c conn -i "$P/conn.db" -o "$D/conn.c"
./mkpat.exe -b fusekipat -i "$P/fuseki.db" -o "$D/fusekipat.c"
./mkpat.exe -b pat -i "$P/patterns.db" -i "$P/patterns2.db" -o "$D/patterns.c"
./mkpat.exe -C joseki $JOSEKI -o "$D/josekidb.c"
for name in aa_attackpat owl_vital_apat owl_attackpat owl_defendpat; do
  ./mkpat.exe -D -m -b -t "$P/${name}s.dtr" $name -i "$P/${name}s.db" -o "$D/$name.c"
done
for size in 9 13 19; do ./uncompress_fuseki.exe $size "$P/fuseki$size.dbz" c > "$D/fuseki$size.c"; done
./mkeyes.exe < "$P/eyes.db" > "$D/eyes.c"
./mkmcpat.exe "$P"/mc_{montegnu_classic,mogo_classic,uniform}.db > "$D/mcpat.c"
compile -O2 "$D"/*.c

$CC interface_*.o engine_*.o gen_*.o patterns_{connections,helpers,transform}.o $BASE -o "${1:-$W/bin/gnugo.exe}"
"${1:-$W/bin/gnugo.exe}" --version | head -1
