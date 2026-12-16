# continues mesh.py: patches for eye, nostril and ear, then the join to the neck, the strokes, and the bake
E3=lambda o,f:(lambda o:(lambda f:(o,f,np.cross(o,f)))(nrm(f-(f@o)*o)))(nrm(np.asarray(o,float)))
class Patch: pass
attr=lambda n:np.zeros((n,4)) # dark skin, lid weight, stroke mask, inner ear
hA=attr(len(hP));hA[:,2]=1
def cut(inside):
    """remove half-head faces touching the region, return the border loop of the hole"""
    global hF
    k=~inside[hF].any(1);hF=hF[k];c=hP[inside].mean(0) if inside.any() else 0
    L=[l for l in loops(hF)];return L
def add(Q,FQ,A):
    global hP,hF,hA
    n=len(hP);hP=np.vstack([hP,Q]);hF=np.vstack([hF,FQ+n]) if len(FQ) else hF;hA=np.vstack([hA,A]);return n
def rings(nr,nt,flip=False):
    f=[]
    for i in range(nr-1):
        for j in range(nt):
            a,b,c,d_=i*nt+j,i*nt+(j+1)%nt,(i+1)*nt+(j+1)%nt,(i+1)*nt+j;f+=[[a,b,d_],[b,c,d_]] if (i+j)%2 else [[a,b,c],[a,c,d_]]
    f=np.array(f);return f[:,::-1] if flip else f
def stitch(inside,ring_ids,centre,n0_):
    """cut the region out and zip its border to a patch ring (ids run counter clockwise seen from outside)"""
    global hF
    k=~inside[hF].any(1);hF=hF[k];L=loops(hF);L=min([l for l in L if len(l)>8 and max(l)<n0_],key=lambda l:np.linalg.norm(hP[l].mean(0)-centre))
    n=np.cross(hP[ring_ids]-centre,hP[np.roll(ring_ids,-1)]-centre).sum(0);r=list(ring_ids)
    nl=np.cross(hP[L]-centre,hP[np.roll(L,-1)]-centre).sum(0)
    if n@nl<0: r=r[::-1]
    Z=zip_angle(hP,L,r,centre,n);hF=np.vstack([hF,Z])
    return L
# ---------------- eye: lids that really wrap an eyeball
base=hP.copy();bF=hF.copy()
def stroke(P,N,line,h,w,ends=(.2,.2),p=2,mask=None):
    """raise (h>0) or carve (h<0) along a line in 3d, symmetric in x"""
    Q=P*[1,1,1];Q=np.abs(P[:,:1])*[1,0,0]+P*[0,1,1];L=cr(line);dd,fr=pdist(Q,L);e=ss(0,ends[0],fr) if ends[0]>0 else 1.;f_=ss(1,1-ends[1],fr) if ends[1]>0 else 1.
    a=h*np.exp(-np.abs(dd/w)**p)*e*f_
    return P+N*(a if mask is None else a*mask)[:,None]
T=lambda *q:surf([a for a,_ in q],[b for _,b in q])
def eye_up():
    """pre-shape: the orbit stands proud of the skull"""
    global hP
    N=normals(hP,hF);e=np.array([.104,1.752,1.342]);a=.0085*np.exp(-(np.linalg.norm((hP-e)*[1,1,1],axis=1)/.044)**2);hP=hP+N*a[:,None]
eye_up()
hit=ray(np.array([[.4,1.750,1.345]]),np.array([[-1.,0,0]]),hP,hF)[0];eS=np.array([.4-hit,1.750,1.345])
N=normals(hP,hF);nS=nrm(N[np.argsort(np.linalg.norm(hP-eS,axis=1))[:12]].mean(0))
eO,eF,eU=E3(.35*nS+.65*nrm(np.array([.83,.0,.55])),np.array([0,-np.sin(.42),np.cos(.42)]));eU=-eU if eU[1]<0 else eU
RE=.0345;RL=RE+.0018;eC=eS-eO*(RE-.0025) # eyeball centre: the cornea barely passes the orbit
print('eye',eC.round(4),'out',eO.round(3),'front',eF.round(3),'up',eU.round(3))
NT=56;th=np.arange(NT)/NT*2*np.pi
def almond(th,k=1.):
    a=.0236*np.cos(th);s=np.sin(th);up=s>0;sh=np.abs(s)
    # upper arch peaks ahead of the middle, lower one is flatter; the front corner is drawn out and lower
    b=np.where(up,.0152*sh**.92*(1+.16*np.cos(th)-.10*np.cos(2*th)),-.0112*sh**1.05*(1-.12*np.cos(th)))
    a=a+.0030*np.exp(-((np.cos(th)-1)/.10)**2);b=b-.0032*ss(.35,1,np.cos(th))+.0012*ss(.3,1,-np.cos(th));return a*k,b*k
