#!/bin/sh
# Contrôle complet d'une ou deux îles, PC et téléphone en même temps : sh tools/iles/tout.sh <dossier des images> <île> [<île>]
O=$1; shift; cd "$(dirname "$0")/../.." || exit 1; K=0; P=""
for i in "$@"; do for m in pc tel; do timeout 170 node tools/iles/controle.mjs "$O" $i --$m > "$O/$i-$m.txt" 2>&1 & P="$P $!"; done; done
for p in $P; do wait $p || K=1; done
for i in "$@"; do for m in pc tel; do grep -v "  ok" "$O/$i-$m.txt"; done; done; exit $K
