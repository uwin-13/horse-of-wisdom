"""Builds the horse: body from the CC0 base (Loop subdivided, resculpted), head as a new lofted surface with
modelled eyelids, nostrils, lips and ears, all sculpted with strokes along anatomical lines.
Run: python3 mesh.py 1 && python3 pack.py"""
import json,sys,os,numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'tools'))
from geo import *
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from PIL import Image
DBG='dbg' in sys.argv
# ---------------------------------------------------------------- base mesh
im=np.array(Image.open('src-assets/palette.png').convert('RGB')).astype(int);d=json.load(open('src-assets/welded.json'))
H,W=im.shape[:2];nb=len(d['bones']);B={b:i for i,b in enumerate(d['bones'])}
P=np.array([v['p'] for v in d['V']]);Wt=np.zeros((len(P),nb))
for i,v in enumerate(d['V']):
    for b,w in v['w'].items(): Wt[i,int(b)]=w
Wt/=Wt.sum(1,keepdims=True)
F=np.array([f['t'] for f in d['F']]);UV=np.array([f['uv'] for f in d['F']])
col=im[np.clip((UV[:,1]%1*H).astype(int),0,H-1),np.clip((UV[:,0]%1*W).astype(int),0,W-1)];ctr=P[F].mean(1);R=np.zeros(len(F),int)
R[(col.sum(1)<60)&(ctr[:,2]<0)]=3;R[(ctr[:,1]<.5)&((col[:,0]>240)|((ctr[:,1]<.17)&(col[:,0]>200)))]=1
k=R!=3;F=F[k];R=R[k]
hoof=np.zeros(len(P));cn=np.zeros(len(P))
for k in range(3): np.add.at(hoof,F[:,k],(R==1)*1.);np.add.at(cn,F[:,k],1.)
hoof/=np.maximum(cn,1);X=np.hstack([P,Wt,hoof[:,None]])
X,F,_=loop(X,F);X,F,_=compact(X,F)
g=lambda v,c,w:np.exp(-((v-c)/w)**2);ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def shape(P):
    """large proportions: rounder croup, tucked belly, deeper girth, arched crest"""
    P=P.copy();x,y,z=P.T.copy();ax=np.abs(x);body=(z<.62)&(y>.8)
    P[:,1]-=.085*np.clip((-z-.50)/.28,0,1)**1.6*np.clip((y-1.12)/.3,0,1)*(z<-.3);P[:,2]+=.03*np.clip((-z-.62)/.15,0,1)*np.clip((y-1.25)/.2,0,1)
    P[:,1]+=.028*g(z,-.38,.2)*np.clip((y-1.2)/.2,0,1)*body;P[:,1]-=.022*g(z,-.02,.22)*np.clip((y-1.2)/.2,0,1)*body
    P[:,1]+=.030*g(z,-.40,.15)*np.clip((1.15-y)/.2,0,1)*np.clip((y-.80)/.06,0,1)*(ax<.2);P[:,1]-=.05*g(z,.26,.24)*np.clip((1.1-y)/.2,0,1)*np.clip((y-.80)/.04,0,1)*(ax<.2)
    P[:,1]-=.050*g(z,-.02,.30)*np.clip((1.12-y)/.24,0,1)*np.clip((y-.72)/.04,0,1)*(ax<.30)*(z<.55);P[:,0]*=1+.075*g(z,.0,.30)*g(y,1.0,.17)*(z<.55)
    P[:,1]+=.016*g(z,.34,.13)*np.clip((y-1.28)/.12,0,1)*(ax<.12) # withers
    P[:,0]*=1+.10*g(z,-.02,.3)*g(y,1.12,.2)*body;P[:,0]*=1+.10*g(z,-.55,.22)*g(y,1.18,.22)*(z<-.2)
    neck=np.clip((z-.35)/.15,0,1)*np.clip((1.22-z)/.12,0,1);cr_=np.clip((y-(1.30+.58*(z-.35)))/.18,0,1)
    P[:,1]+=.045*neck*cr_*g(z,.84,.3);P[:,2]-=.012*neck*cr_;P[:,0]*=1+.16*neck*g(z,.75,.3);return P
