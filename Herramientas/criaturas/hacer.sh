#!/bin/sh
# Rehace los enemigos desde cero: modela, pinta y los deja en arte/. Hace falta: pip install numpy scipy scikit-image numba opencv-python xatlas pymeshlab
# formas.py: las cuentas para esculpir · hueso.py: el esqueleto · horno.py: atlas, sombra propia y formato del juego
cd "$(dirname "$0")" && A=../../../arte
python3 hacer_bendito.py /tmp/ben.pkl && python3 pintar_bendito.py /tmp/ben.pkl /tmp/bendito.jpg && python3 empacar_bendito.py /tmp/ben.pkl $A /tmp/bendito.jpg 1.09
python3 hacer_purificador.py /tmp/pur.pkl && python3 pintar_purificador.py /tmp/pur.pkl /tmp/purificador.jpg && python3 empacar_purificador.py /tmp/pur.pkl $A /tmp/purificador.jpg 1.316
