"""Small geometry kit for mesh.py: Loop subdivision, adaptive splits, holes, zippers, strokes, ambient occlusion."""
import numpy as np, subprocess, os
from collections import defaultdict
HERE=os.path.dirname(os.path.abspath(__file__))
def nrm(v): return v/(np.linalg.norm(v,axis=-1,keepdims=True)+1e-12)
def normals(P,F):
    n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);N=np.zeros_like(P)
    # angle weighted, so long thin triangles do not skew the result
    for k in range(3):
        a,b,c=P[F[:,k]],P[F[:,(k+1)%3]],P[F[:,(k+2)%3]];w=np.arccos(np.clip((nrm(b-a)*nrm(c-a)).sum(1),-1,1))
        np.add.at(N,F[:,k],nrm(n)*w[:,None])
    return nrm(N)
def edges(F):
    e=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);u,inv,cnt=np.unique(e,axis=0,return_inverse=True,return_counts=True);return u,inv.reshape(3,-1).T,cnt
def loop(X,F):
    """one Loop step on attribute rows X; even vertices keep their index"""
    n=len(X);u,inv,cnt=edges(F);m=len(u);op=np.zeros((m,X.shape[1]))
    for k in range(3): np.add.at(op,inv[:,k],X[F[:,(k+2)%3]])
    mid=.5*(X[u[:,0]]+X[u[:,1]]);E=np.where((cnt==2)[:,None],.75*mid+.125*op,mid)
    s=np.zeros_like(X);d=np.zeros(n);np.add.at(s,u[:,0],X[u[:,1]]);np.add.at(s,u[:,1],X[u[:,0]]);np.add.at(d,u[:,0],1);np.add.at(d,u[:,1],1)
    bd=cnt==1;sb=np.zeros_like(X);db=np.zeros(n);np.add.at(sb,u[bd,0],X[u[bd,1]]);np.add.at(sb,u[bd,1],X[u[bd,0]]);np.add.at(db,u[bd,0],1);np.add.at(db,u[bd,1],1)
    k=np.maximum(d,1);b=(5/8-(3/8+np.cos(2*np.pi/k)/4)**2)/k;V=(1-k*b)[:,None]*X+b[:,None]*s;i=db==2;V[i]=.75*X[i]+.125*sb[i];i=(db>0)&(db!=2);V[i]=X[i]
    a,bb,c=F.T;ab,bc,ca=(inv+n).T;G=np.stack([np.stack(t,1) for t in((a,ab,ca),(bb,bc,ab),(c,ca,bc),(ab,bc,ca))],1).reshape(-1,3)
    return np.vstack([V,E]),G,np.repeat(np.arange(len(F)),4)
def split(X,F,mark,smooth=True):
    """split marked faces 1 to 4 with Loop positions, close the border with 2 and 3 way splits"""
    Y,G,_=loop(X,F);n=len(X);u,inv,_=edges(F);se=np.zeros(len(u),bool);se[inv[mark].ravel()]=True
    full=se[inv].all(1);out=[G.reshape(-1,4,3)[full].reshape(-1,3)]
    for f in np.where(~full)[0]:
        t=F[f];m=inv[f]+n;q=se[inv[f]];c=q.sum()
        if c==0: out.append(t[None]);continue
        if c==1: k=int(np.argmax(q));a,b,d=t[k],t[(k+1)%3],t[(k+2)%3];out.append(np.array([[a,m[k],d],[m[k],b,d]]))
        else: k=int(np.argmin(q));a,b,d=t[k],t[(k+1)%3],t[(k+2)%3];mb,md=m[(k+1)%3],m[(k+2)%3];out.append(np.array([[a,b,mb],[a,mb,md],[md,mb,d]]))
    F2=np.vstack(out);return compact(Y,F2)
def compact(X,F):
    u=np.unique(F);m=np.full(len(X),-1);m[u]=np.arange(len(u));return X[u],m[F],u
def loops(F):
    """closed border loops, ordered along the border direction of the faces"""
    e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);s=set(map(tuple,e.tolist()));nx={a:b for a,b in s if (b,a) not in s};L=[]
    while nx:
        a=next(iter(nx));l=[a];b=nx.pop(a)
        while b!=a and b in nx: l.append(b);b=nx.pop(b)
        L.append(l)
    return L
def zipper(P,A,B):
    """triangles between two closed loops of ids running the same way round (A outside, as seen from its faces' border direction)"""
    A=list(A);B=list(B);b0=int(np.argmin(np.linalg.norm(P[B]-P[A[0]],axis=1)));B=B[b0:]+B[:b0];i=j=0;T=[];na,nb=len(A),len(B)
    la=np.r_[0,np.cumsum(np.linalg.norm(P[A]-P[np.roll(A,-1)],axis=1))];lb=np.r_[0,np.cumsum(np.linalg.norm(P[B]-P[np.roll(B,-1)],axis=1))];la/=la[-1];lb/=lb[-1]
    while i<na or j<nb:
        a,b,a1,b1=A[i%na],B[j%nb],A[(i+1)%na],B[(j+1)%nb]
        da=np.linalg.norm(P[a1]-P[b]) if i<na else 9;db=np.linalg.norm(P[b1]-P[a]) if j<nb else 9
        if i<na and (la[min(i+1,na)]-lb[min(j,nb)])>.06: da+=.5*(j<nb)
        if j<nb and (lb[min(j+1,nb)]-la[min(i,na)])>.06: db+=.5*(i<na)
        if da<=db: T.append([a1,a,b]);i+=1
        else: T.append([b,b1,a]);j+=1
    return np.array(T)
