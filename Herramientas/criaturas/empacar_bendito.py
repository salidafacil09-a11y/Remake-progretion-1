import sys,pickle,shutil; from bendito import *; from horno import *
ARTE,JPG,ESC=sys.argv[2],sys.argv[3],float(sys.argv[4]); z=pickle.load(open(sys.argv[1],'rb')); r=lambda a:[round(float(x),4) for x in a]
escribir(z,ARTE,'bendito',dict(scale=ESC,bones={k:r(BO[k]) for k in BO},q={k:r(QO[k]) for k in QO},largo={k:r(LAR[k]) for k in LAR},pet=[r([a,*(pa-J['head']),*(pb-pa)]) for a,pa,pb in z['piv']],est=r(np.array([0,1.36,0])-J['head'])),z['blanco']); shutil.copy(JPG,f'{ARTE}/bendito.jpg')
