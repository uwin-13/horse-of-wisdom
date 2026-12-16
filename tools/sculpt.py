# strokes: raise or carve along anatomical lines, then bake occlusion and masks
N2=normals(P2,F2);frz=A2[:,2]
def S(line,h,w,ends=(.2,.2),p=2,m=None): # several strokes share one set of normals, like one pass of the tool
    global D2
    Q=np.abs(P2[:,:1])*[1,0,0]+P2*[0,1,1];line=np.asarray(line,float)
    if snap: # body strokes are given roughly and pulled onto the skin
        if front: _,i_=cKDTree(Q*[1,1,.2]).query(line*[1,1,.2],k=4);line=np.stack([line[:,0],line[:,1],Q[i_,2].mean(1)],1)
        else: _,i_=cKDTree(Q*[.35,1,1]).query(line*[.35,1,1],k=4);line=np.stack([Q[i_,0].mean(1)*(line[:,0]>.001),line[:,1],line[:,2]],1)
    L=cr(line) if len(line)>1 else np.array([line[0],np.array(line[0])+1e-5]);dd,fr=pdist(Q,L);e=1.
    if len(line)>1: e=(ss(0,ends[0],fr) if ends[0]>0 else 1.)*(ss(1,1-ends[1],fr) if ends[1]>0 else 1.)
    D2=D2+h*np.exp(-np.abs(dd/w)**p)*e*(frz if m is None else m)
def go():
    global P2,N2,D2
    P2=P2+N2*D2[:,None];D2=np.zeros(len(P2));N2=normals(P2,F2)