def zip_angle(P,A,B,c,n):
    """like zipper, but paired by angle about an axis: no slivers when both loops circle the same centre"""
    n=nrm(np.asarray(n,float));u=nrm(P[A[0]]-c-((P[A[0]]-c)@n)*n);v=np.cross(n,u);ang=lambda I:np.unwrap(np.arctan2((P[I]-c)@v,(P[I]-c)@u))
    A=list(A);a=ang(A)
    if a[-1]<a[0]: v=-v;a=ang(A)
    a=np.maximum.accumulate(np.r_[a,a[0]+2*np.pi]);b=np.arctan2((P[B]-c)@v,(P[B]-c)@u)%(2*np.pi);b=np.where(b>2*np.pi-1e-9,0,b);k=int(np.argmin(b));B=list(B[k:])+list(B[:k]);b=np.roll(b,-k);b=np.maximum.accumulate(np.r_[b,b[0]+2*np.pi])
    i=j=0;T=[];na,nb=len(A),len(B)
    while i<na or j<nb:
        if j>=nb or (i<na and a[i+1]<=b[j+1]): T.append([A[(i+1)%na],A[i%na],B[j%nb]]);i+=1
        else: T.append([B[j%nb],B[(j+1)%nb],A[i%na]]);j+=1
    return np.array(T)
def ray(o,d,P,F,two=True):
    """nearest hit distance of rays (o,d) on triangles, nan for none"""
    a=P[F[:,0]];e1=P[F[:,1]]-a;e2=P[F[:,2]]-a;r=np.full(len(o),np.nan)
    for i in range(len(o)):
        h=np.cross(d[i],e2);q=(e1*h).sum(1);ok=np.abs(q)>1e-12;f=1/np.where(ok,q,1);s=o[i]-a;u=f*(s*h).sum(1);k=np.cross(s,e1);v=f*(d[i]*k).sum(1);t=f*(e2*k).sum(1)
        m=ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(t>-1)
        if m.any(): r[i]=t[m].min()
    return r
def pdist(Q,L):
    """distance of points to a polyline and the fraction along it"""
    L=np.asarray(L,float);seg=np.linalg.norm(L[1:]-L[:-1],axis=1);cu=np.r_[0,np.cumsum(seg)];b=np.full(len(Q),9.);fr=np.zeros(len(Q))
    for i in range(len(L)-1):
        d=L[i+1]-L[i];t=np.clip(((Q-L[i])@d)/(d@d+1e-12),0,1);r=np.linalg.norm(Q-L[i]-t[:,None]*d,axis=1);m=r<b;b[m]=r[m];fr[m]=(cu[i]+t[m]*seg[i])/cu[-1]
    return b,fr
def cr(L,n=40):
    """Catmull-Rom through the points"""
    L=np.asarray(L,float)
    if len(L)<3: return L
    p=np.vstack([2*L[0]-L[1],L,2*L[-1]-L[-2]]);o=[]
    for i in range(1,len(p)-2):
        for t in np.linspace(0,1,max(2,n//(len(L)-1)),endpoint=False): o.append(.5*(2*p[i]+(p[i+1]-p[i-1])*t+(2*p[i-1]-5*p[i]+4*p[i+1]-p[i+2])*t*t+(3*p[i]-p[i-1]-3*p[i+1]+p[i+2])*t**3))
    return np.array(o+[L[-1]])
def lap(P,F,w,it=1,k=.5):
    """umbrella smoothing with a per vertex weight"""
    u,_,_=edges(F);d=np.zeros(len(P));np.add.at(d,u[:,0],1);np.add.at(d,u[:,1],1)
    for _ in range(it):
        s=np.zeros_like(P);np.add.at(s,u[:,0],P[u[:,1]]);np.add.at(s,u[:,1],P[u[:,0]]);P=P+(s/np.maximum(d,1)[:,None]-P)*(w*k)[:,None]
    return P
def ao(P,N,F,rays=160,far=.35,ground=None):
    """ambient occlusion per vertex, traced in C"""
    so='/tmp/ao_%d'%os.getuid()
    if not os.path.exists(so) or os.path.getmtime(so)<os.path.getmtime(HERE+'/ao.c'): subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-o',so,HERE+'/ao.c','-lm'])
    open('/tmp/ao.in','wb').write(np.int32([len(P),len(F),rays]).tobytes()+np.float32([far]).tobytes()+np.float32(P).tobytes()+np.float32(N).tobytes()+np.int32(F).tobytes());subprocess.check_call([so,'/tmp/ao.in','/tmp/ao.out']);return np.fromfile('/tmp/ao.out','<f4')