hgt=lambda a,b,o,f,u,c:ray(c+a[:,None]*f+b[:,None]*u+o*.2,np.tile(-o,(len(a),1)),hP,hF) # distance down to the surface
SR=np.array([-.10,-.07,0,.05,.11,.18,.25,.31,.37,.45,.55,.68,.84,1.0]);aa,ab=almond(th);oa,ob=.0420*np.cos(th),.0385*np.sin(th)+.002
Q=[];A=[];clos=-.0112*np.abs(np.sin(th))*.55-.002
for s in SR:
    if s<0: # the wet edge, then tucked behind the eyeball
        q=.94 if s<-.08 else .965;a,b=aa*(1.10 if s<-.08 else q),ab*(1.14 if s<-.08 else q);rr=RE-.0035 if s<-.08 else RE+.0004
        h=np.sqrt(np.maximum(rr*rr-a*a-b*b,1e-6))
    else:
        a,b=aa+(oa-aa)*s,ab+(ob-ab)*s;hb=.2-hgt(a,b,eO,eF,eU,eC);hl=np.sqrt(np.maximum(RL**2-a*a-b*b,0.));up=ss(-.15,.5,np.sin(th));lo=ss(.1,-.5,np.sin(th));fr=ss(.2,1,np.cos(th))
        k=ss(.04,.50,s)*(1-lo)+ss(-.02,.34,s)*lo;h=hl*(1-k)+hb*k
        h=h+up*(.0010*g(s,.12,.08)-.0017*g(s,.27,.055)+.0022*g(s,.45,.13)-.0006*g(s,.39,.035)+.0016*g(s,.72,.2))+lo*(.0005*g(s,.11,.08)-.0003*g(s,.25,.06))
        h=np.maximum(h,np.sqrt(np.maximum((RE+.0013)**2-a*a-b*b,0.)))
        h=h-.0*g(s,.16,.14)*(ss(.86,1,np.cos(th))+.8*ss(.86,1,-np.cos(th)))
    Q.append(eC+a[:,None]*eF+b[:,None]*eU+h[:,None]*eO)
    # lid weight: angle about the corner to corner axis that brings this margin to the closing line, as a share of 1 rad
    an=np.arctan2(b,h)-np.arctan2(np.full(NT,0)+clos,np.sqrt(RL**2-np.minimum(a*a,RL**2*.9)-clos**2));wl=np.where(np.sin(th)>0,np.maximum(an,0),0)*ss(.60,.04,s)*ss(0,.25,np.sin(th)) if s>=0 else None
    if s<0: an=np.arctan2(ab,np.sqrt(RL**2-aa*aa-ab*ab))-np.arctan2(clos,np.sqrt(RL**2-aa*aa-clos**2));wl=np.where(np.sin(th)>0,np.maximum(an,0),0)*ss(0,.25,np.sin(th))
    A.append(np.stack([np.full(NT,1. if s<=.06 else float(1-ss(.05,.30,s))),wl,np.full(NT,float(ss(.35,.9,s))),np.zeros(NT)],1))
Qe=np.vstack(Q);Ae=np.vstack(A);fe=rings(len(SR),NT)
if (np.cross(Qe[fe[NT*6*2:,1]]-Qe[fe[NT*6*2:,0]],Qe[fe[NT*6*2:,2]]-Qe[fe[NT*6*2:,0]])@eO).sum()<0: fe=fe[:,::-1]
eye_s=np.repeat(SR,NT)
# ---------------- nostril: a comma with a rolled rim and a real passage
n0=surf(8.78,2.45)[0];N=normals(hP,hF);nn=nrm(N[np.argsort(np.linalg.norm(hP-n0,axis=1))[:10]].mean(0))
nO,nU,nW=E3(nrm(nn+np.array([.0,0,.35])),np.array([.30,.86,-.36]));nW=nW if nW[0]>0 else -nW # up the comma, and sideways (lateral)
n0=np.array([.4,0,0])*0+n0;NM=44;tn=np.arange(NM)/NM*2*np.pi
def comma(th,k=1.):
    c_,s=np.cos(th),np.sin(th);b=.0250*c_;a=.0122*s*(1-.46*c_);a=a+.0075*(b/.0250)**2*np.where(b>0,1,.25)-.002;return a*k,b*k