D2=np.zeros(len(P2));snap=front=False
# ---- skull and cheek
S(T((2.3,7.0),(3.0,6.6),(3.8,6.6)),.0045,.040)                                  # masseter
S(T((1.30,3.6),(1.22,4.8),(1.16,6.0),(1.22,7.2),(1.5,8.3)),-.013,.019,(.3,.3))  # hollow behind the jowl, the throatlatch
S(T((1.95,4.2),(1.72,5.2),(1.70,6.3),(1.85,7.3),(2.3,8.1),(3.1,8.5),(4.2,8.5),(5.2,8.5)),.0070,.0125,(.2,.4)) # jowl edge
S(T((2.9,10),(4,10),(5.5,10),(6.6,10)),-.014,.018,(.2,.4))                              # between the jaw bars
S(T((2.75,2.55),(3.15,2.65)),-.0085,.0150,(0,0))                                # temporal hollow
S(T((3.35,3.2),(2.8,3.9),(2.25,4.0)),.0045,.0110)                               # zygomatic arch
S(T((3.35,2.35),(3.75,2.0),(4.2,2.1)),.0050,.0110,(.3,.3))                      # brow bone
go()
S(T((4.42,4.9),(4.9,4.7),(5.6,4.55),(6.6,4.45)),.0092,.0078,(.12,.5))           # facial crest
S(T((4.6,6.1),(5.3,5.75),(6.3,5.5)),-.0030,.0120)                                # shelf under it
S(T((4.9,3.3),(5.7,3.2),(6.8,3.3)),-.0062,.0115)                               # plane between nasal bone and crest
S(T((4.5,1.75),(5.5,1.95),(6.5,2.0),(7.7,2.05)),.0062,.0058,(.18,.18))           # edge of the nasal bone
S(T((4.75,5.9),(5.02,6.9),(5.05,8.0)),-.0032,.0075)                             # front border of the cheek muscle
S(T((4.62,4.1),(5.1,4.25),(5.6,4.1)),-.0020,.0070)                              # tear trough
S(T((7.0,2.75),(7.5,2.7),(7.95,2.6)),-.0040,.0100,(.4,.3))                     # false nostril
S(T((1.9,0),(2.7,0),(3.5,0)),.0034,.013);S(T((2.6,1.25),(3.3,1.15),(4.1,1.0)),-.0034,.0105);S(T((4.75,2.65),(5.5,2.75),(6.5,2.75)),-.0040,.0095);S(T((4.3,0),(5.4,0),(6.6,0),(7.6,0)),.0020,.0075)
S(T((3.2,0),(3.9,0),(4.5,0)),-.0012,.0080);S(T((3.6,1.35)),.0022,.018)
go()
P2=lap(P2,F2,.8*ss(.95,1.,frz)*(P2[:,2]>1.02)*(P2[:,1]>1.36),2,.5);N2=normals(P2,F2)
# ---- lips and chin
S(T((8.7,6.3),(9.6,6.2),(10.6,5.8),(11.5,4.8)),.0040,.0120)
S(T((8.1,9.0),(9.2,9.0),(10.4,9.0),(11.6,9.0)),.0034,.0080)
S(T((8.75,10),(9.5,10)),.0095,.0170,(0,0));S(T((7.7,10),(7.9,10)),-.0030,.0150,(0,0))
S(T((9.4,0),(10.4,0),(11.6,0)),-.0026,.0060)
go()
S(T((7.45,7.75),(8.0,8),(8.6,8),(9.4,8),(10.2,8),(11,8),(12,8),(12.9,6)),-.0085,.0030,(.25,0))
S(T((7.45,7.75),(8.0,8),(8.6,8),(9.4,8),(10.2,8),(11,8),(12,8),(12.9,6)),-.0016,.0085,(.25,0))
S(T((7.30,7.0),(7.36,7.8),(7.25,8.7)),-.0016,.0034);S(T((7.05,7.1),(7.10,7.9),(7.0,8.6)),-.0010,.0030)
go()
# ---- neck
snap=True
S([(.085,1.83,1.03),(.090,1.76,1.02)],.0060,.026,(0,0))                         # wing of the atlas
S([(.060,1.56,1.03),(.085,1.42,.93),(.105,1.27,.83)],-.0100,.020)               # jugular groove
S([(.10,1.72,.99),(.13,1.53,.87),(.155,1.32,.76)],.0060,.040)
S([(.05,1.88,.98),(.06,1.79,.80),(.07,1.64,.58)],-.0050,.028)
# ---- shoulder, chest, barrel
S([(.12,1.43,.46),(.17,1.26,.62),(.19,1.12,.75)],.0070,.026)
S([(.15,1.42,.40),(.18,1.24,.53),(.2,1.12,.66)],-.0050,.022)
S([(.2,1.16,.56),(.21,1.02,.55)],.0110,.050,(0,0))
S([(.15,1.36,.31),(.2,1.16,.37),(.19,.99,.46)],-.0100,.024)
front=True
S([(0,1.30,.88),(0,1.22,.90)],-.0080,.034,(0,0))                                # hollow where the neck enters the chest
S([(.050,1.36,.87),(.100,1.25,.85),(.150,1.16,.82)],.0070,.034,(.3,.25))         # neck muscle running to the point of the shoulder
S([(.060,1.16,.89),(.078,1.08,.875),(.105,1.00,.84),(.135,.92,.78)],.0190,.052,(.14,.12)) # the two breast muscles, full, running into the forearms
S([(.015,1.48,.94),(.018,1.36,.89),(.006,1.25,.88)],.0060,.030,(.25,.2))         # windpipe and the long muscles of the throat
S([(.095,1.48,.93),(.110,1.36,.88),(.095,1.26,.87)],-.0070,.022,(.3,.25))
go()
S([(0,1.19,.9),(0,1.09,.89),(0,.95,.82)],-.0120,.0150,(.2,.1));S([(0,1.17,.9),(0,1.09,.89),(0,.98,.84)],-.0050,.0065,(.25,.2)) # groove between them
S([(.160,1.130,.825),(.140,1.06,.825),(.116,.985,.80),(.100,.93,.76)],-.0085,.0170,(.3,.2)) # groove to the arm
S([(.030,1.28,.885),(.070,1.205,.875),(.115,1.15,.855)],-.0036,.016,(.3,.3))
front=False
S([(.188,1.125,.765)],.0090,.036)                                               # point of the shoulder
go()
ws=ss(.70,.80,P2[:,2])*ss(.92,.98,P2[:,1])*ss(1.36,1.28,P2[:,1]);P2=lap(P2,F2,ws*.9,5,.5);N2=normals(P2,F2)
S([(.192,1.03,.735),(.196,.95,.715),(.190,.87,.690)],.0120,.030,(.2,.25))        # arm and the extensor of the forearm
S([(.222,.98,.60),(.215,.88,.585),(.196,.78,.585)],.0080,.026,(.2,.3));S([(.215,.95,.665),(.208,.86,.645),(.190,.75,.630)],-.0070,.0095,(.25,.3))
S([(.17,1.30,.42),(.19,1.20,.50),(.20,1.10,.60)],.0090,.034,(.25,.25));S([(.175,1.24,.335),(.205,1.10,.40),(.205,1.00,.47)],-.0060,.013,(.3,.25)) # triceps and its edge
S([(.11,1.50,.62),(.14,1.38,.66),(.17,1.26,.74)],-.0075,.018,(.3,.3));S([(.09,1.60,.80),(.13,1.45,.80),(.155,1.32,.82)],.0060,.030,(.3,.3))   # base of the neck in front of the shoulder blade
for i,z in enumerate(np.linspace(.22,-.20,7)): S([(.2,1.30,z+.02),(.26,1.14,z),(.22,.98,z-.03)],-.0016,.012,(.35,.35))
S([(.17,1.23,-.30),(.2,1.10,-.31)],-.0100,.045,(0,0));S([(.17,1.33,-.35)],.0100,.038)
# ---- quarters
S([(.15,1.36,-.66),(.21,1.18,-.71),(.21,1.00,-.69),(.2,.86,-.62)],-.0085,.014,(.3,.25))
S([(.15,1.36,-.46),(.22,1.14,-.52),(.23,.99,-.49)],-.0050,.018);S([(.2,.98,-.43),(.2,.93,-.42)],.0070,.032,(0,0))
S([(.23,.88,-.55),(.22,.74,-.63)],.0060,.026);S([(.23,.82,-.63),(.215,.68,-.72)],-.0080,.015)
# ---- legs: tendon, bone and joint
S([(.21,.90,.665),(.185,.76,.655),(.165,.64,.64)],.0080,.028);S([(.225,.86,.61),(.19,.70,.60),(.175,.60,.60)],-.0045,.010)
S([(.15,.555,.645),(.15,.49,.635)],.0060,.020,(0,0));S([(.15,.555,.565)],.0110,.014)
S([(.178,.555,.61),(.178,.50,.605)],.0040,.012,(0,0));S([(.12,.555,.61),(.12,.50,.605)],.0040,.012,(0,0))
for x in(.172,.126): S([(x,.46,.588),(x,.36,.578),(x,.26,.560)],-.0055,.0085)
S([(.15,.215,.525)],.0070,.015);S([(.172,.222,.56)],.0035,.014);S([(.126,.222,.56)],.0035,.014)
S([(.2,.605,-.795)],.0100,.016);S([(.2,.56,-.69),(.2,.50,-.70)],.0050,.018,(0,0))
S([(.226,.53,-.73)],.0045,.016);S([(.176,.53,-.73)],.0045,.016)
for x in(.224,.178): S([(x,.46,-.765),(x,.36,-.775),(x,.24,-.778)],-.0055,.0085)
S([(.2,.165,-.80)],.0060,.015)
go()
ear=(A2[:,3]>0)&(A2[:,3]<=1);P2=lap(P2,F2,.7*(A2[:,3]>.3),3,.5);N2=normals(P2,F2)
# the croup runs into the dock: fill the notch, then melt the seam, skin and weights alike
near=np.exp(-(np.linalg.norm((P2-[0,1.385,-.665])*[1,1,.9],axis=1)/.085)**2);P2=P2+np.array([0,.016,-.004])*(near*ss(1.36,1.42,P2[:,1])*(P2[:,2]>-.70))[:,None]
wn=np.clip(near*1.5,0,1)*(P2[:,2]<-.55);P2=lap(P2,F2,wn,16,.6);W2=lap(W2,F2,wn,14,.6);W2=np.maximum(W2,0);W2/=W2.sum(1,keepdims=True);N2=normals(P2,F2)
# ---- bake
AO=ao(P2,N2,F2,256,.30)
# convexity: ridges catch light, creases hold dark
# the ground throws soft light up at the belly: keep it a shade, not a stain
ub=ss(-.15,-.75,N2[:,1])*ss(.62,.45,P2[:,2])*ss(-.62,-.40,P2[:,2])*ss(.60,.72,P2[:,1])*(P2[:,1]<1.12);ub=np.maximum(ub,.8*ss(.66,.50,P2[:,2])*ss(-.60,-.42,P2[:,2])*ss(1.08,.98,P2[:,1])*ss(.70,.78,P2[:,1]));AO=AO+(1-AO)*.60*ub
e=edges(F2)[0];dv=P2[e[:,1]]-P2[e[:,0]];l=np.linalg.norm(dv,axis=1);cv=np.zeros(len(P2));cn=np.zeros(len(P2))
for a,b,sg_ in((0,1,1),(1,0,-1)): np.add.at(cv,e[:,a],-sg_*(N2[e[:,a]]*dv).sum(1)/l);np.add.at(cn,e[:,a],1)
cv=lap(np.repeat((cv/np.maximum(cn,1))[:,None],3,1),F2,np.ones(len(P2)),2,.5)[:,0]
dn=np.exp(-(np.linalg.norm(P2-[0,1.36,-.70],axis=1)/.15)**2);dn=np.where(P2[:,2]<-.76,1,np.clip(dn*1.6,0,1))*(P2[:,2]<-.50)*(P2[:,1]>1.05);AO=AO*(1-dn)+np.maximum(AO,.97)*dn;cv=cv*(1-dn) # under the tail hair: no baked dark
# dark skin along the lips, fading into the coat
Q=np.abs(P2[:,:1])*[1,0,0]+P2*[0,1,1];dd,_=pdist(Q,cr(T((7.75,7.9),(8.6,8),(9.4,8),(10.2,8),(11,8),(12,8),(13,5))));A2[:,0]=np.maximum(A2[:,0],ss(.010,.003,dd))
# painted relief: the grey of the coat sits in the hollows, the bone stays pale
tone=np.zeros(len(P2))
def paint(line,a,w):
    global tone
    dd,fr=pdist(Q,cr(line) if len(line)>1 else np.array([line[0],np.array(line[0])+1e-5]));tone=tone+a*np.exp(-(dd/w)**2)*(ss(0,.15,fr)*ss(1,.85,fr) if len(line)>1 else 1)
