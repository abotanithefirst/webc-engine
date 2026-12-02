#!/bin/sh
# Optional rebuild of bundled two-sector demo using GNU binutils.
set -eu
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
as --32 -o "$tmp/demo.o" examples/x86/demo.S
ld -m elf_i386 -Ttext 0x7c00 --oformat binary -o web/x86-demo.img "$tmp/demo.o"