X[:,:3]=shape(X[:,:3])
# finer where the form is bony or close to the eye: neck top, chest, shoulder, legs
c=X[F][:,:,:3].mean(1)
mark=(c[:,2]>.62)&(c[:,1]>.98)|(c[:,1]<.72)&(c[:,1]>.12)|(np.abs(c[:,0])>.10)&(((c[:,2]>.42)|(c[:,2]<-.45))&(c[:,1]<1.10)&(c[:,1]>.12))
X,F,_=split(X,F,mark)
c=X[F][:,:,:3].mean(1);X,F,_=split(X,F,(c[:,2]>.70)&(c[:,1]>.97)&(c[:,1]<1.27)&(np.abs(c[:,0])<.21)) # breast
# ---------------------------------------------------------------- head: loft through a control net
ZC=1.055;keep=(X[F][:,:,2].max(1)<ZC);nk_F=F[keep]
BP=X[:,:3].copy();BW=X[:,3:3+nb].copy();Bt=cKDTree(BP)
# dorsal and ventral midline per station, then rows 1..9 as (v,w): v along dorsal-ventral (+1..-1), w half width
ST=[ # D(y,z)        V(y,z)         rows
 ((1.968,1.192),(1.592,1.100),[(.975,.034),(.88,.064),(.69,.084),(.48,.094),(.26,.099),(.02,.101),(-.28,.097),(-.60,.079),(-.88,.044)]),
 ((1.946,1.262),(1.568,1.150),[(.98,.040),(.90,.070),(.69,.089),(.44,.099),(.20,.104),(-.06,.105),(-.36,.101),(-.68,.083),(-.92,.043)]),
 ((1.877,1.320),(1.553,1.203),[(.99,.040),(.925,.073),(.70,.096),(.42,.107),(.16,.109),(-.12,.107),(-.42,.099),(-.74,.078),(-.95,.038)]),
 ((1.803,1.376),(1.539,1.243),[(.99,.037),(.92,.073),(.68,.099),(.38,.106),(.10,.103),(-.18,.098),(-.48,.087),(-.79,.066),(-.965,.031)]),
 ((1.720,1.410),(1.520,1.274),[(.985,.030),(.92,.055),(.68,.073),(.36,.082),(.06,.085),(-.22,.079),(-.52,.068),(-.82,.051),(-.97,.025)]),
 ((1.643,1.436),(1.494,1.301),[(.985,.025),(.92,.045),(.67,.057),(.34,.064),(.04,.066),(-.24,.062),(-.52,.054),(-.82,.041),(-.97,.021)]),
 ((1.578,1.460),(1.466,1.326),[(.985,.023),(.92,.040),(.68,.050),(.36,.055),(.06,.056),(-.20,.053),(-.43,.049),(-.66,.042),(-.92,.024)]),
 ((1.526,1.482),(1.440,1.346),[(.985,.024),(.92,.043),(.70,.056),(.44,.061),(.20,.061),(-.01,.057),(-.18,.053),(-.34,.048),(-.76,.036)]),
 ((1.488,1.494),(1.413,1.370),[(.98,.025),(.88,.046),(.67,.059),(.42,.062),(.18,.059),(-.03,.054),(-.20,.049),(-.36,.043),(-.74,.034)]),
 ((1.460,1.502),(1.400,1.399),[(.95,.023),(.82,.041),(.60,.052),(.35,.054),(.12,.050),(-.08,.045),(-.26,.039),(-.42,.034),(-.76,.027)]),
 ((1.439,1.500),(1.402,1.428),[(.93,.020),(.76,.034),(.52,.041),(.27,.042),(.05,.038),(-.14,.033),(-.31,.028),(-.45,.023),(-.76,.018)]),
 ((1.425,1.491),(1.4085,1.451),[(.90,.013),(.72,.021),(.48,.025),(.24,.025),(.02,.022),(-.16,.018),(-.33,.014),(-.46,.012),(-.76,.010)]),
 ((1.4165,1.469),(1.4165,1.469),[(0,0)]*9)]