paint(T((4.5,3.5),(5.6,3.3),(6.9,3.3),(7.8,2.9)),-.75,.016);paint(T((4.6,6.3),(5.6,6.0),(6.8,5.7)),-.55,.020);paint(T((2.8,2.6),(3.2,2.7)),-.8,.020);paint(T((1.2,4.2),(1.15,5.8),(1.3,7.6)),-.7,.022)
paint(T((4.3,3.0),(4.6,4.2)),-.5,.016);paint(T((3.3,4.9),(4.2,5.2)),-.35,.022);paint(T((3.0,0),(4.5,0),(6.5,0),(8.3,0)),.55,.022);paint(T((3.35,2.3),(3.8,1.95),(4.25,2.1)),.45,.011)
paint(T((4.42,4.9),(4.9,4.7),(5.6,4.55),(6.6,4.45)),.6,.008);paint(T((1.75,5.2),(1.75,6.6),(2.3,8.0),(3.6,8.4)),.35,.013);paint(T((5.0,5.9),(5.1,7.0),(5.1,8.0)),-.4,.012)
paint(T((2.6,1.3),(3.3,1.2),(4.1,1.1)),-.40,.013);paint(T((4.7,2.5),(5.6,2.65),(6.8,2.7),(7.6,2.6)),-.45,.011);paint(T((1.6,0),(2.6,0),(3.6,0)),.35,.018)
_,kt=0,cKDTree(Q*[.35,1,1])
def bp(line,a,w): # the same on the body, pulled onto the skin
    line=np.asarray(line,float);_,i_=kt.query(line*[.35,1,1],k=4);paint(np.stack([Q[i_,0].mean(1)*(line[:,0]>.001),line[:,1],line[:,2]],1),a,w)
