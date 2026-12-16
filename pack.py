# packs mesh + rig into one compact script
import json,base64,numpy as np
m=np.load('src-assets/mesh.npz');P,N,F,J,W,R=[m[k] for k in('P','N','F','J','W','R')]
assert len(P)<65536 and np.abs(P).max()<2.18
b=b''.join([np.round(P*15000).astype('<i2').tobytes(),F.astype('<u2').tobytes(),np.round(N*32767).astype('<i2').tobytes(),np.round(W*255).astype('u1').tobytes(),J.astype('u1').tobytes(),np.round(np.clip(R,0,1)*255).astype('u1').tobytes()])
rig=json.load(open('src-assets/rig.json'))
s='// Horse rig, clips and body from Mesh2Motion (CC0 public domain); head, sculpt and surface data made for this piece.\nwindow.HORSE_DATA='+json.dumps({'nv':len(P),'nf':len(F),'face':json.loads(str(m['face'])),'mesh':base64.b64encode(b).decode(),'rig':rig},separators=(',',':'))+';\n'
open('site/horse-data.js','w').write(s);print(len(s)//1024,'KB')
