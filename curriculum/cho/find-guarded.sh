#!/bin/bash
# find-guarded.sh <номера> <секунд> <процессов>: второй проход со сторожем по памяти
cd "$(dirname "$0")/../.."
caffeinate -i nice -n 15 node curriculum/cho/find.ts "$1" "$2" "$3" again &
main=$!
low=100
while kill -0 $main 2>/dev/null; do
  free=$(memory_pressure | awk '/free percentage/{gsub("%","",$NF); print $NF}')
  big=$(ps -axo ppid,rss | awk -v p=$main '$1==p && $2>m{m=$2} END{print int(m/1024)}')
  [ -n "$free" ] && [ "$free" -lt $low ] && low=$free && echo "$(date +%T) свободно $free%, крупнейший процесс $big МБ"
  if [ -n "$free" ] && { [ "$free" -lt 30 ] || [ "${big:-0}" -gt 2000 ]; }; then
    kids=$(pgrep -P $main); kill $main $kids
    echo "$(date +%T) СТОП: свободно $free%, крупнейший $big МБ"; exit 1
  fi
  sleep 3
done
wait $main; echo "готово, код $?"