na,nb_=comma(tn);oa,ob=.0270*np.sin(tn)+.001,.0385*np.cos(tn)+.001;SN=np.array([-1.0,-.75,-.5,-.28,-.12,0,.08,.18,.32,.5,.74,1.]);Q=[];A=[]
for s in SN:
    if s<0: k=1-.55*(-s)**1.2;a,b=na*k,nb_*k+.010*s*s;h=.2-hgt(na*.9,nb_*.9,nO,nW,nU,n0)+.0022-.034*(-s)**.8;h=np.full(NM,h.mean())*min(1,-s*3)+h*(1-min(1,-s*3))
    else:
        a,b=na+(oa-na)*s,nb_+(ob-nb_)*s;h=.2-hgt(a,b,nO,nW,nU,n0);med=ss(.2,-.8,np.sin(tn));h=h+(.0012+.0034*med)*g(s,.16,.24)*(1-.6*ss(.3,1,np.cos(tn)))-.0012*g(s,.74,.2)*med
        h=h+.0030*g(s,0,.6)*med
    Q.append(n0+a[:,None]*nW+b[:,None]*nU+h[:,None]*nO);A.append(np.stack([np.full(NM,float(1-.75*ss(0,.8,s)) if s>=0 else 1.),np.zeros(NM),np.full(NM,float(ss(.3,1,s))),np.zeros(NM)],1))
Qn=np.vstack(Q);An=np.vstack(A);fn_=rings(len(SN),NM);v=len(SN)-3
if (np.cross(Qn[fn_[NM*14:,1]]-Qn[fn_[NM*14:,0]],Qn[fn_[NM*14:,2]]-Qn[fn_[NM*14:,0]])@nO).sum()<0: fn_=fn_[:,::-1]
Qn=np.vstack([Qn,Qn[:NM].mean(0)-nO*.004]);An=np.vstack([An,[1,0,0,0]]);cap=np.array([[j,(j+1)%NM,len(Qn)-1] for j in range(NM)]);cap=cap if np.cross(Qn[cap[0,1]]-Qn[cap[0,0]],Qn[cap[0,2]]-Qn[cap[0,0]])@nO>0 else cap[:,::-1];fn_=np.vstack([fn_,cap])
# ---------------- ear: a leaf rolled at the foot, with an inner face
rU=nrm(np.array([.13,.93,.30]));rO=np.array([.52,-.1,.85]);rO=nrm(rO-(rO@rU)*rU);rW=np.cross(rU,rO);rW=rW if rW[0]>0 else -rW # rW lateral
r0=np.array([.058,1.935,1.212]);q=ray(np.array([r0+rU*.2]),np.array([-rU]),hP,hF)[0];r0=r0+rU*(.2-q);NE=40;te=np.arange(NE)/NE*2*np.pi;EH=.120
BC=np.stack([.0265*np.sin(te),-.0250*np.cos(te)],1) # foot of the ear in (W,O)
bh=ray(r0+BC[:,:1]*rW+BC[:,1:]*rO+rU*.2,np.tile(-rU,(NE,1)),hP,hF);Bp=r0+BC[:,:1]*rW+BC[:,1:]*rO+rU*(.2-bh)[:,None]
qq=np.abs(((te+np.pi)%(2*np.pi))-np.pi)/np.pi;sg=np.sign(np.sin(te)+1e-9)*(qq>1e-6)
hr=.024+(EH-.024)*(.5+.5*np.cos(np.pi*qq))**.92;lw=.0262*np.sin(np.pi*qq)**np.where(qq<.5,1.75,.72)
Rp=r0+rU*hr[:,None]+rW*(sg*lw*(1-.0))[:,None]+rO*(.012*np.sin(np.pi*qq)-.004+.010*(1-qq)**6)[:,None]-np.array([1.,0,0])*(.016*(np.maximum(hr/EH-.45,0)/.55)**2)[:,None]
hb_=np.cos(te/2)**2;Pit=r0+rU*.004+rW*(.006*np.sin(te))[:,None]-rO*(.005*np.cos(te))[:,None];Q=[];A=[]
for s in [1,.86,.70,.54,.39,.26,.15,.06]: # foot to rim, outside
    t=1-s;p_=Bp*(1-t)+Rp*t-rO*(.0165*hb_*np.sin(np.pi*t**.85))[:,None]+rW*(sg*.004*np.sin(np.pi*t))[:,None]*1.;Q.append(p_);A.append(np.stack([np.zeros(NE),np.zeros(NE),np.full(NE,float(ss(.8,1,s))),np.zeros(NE)],1))