bz=cKDTree(Q*[1,1,.2])
def bf(line,a,w): # breast, projected from the front
    line=np.asarray(line,float);_,i_=bz.query(line*[1,1,.2],k=4);paint(np.stack([line[:,0],line[:,1],Q[i_,2].mean(1)],1),a,w)

tone=np.clip(tone,-1,1)
top=np.argsort(-W2,1)[:,:4];tw=np.take_along_axis(W2,top,1);tw/=tw.sum(1,keepdims=True)
R8=np.stack([hoof,A2[:,0],AO,A2[:,3],A2[:,1],np.clip(.5+cv*2.2,0,1),.5+.5*tone],1)
o=np.argsort(-ss(0,1,np.clip(W2[:,B['head']],0,1)),kind='stable') # skull first: the eye is drawn close up
face={'c':eC.round(5).tolist(),'o':eO.round(5).tolist(),'f':eF.round(5).tolist(),'u':eU.round(5).tolist(),'r':RE,'lid':np.round(np.stack(almond(np.linspace(.04*np.pi,.96*np.pi,24)),1),5).tolist(),'la':float(A2[:,1].max()),'n':n0.round(4).tolist()}
print('verts',len(P2),'tris',len(F2),'ao',AO.min().round(2),'lid',A2[:,1].max().round(2),'cv',np.percentile(cv,[1,50,99]).round(3))
np.savez('src-assets/mesh.npz',P=P2,N=N2,F=F2,J=top,W=tw,R=R8,face=json.dumps(face))
if os.environ.get('CLAY'): # clay viewer dump, only for mesh work
    sys.path.insert(0,os.environ['CLAY'])
    from dbg import dump
    dump(P2,F2,N2,np.repeat((AO**1.3)[:,None],3,1))
