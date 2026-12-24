import sys,pickle,shutil; from purificador import *; from horno import *
ARTE,JPG,ESC=sys.argv[2],sys.argv[3],float(sys.argv[4]); z=pickle.load(open(sys.argv[1],'rb')); r=lambda a:[round(float(x),4) for x in a]
escribir(z,ARTE,'purificador',dict(scale=ESC,bones={k:r(BP[k]) for k in BP},q={k:r(QP[k]) for k in QP}),normales=True); shutil.copy(JPG,f'{ARTE}/purificador.jpg')