Q.append(Rp);A.append(np.stack([np.zeros(NE)+.1,np.zeros(NE),np.zeros(NE),np.zeros(NE)+.1],1))
cR=Rp.mean(0)
for t in [.035,.12,.25,.42,.6,.8,1]: # rim to pit, inside
    p_=Rp*(1-t)+Pit*t-rO*(.0135*hb_*np.sin(np.pi*t**.9))[:,None]-rO*.0015;Q.append(p_);A.append(np.stack([np.zeros(NE),np.zeros(NE),np.zeros(NE),np.full(NE,float(ss(0,.3,t)))],1))
Qr=np.vstack(Q);Ar=np.vstack(A);fr_=rings(16,NE);v=np.cross(Qr[fr_[:NE*8,1]]-Qr[fr_[:NE*8,0]],Qr[fr_[:NE*8,2]]-Qr[fr_[:NE*8,0]]);cc=Qr[fr_[:NE*8]].mean(1)-(r0+rU*.05)
if (v*cc).sum()<0: fr_=fr_[:,::-1]
# ---------------- sew the patches into the half head
def frame(Q,c,f,u): q=Q-c;return q@f,q@u,q@np.cross(f,u)
n=add(Qe,fe,Ae);a,b,o=frame(hP[:n],eC,eF,eU);ins=np.zeros(len(hP),bool);ins[:n]=((a/.0455)**2+((b-.002)/.0420)**2<1)&(np.linalg.norm(hP[:n]-eS,axis=1)<.065);stitch(ins,np.arange(n+NT*(len(SR)-1),n+NT*len(SR)),eS,n)
n=add(Qn,fn_,An);a,b,o=frame(hP[:n],n0,nW,nU);ins=np.zeros(len(hP),bool);ins[:n]=((a-.001)/.0300)**2+((b-.001)/.0415)**2<1;ins&=np.linalg.norm(hP-n0,axis=1)<.052;stitch(ins,np.arange(n+NM*(len(SN)-1),n+NM*len(SN)),n0,n)
n=add(Qr,fr_,Ar);a,b,o=frame(hP[:n],r0,rW,rO);ins=np.zeros(len(hP),bool);ins[:n]=(a/.0300)**2+(b/.0285)**2<1;ins&=np.linalg.norm(hP-r0,axis=1)<.05;stitch(ins,np.arange(n,n+NE),r0,n)
hP,hF,kp=compact(hP,hF);hA=hA[kp]
is_ear=np.zeros(len(hP));pass
# ---------------- mirror, weights, join to the neck
mid=np.abs(hP[:,0])<1e-7;mi=np.where(mid,np.arange(len(hP)),-1);o=np.where(~mid)[0];mi[o]=len(hP)+np.arange(len(o));P1=np.vstack([hP,hP[o]*[-1,1,1]]);A1=np.vstack([hA,hA[o]]);F1=np.vstack([hF,mi[hF][:,::-1]])
def head_w(Q):
    w=np.zeros((len(Q),nb));dd,ii=Bt.query(Q,k=6);q=1/(dd+.004);q/=q.sum(1,keepdims=True);wb=(BW[ii]*q[:,:,None]).sum(1);wb/=wb.sum(1,keepdims=True)
    # pure skull past the throatlatch
    a=ss(1.085,1.185,Q[:,2]+.28*np.clip(Q[:,1]-1.72,-.3,.25));hb=np.zeros(nb);hb[B['head']]=1
    for e in('ear_1_l','ear_2_l','ear_leaf_l','ear_1_r','ear_2_r','ear_leaf_r','nose','head_leaf','mouth','mouth_tip'):
        wb[:,B['head']]+=wb[:,B[e]];wb[:,B[e]]=0
    w=wb*(1-a)[:,None]+hb*a[:,None];jl=surf([8,9,10,11,12,13],[8.,8,8,8,8,5]);d_=surf([8,9,10,11,12],[10]*5)
    # lower lip and chin ride on the jaw, a little
    ml=np.interp(Q[:,2],jl[:,2],jl[:,1]);j_=ss(0,.016,ml-Q[:,1]-.001)*ss(1.335,1.395,Q[:,2]+.4*(1.44-Q[:,1]))*(Q[:,1]<1.50)
    w*=(1-j_)[:,None];w[:,B['mouth']]+=j_
    h=(Q-r0*[1,1,1])@rU;
    for s,e in((1,'ear_1_l'),(-1,'ear_1_r')):
        q=Q*[s,1,1]-r0;h=q@rU;rad=np.hypot(q@rW,q@rO);e_=ss(.006,.045,h)*(rad<.05)*(Q[:,0]*s>0);w*=(1-e_)[:,None];w[:,B[e]]+=e_
    return w