ST=[(D,V,[(v,w*k) for v,w in r]) for (D,V,r),k in zip(ST,[1,1,1,1,.985,.955,.93,.925,.93,.94,.95,.96,1])] # a finer muzzle
NS=len(ST)+1
net=np.zeros((NS,11,3))
# ring 0 is the neck itself, cut at z=ZC
tmp=X[:,:3]
hi=ray(np.array([[1e-4,3,ZC]]),np.array([[0,-1.,0]]),tmp,F)[0];lo=ray(np.array([[1e-4,.0,ZC]]),np.array([[0,1.,0]]),tmp,F)
top=3-hi;bot=lo[0]
def half(y): # half width of the base at height y on the cut
    r=ray(np.stack([np.full(len(y),.5),y,np.full(len(y),ZC)],1),np.tile([-1.,0,0],(len(y),1)),tmp,F);return .5-r
ys=np.linspace(top-.004,bot+.004,60);hw=np.nan_to_num(half(ys),nan=0.);pl=np.vstack([[0,top],np.stack([hw,ys],1),[0,bot]]);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pl,axis=0),axis=1))]
q=np.interp(np.linspace(0,1,11),L/L[-1],pl[:,0]),np.interp(np.linspace(0,1,11),L/L[-1],pl[:,1]);net[0]=np.stack([q[0],q[1],np.full(11,ZC)],1)
for i,(D,V,r) in enumerate(ST):
    D,V=np.array(D),np.array(V);cc=(D+V)/2;U=(D-V)/2
    for j,(v,w) in enumerate([(1,0)]+r+[(-1,0)]): net[i+1,j]=[w,*(cc+v*U)]
s_=np.r_[0,np.cumsum([max(.02,np.linalg.norm(net[i+1]-net[i],axis=1).mean()) for i in range(NS-1)])]
Sx=CubicSpline(s_,net,axis=0,bc_type='natural')
def surf(t,u):
    """point on the loft; t in stations (0 neck .. 13 lips), u in rows (0 bridge of the nose .. 10 chin)"""
    t=np.atleast_1d(np.asarray(t,float));u=np.atleast_1d(np.asarray(u,float));s=np.interp(t,np.arange(NS),s_);c=Sx(s);o=np.zeros((len(t),3))
    for i in range(len(t)):
        o[i,0]=CubicSpline(np.arange(11),c[i,:,0],bc_type=((2,0),(2,0)))(u[i]);o[i,1:]=CubicSpline(np.arange(11),c[i,:,1:],bc_type='clamped')(u[i])
    return o
# rings: even spacing on the cheek, tighter toward the lips
NR,NU=70,42;tt=np.interp(np.linspace(0,1,NR),np.r_[0,.10,.50,.74,.90,1],[0,1.2,5.0,8.0,10.3,13]);uu=np.linspace(0,10,NU+1)
G=np.zeros((NR,NU+1,3));sv=np.interp(tt,np.arange(NS),s_);C=Sx(sv)
for i in range(NR): G[i,:,0]=CubicSpline(np.arange(11),C[i,:,0],bc_type=((2,0),(2,0)))(uu);G[i,:,1:]=CubicSpline(np.arange(11),C[i,:,1:],bc_type='clamped')(uu)
G[:,:,0]=np.maximum(G[:,:,0],0);G[:,0,0]=G[:,-1,0]=0
# right half only for now (x>0); faces wound outward
idx=np.arange(NR*(NU+1)).reshape(NR,NU+1);hf=[]
for i in range(NR-1):
    for j in range(NU):
        a,b,c_,d_=idx[i,j],idx[i,j+1],idx[i+1,j+1],idx[i+1,j]
        if i==NR-2: hf.append([a,b,d_] if False else [a,b,idx[NR-1,0]])
        else: hf+= [[a,b,d_],[b,c_,d_]] if (i+j)%2 else [[a,b,c_],[a,c_,d_]]
hP=G.reshape(-1,3);hF=np.array(hf);hP,hF,kp=compact(hP,hF);hT=np.stack([np.repeat(tt,NU+1),np.tile(uu,NR)],1)[kp]
if (np.cross(hP[hF[:,1]]-hP[hF[:,0]],hP[hF[:,2]]-hP[hF[:,0]])[:,0]).sum()<0: hF=hF[:,::-1]
exec(open(os.path.join('tools','face.py')).read())