W1=head_w(P1);NV,NFk,_=X[:,:3],nk_F,0;cX,cF,ku=compact(X,nk_F);n=len(P1)
P2=np.vstack([P1,cX[:,:3]]);W2=np.vstack([W1,cX[:,3:3+nb]]);hoof=np.r_[np.zeros(n),cX[:,3+nb]];A2=np.vstack([A1,np.tile([0,0,1.,0],(len(cX),1))]);F2=np.vstack([F1,cF+n])
La=max([l for l in loops(cF+n) if P2[l][:,2].mean()>.9],key=len);Lb=max([l for l in loops(F1) if P2[l][:,2].mean()<ZC+.03],key=len);F2=np.vstack([F2,zipper(P2,La,Lb[::-1])])
print('open loops',[(len(l),P2[l].mean(0).round(2).tolist()) for l in loops(F2)])
# the dock: a short tapered core under the tail hair, closing the croup
Lt=max([l for l in loops(F2) if P2[l][:,2].mean()<-.5],key=len);nt=len(Lt);c0=P2[Lt].mean(0);rad=P2[Lt]-c0;dk=[(-.695,1.376,.74),(-.735,1.377,.56),(-.79,1.379,.42),(-.85,1.381,.30),(-.90,1.382,.18)];n=len(P2);Qd=[];Wd=[]
for z,y,k in dk:
    u_=nrm(rad*[1,1,0])*.046*k;Qd.append(np.array([0,y,z])+u_);w=np.zeros(nb);tz=np.interp(-z,[.637,.933,1.242],[0,1,2]);i0=int(min(tz,1));f_=tz-i0;w[B['tail_%d'%(i0+1)]]=1-f_;w[B['tail_%d'%(i0+2)]]+=f_;Wd.append(np.tile(w,(nt,1)))
Qd=np.vstack(Qd+[np.array([[0,1.383,-.912]])]);Wd=np.vstack(Wd+[Wd[-1][:1]]);R_=[np.array(Lt)[::-1]]+[n+np.arange(i*nt,(i+1)*nt)[::-1] for i in range(len(dk))];fd=[]
for a,b in zip(R_[:-1],R_[1:]):
    for j in range(nt): fd+=[[a[j],a[(j+1)%nt],b[(j+1)%nt]],[a[j],b[(j+1)%nt],b[j]]]
for j in range(nt): fd.append([R_[-1][j],R_[-1][(j+1)%nt],n+len(Qd)-1])
P2=np.vstack([P2,Qd]);W2=np.vstack([W2,Wd]);hoof=np.r_[hoof,np.zeros(len(Qd))];A2=np.vstack([A2,np.tile([.0,0,0.,0],(len(Qd),1))]);F2=np.vstack([F2,fd])
# relax the seam
w=np.exp(-((P2[:,2]-ZC)/.035)**2)*(P2[:,1]>1.4);P2=lap(P2,F2,w,14,.6)
exec(open(os.path.join('tools','sculpt.py')).read())
