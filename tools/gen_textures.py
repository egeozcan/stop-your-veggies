"""Procedurally generates every texture in public/tex. All tileable. numpy + scipy + pillow."""
import numpy as np, os, sys
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
OUT=os.path.join(os.path.dirname(__file__),'..','public','tex'); os.makedirs(OUT,exist_ok=True)
N=1024
R=np.random.default_rng(1963)

def fbm(n=N,beta=2.0,lo=1,hi=None,seed=0,aniso=(1,1)):
    r=np.random.default_rng(seed); f=np.fft.fftfreq(n)*n
    fx,fy=np.meshgrid(f*aniso[0],f*aniso[1]); k=np.sqrt(fx**2+fy**2); k[0,0]=1
    a=k**(-beta/2); a[k<lo]=0
    if hi: a[k>hi]=0
    x=np.fft.ifft2(np.fft.fft2(r.standard_normal((n,n)))*a).real
    x-=x.mean(); return x/(x.std()+1e-9)
def n01(x,lo=1,hi=99):
    a,b=np.percentile(x,[lo,hi]); return np.clip((x-a)/(b-a),0,1)
def worley(cnt,n=N,seed=0,k=2,jit=None):
    r=np.random.default_rng(seed); p=r.random((cnt,2))
    P=np.concatenate([p+[i,j] for i in(-1,0,1) for j in(-1,0,1)])
    g=(np.arange(n)+.5)/n; X,Y=np.meshgrid(g,g)
    q=np.stack([X,Y],-1)
    if jit is not None: q=q+jit
    d,i=cKDTree(P).query(q.reshape(-1,2),k=k,workers=-1)
    return d.reshape(n,n,k),(i%cnt).reshape(n,n,k)
def warp(amp,seed,beta=2.5,n=N): return np.stack([fbm(n,beta,seed=seed),fbm(n,beta,seed=seed+1)],-1)*amp
def mix(a,b,t): t=t[...,None] if np.ndim(t)==2 else t; return a*(1-t)+b*t
C=lambda *c: np.array(c,float)/255
def ramp(t,cols):
    cols=np.array(cols,float)/255; x=np.clip(t,0,1)*(len(cols)-1); i=np.minimum(x.astype(int),len(cols)-2); f=(x-i)[...,None]
    return cols[i]*(1-f)+cols[i+1]*f
def gb(x,s): return nd.gaussian_filter(x,s,mode='wrap')
def stamp(H,A,sprites,count,rng,colf,base=.3,rise=.5,shade=.6):
    """z-composite sprites (h,mask) with wrap. later stamps sit higher."""
    n=H.shape[0]
    for c in range(count):
        h,m,u=sprites[rng.integers(len(sprites))]; s=h.shape[0]; x,y=rng.integers(0,n,2)
        ix=(np.arange(s)+x)%n; iy=(np.arange(s)+y)%n; ij=np.ix_(iy,ix)
        z=base+rise*(c/count)*rng.uniform(.7,1)+h*.12
        cur=H[ij]; w=(m>.5)&(z>cur)
        col=colf(rng)*(shade+(1-shade)*h)[...,None]*(1+.0*u[...,None])
        H[ij]=np.where(w,z,cur); a=A[ij]; a[w]=col[w]; A[ij]=a
def blade_sprites(cnt,s,rng,wid=(1.2,2.4),ln=(.3,.48),curve=.35):
    out=[]; g=np.arange(s)-s/2; X,Y=np.meshgrid(g,g)
    for _ in range(cnt):
        a=rng.uniform(0,2*np.pi); L=s*rng.uniform(*ln); w=rng.uniform(*wid); k=rng.uniform(-curve,curve)/s*2
        u=X*np.cos(a)+Y*np.sin(a); v=-X*np.sin(a)+Y*np.cos(a)-k*u*u
        t=np.clip((u+L)/(2*L),0,1); ww=w*(1-t)**.6*(.4+t*1.4)+.15
        m=(np.abs(v)<ww)&(np.abs(u)<L); h=np.clip(1-np.abs(v)/ww,0,1)*.7+.3
        h=h*(.55+.45*t); out.append((h,m.astype(float),t))
    return out
def leaf_sprites(cnt,s,rng,kind='oval'):
    out=[]; g=np.arange(s)-s/2; X,Y=np.meshgrid(g,g)
    for _ in range(cnt):
        a=rng.uniform(0,2*np.pi); L=s*rng.uniform(.32,.46); W=L*rng.uniform(.35,.6)
        u=(X*np.cos(a)+Y*np.sin(a))/L; v=(-X*np.sin(a)+Y*np.cos(a))/W
        if kind=='maple':
            th=np.arctan2(v*W/L,u); r=np.hypot(u,v*W/L); R_=.55+.38*np.abs(np.cos(2.5*th))**.8+.07*np.cos(15*th); m=r<R_
            h=.75-.25*r+.12*np.cos(5*th)
        else:
            e=np.sqrt(np.clip(1-u*u,0,1))*(1-.35*u); m=np.abs(v)<e
            vein=np.exp(-np.abs(v)*9)*.35+np.exp(-((np.abs((u*4+np.abs(v)*2)%1-.5)-.5)**2)*60)*.12
            h=.62+.25*np.abs(v)-vein*.6+.15*u
        out.append((np.clip(h,.2,1),m.astype(float),u))
    return out
def save(name,alb,h,strength=6.0,size=N):
    h=np.asarray(h); 
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*strength*size/256; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*strength*size/256
    l=1/np.sqrt(dx*dx+dy*dy+1); hn=n01(h,.5,99.5)
    ao=np.clip(1-(gb(h,8)-h)/(h.std()+1e-6)*.30,.45,1.1)
    if alb is not None:
        alb=np.clip(alb*ao[...,None],0,1)
        Image.fromarray((alb*255).astype('uint8')).save(f'{OUT}/{name}_c.webp',quality=80,method=6)
    nm=np.stack([-dx*l*.5+.5,dy*l*.5+.5,hn],-1)
    Image.fromarray((np.clip(nm,0,1)*255).astype('uint8')).save(f'{OUT}/{name}_n.webp',quality=82,method=6)
    print(name,flush=True)

def grass():
    H=n01(fbm(beta=2.4,seed=1))*.12; A=ramp(H*4,[(42,36,22),(66,56,30)]); r=np.random.default_rng(2)
    big=n01(fbm(beta=3,lo=2,seed=3))
    pal=[C(70,104,38),C(92,126,48),C(58,88,34),C(120,138,62),C(98,112,46),C(146,146,78)]
    p=[.26,.26,.2,.14,.1,.04]
    stamp(H,A,blade_sprites(60,44,r),15000,r,lambda q:pal[q.choice(6,p=p)]*q.uniform(.8,1.15),.05,.75,.45)
    A*= (.82+.36*big)[...,None]; save('grass',A,gb(H,.6),2.6)
def soil():
    w=warp(.012,11); d,i=worley(900,seed=5,jit=w); big=n01(fbm(beta=2.6,seed=6)); fine=n01(fbm(beta=1.4,seed=7))
    clod=np.clip(1-d[...,0]*28,0,1)**.7; H=.45*clod+.3*big+.25*fine
    A=ramp(H*.9+.1*fine,[(38,24,16),(74,49,32),(112,80,54),(142,108,78)])
    r=np.random.default_rng(8); g=np.arange(18)-9; X,Y=np.meshgrid(g,g); sp=[]
    for _ in range(30):
        a=r.uniform(0,3.14); e=r.uniform(.6,1); s=r.uniform(2,6.5); q=np.hypot((X*np.cos(a)+Y*np.sin(a)),(-X*np.sin(a)+Y*np.cos(a))/e)/s
        sp.append((np.sqrt(np.clip(1-q*q,0,1)),(q<1).astype(float),q))
    stamp(H,A,sp,900,r,lambda q:C(150,132,112)*q.uniform(.6,1.1),.5,.3,.5); save('soil',A,gb(H,.8),4)
def forest():
    H=n01(fbm(beta=2.4,seed=21))*.15; A=ramp(H*4,[(34,24,16),(58,42,26)]); r=np.random.default_rng(22)
    pal=[C(134,74,30),C(168,98,34),C(98,58,30),C(186,134,48),C(120,42,24),C(92,86,38),C(78,60,38)]
    lv=leaf_sprites(40,46,r)+leaf_sprites(40,54,r,'maple')
    stamp(H,A,lv,5200,r,lambda q:pal[q.integers(7)]*q.uniform(.55,1.1),.05,.7,.35)
    A*=(.8+.35*n01(fbm(beta=3,seed=23)))[...,None]; save('forest',A,gb(H,.7),2.6)
def rock():
    w=warp(.05,31); d,i=worley(70,seed=32,jit=w); d2,i2=worley(420,seed=33,jit=w*.6)
    e=np.clip((d[...,1]-d[...,0])*14,0,1)**.5; e2=np.clip((d2[...,1]-d2[...,0])*26,0,1)**.5
    lvl=np.random.default_rng(3).random(70)[i[...,0]]; f=n01(fbm(beta=2,seed=34))
    H=.4*e*(.6+.6*lvl)+.18*e2+.42*f; strat=.5+.5*np.sin((f*3+w[...,0]*20)*9)
    A=ramp(H*.8+.2*strat,[(52,46,42),(98,88,78),(138,126,112),(172,160,144)]); save('rock',A,gb(H,.7),7)
def sand():
    w=fbm(beta=3.2,lo=1,seed=41); g=np.arange(N)/N; X,Y=np.meshgrid(g,g)
    rip=.5+.5*np.sin(2*np.pi*(Y*26+X*4)+w*2.6); rip=rip**1.5; f=n01(fbm(beta=1.0,seed=42)); b=n01(fbm(beta=3,seed=43))
    H=.5*rip*(.35+.65*b)+.12*f+.3*b
    A=ramp(.3+.5*H+.15*(f-.5),[(150,112,72),(196,156,106),(222,186,136),(238,210,164)]); save('sand',A,gb(H,.6),4)
def cracked():
    w=warp(.012,51); d,i=worley(220,seed=52,jit=w); d2,_=worley(1500,seed=53,jit=w)
    e=np.clip((d[...,1]-d[...,0])*34,0,1); e2=np.clip((d2[...,1]-d2[...,0])*70,0,1)
    f=n01(fbm(beta=1.8,seed=54)); H=e**.6*.7+.12*e2*e+.18*f
    A=ramp(H,[(74,62,50),(138,122,102),(196,184,164),(222,214,198)]); save('cracked',A,gb(H,.7),5)
def swamp():
    H=n01(fbm(beta=2.6,seed=61))*.35; f=n01(fbm(beta=1.6,seed=62)); d,_=worley(5200,seed=63); duck=np.clip(1-d[...,0]*95,0,1)
    cov=np.clip((n01(fbm(beta=2.6,seed=64))-.32)*4,0,1)
    A=ramp(H*2*.6+.4*f,[(26,26,14),(48,46,24),(72,66,36)]); A=mix(A,ramp(f*.6+duck*.4,[(48,74,22),(88,118,34),(132,156,58)]),cov*np.clip(duck*3,0,1))
    H=H+cov*duck*.3; r=np.random.default_rng(65); stamp(H,A,blade_sprites(40,64,r,(1.,2.),(.36,.48),.8),1500,r,lambda q:C(96,92,48)*q.uniform(.6,1.2),.4,.35,.4)
    save('swamp',A,gb(H,.7),3.4)
def concrete():
    f=n01(fbm(beta=1.6,seed=71)); b=n01(fbm(beta=3,seed=72)); w=warp(.05,73,3); d,_=worley(34,seed=74,jit=w); cr=np.clip((d[...,1]-d[...,0])*90,0,1)
    g=np.arange(N); X,Y=np.meshgrid(g,g); sl=np.minimum(np.minimum(X%256,256-X%256),np.minimum(Y%256,256-Y%256)); seam=np.clip(sl/3,0,1)
    H=.5+.2*f+.12*b; H*=.35+.65*cr; H*=.5+.5*seam
    A=ramp(.25+.35*f+.4*b,[(70,70,68),(104,102,98),(136,132,126),(158,152,144)]); weeds=(1-np.minimum(cr,seam)); weeds=np.clip(gb(weeds,3)*2.6-.25+.5*(b-.5),0,1)
    A=mix(A,ramp(f,[(40,50,22),(78,94,38),(110,122,54)]),weeds*.85); H+=weeds*f*.22; save('concrete',A,gb(H,.7),4)
def mycel():
    w=warp(.03,81); d,i=worley(160,seed=82,jit=w,k=2); v=np.exp(-np.clip(d[...,1]-d[...,0],0,1)*120); d2,_=worley(900,seed=83,jit=w); v2=np.exp(-np.clip(d2[...,1]-d2[...,0],0,1)*220)
    f=n01(fbm(beta=2,seed=84)); H=.3*f+.5*gb(v,1.5)+.25*v2; d3,_=worley(420,seed=85); caps=np.sqrt(np.clip(1-(d3[...,0]*42)**2,0,1)); cm=np.clip((n01(fbm(beta=2.6,seed=86))-.55)*6,0,1); H+=caps*cm*.55
    A=ramp(f,[(40,34,44),(66,54,66),(92,76,84)]); A=mix(A,np.broadcast_to(C(206,196,180),A.shape),np.clip(v+v2*.5,0,1)*.75); A=mix(A,ramp(caps,[(110,52,60),(176,96,92),(224,168,140)]),np.clip(caps*4,0,1)*cm)
    save('mycel',A,gb(H,.7),3.6)
def gravel():
    d,i=worley(9000,seed=91); r=np.random.default_rng(92); t=r.random(9000)[i[...,0]]; h=np.sqrt(np.clip(1-(d[...,0]*76)**2,0,1)); H=h*(.5+.5*t)
    A=ramp(t,[(168,150,120),(202,186,154),(226,214,188),(188,176,160)])*(.45+.55*h)[...,None]; save('gravel',A,gb(H,.6),2)
def roots():
    H=n01(fbm(beta=2.4,seed=101))*.12; A=ramp(H*5,[(24,14,16),(44,26,26)]); g=np.arange(N)/N; X,Y=np.meshgrid(g,g); r=np.random.default_rng(102)
    w1=[fbm(beta=3.4,seed=110+k) for k in range(5)]
    for k in range(26):
        p,q=[(1,0),(0,1),(1,1),(1,-1),(2,1),(1,2)][r.integers(6)]; ph=r.random(); u=(X*p+Y*q+ph+w1[k%5]*.06+w1[(k+2)%5]*.025)%1; wd=r.uniform(.008,.034)/np.hypot(p,q)**0
        dd=np.abs(u-.5)/wd; h=np.sqrt(np.clip(1-dd*dd,0,1)); z=.12+.6*k/26+h*wd*9; m=(dd<1)&(z>H)
        bark=n01(fbm(beta=1.5,seed=130+k%4)); col=ramp(.2+.5*h+.3*bark,[(48,28,26),(96,60,46),(146,102,74)])*r.uniform(.75,1.1)
        H=np.where(m,z+bark*.02,H); A=np.where(m[...,None],col,A)
    save('roots',A,gb(H,.8),4.5)
def snow():
    b=n01(fbm(beta=3,seed=141)); f=n01(fbm(beta=1.2,seed=142)); H=.7*b+.06*f; A=ramp(.4+.4*b+.2*f,[(186,200,220),(224,232,242),(246,248,252)]); save('snow',A,gb(H,.8),3)

def details():
    n=512
    # skin: pores + faint long fibres
    d,_=worley(900,n=n,seed=201); p=np.clip(d[...,0]*34,0,1)**.7; f=n01(fbm(n,1.8,seed=202)); H=.45*p+.55*f; save('skin',None,gb(H,.8),2.2,n)
    f=n01(fbm(n,2.0,seed=211,aniso=(1,.18))); f2=n01(fbm(n,1.7,seed=212,aniso=(1,.3))); r=1-np.abs(2*f-1); H=.7*r**1.5+.3*f2; save('bark',None,gb(H,.8),5,n)
    # panelled metal
    g=np.arange(n); X,Y=np.meshgrid(g,g); rr=np.random.default_rng(5); H=np.full((n,n),.6)
    for ys in range(0,n,64):
        off=rr.integers(0,96); xs=(X+off)%n
        for xe in range(0,n,128):
            m=(Y>=ys)&(Y<ys+64)&(xs>=xe)&(xs<xe+128); H[m]+=rr.uniform(-.03,.03)
            H[m&((np.abs(xs-xe)<2)|(np.abs(Y-ys)<2))]=.35
            for bx in range(8,128,16):
                for by in (6,57): H[(np.hypot(xs-xe-bx,Y-ys-by)<2.0)]+=.12
    H+=.03*fbm(n,1.5,seed=6); save('metal',None,gb(H,.6),1.8,n)

def atlas():
    S=256; n=S; g=(np.arange(n)+.5)/n*2-1; X,Y=np.meshgrid(g,g); r=np.hypot(X,Y); th=np.arctan2(Y,X); cells=[]
    def cell(rgb,a): cells.append(np.concatenate([np.clip(rgb,0,1) if np.ndim(rgb)==3 else np.repeat(np.clip(rgb,0,1)[...,None],3,-1),np.clip(a,0,1)[...,None]],-1))
    edge=np.clip((1-r)*6,0,1)
    cell(np.ones((n,n)),np.exp(-r*r*5.5)*edge)                                  #0 soft glow
    for k in range(3):                                                          #1-3 smoke puffs
        rg=np.random.default_rng(300+k); a=np.zeros((n,n)); s=np.zeros((n,n))
        for _ in range(16):
            x,y=rg.normal(0,.3,2); q=rg.uniform(.22,.42); d=np.hypot(X-x,Y-y)/q; b=np.sqrt(np.clip(1-d*d,0,1)); s=np.maximum(s,b*(.75-.35*(Y-y))+.12*(-Y)); a=np.maximum(a,np.clip(b*1.6,0,1))
        f=n01(fbm(n,2.4,seed=310+k)); a=a*(.35+.9*f)*np.clip((1-r)*3,0,1); cell(np.clip(.45+.45*s+.25*(f-.5),0,1),a)
    a=np.clip(1-np.abs(r-.82)/.1,0,1)**1.5+.25*np.clip(r/.82,0,1)**6*(r<.82); cell(np.ones((n,n)),a*edge)   #4 shock ring
    a=np.exp(-np.abs(X)*26)*np.exp(-Y*Y*5)+np.exp(-np.abs(Y)*26)*np.exp(-X*X*5)+np.exp(-r*r*30); cell(np.ones((n,n)),a*edge) #5 star flare
    a=np.exp(-X*X*60)*np.clip(1-np.abs(Y),0,1)**.8; cell(np.ones((n,n)),a)       #6 streak
    for k in range(2):                                                          #7,8 fire puffs
        f=n01(fbm(n,2.6,seed=330+k)); q=np.clip(1.25-r*1.35-(1-f)*.75,0,1); cell(np.stack([np.clip(q*2.6,0,1),np.clip(q*2.6-.45,0,1),np.clip(q*2.4-1.25,0,1)],-1),np.clip(q*3,0,1))
    e=np.sqrt(np.clip(1-(Y/.9)**2,0,1))*.42*(1-.3*Y); m=np.clip((e-np.abs(X))*40,0,1); v=np.exp(-np.abs(X)*30)*.35+.12*np.cos((Y*3+np.abs(X)*3)*9); cell(.72+v-.25*np.abs(X)/.42,m)  #9 leaf
    f=fbm(n,2.8,seed=350); R_=.55+.1*np.sin(th*7+f)+.16*np.sin(th*11+1.3+f*.5)**3; a=np.clip((R_-r)*22,0,1); cell(np.clip(.75+.35*np.clip(1-np.hypot(X+.15,Y+.2)*3,0,1),0,1),a) #10 splat
    R_=.8*(.55+.45*(1-(Y*.5+.5)))*1; pet=np.clip((np.sqrt(np.clip(1-((Y)/.88)**2,0,1))*(.35+.3*(Y*.5+.5))-np.abs(X)-.1*np.exp(-X*X*200)*(Y>.7))*30,0,1); cell(.8+.2*Y-.15*np.cos(X*40)*.4,pet) #11 petal
    q=np.clip(1-r*1.05,0,1); cell(np.clip(.7+.5*np.clip(1-np.hypot(X+.25,Y+.3)*2,0,1),0,1),np.clip(np.sqrt(np.clip(1-(r/.55)**2,0,1))*2,0,1)*.9+.25*np.exp(-r*r*5)*edge) #12 spore/dot
    f=n01(fbm(n,2.2,seed=360)); a=np.clip((.75-r+.3*(f-.5))*3,0,1); cell(.2+.3*f,a*.9) #13 scorch
    rays=np.clip(np.abs(np.sin(th*6.5+1))**8+np.abs(np.sin(th*4+.3))**14,0,1); cell(np.ones((n,n)),(np.exp(-r*r*18)+rays*np.exp(-r*3.4)*.8)*edge) #14 muzzle/impact star
    hexr=np.maximum(np.abs(X),np.abs(X)*.5+np.abs(Y)*.866); cell(np.ones((n,n)),np.clip(1-np.abs(hexr-.72)/.06,0,1)+.18*(hexr<.72)) #15 hex
    A=np.zeros((S*4,S*4,4)); 
    for i,c in enumerate(cells): A[(i//4)*S:(i//4+1)*S,(i%4)*S:(i%4+1)*S]=c
    im=(A*255).astype('uint8'); Image.fromarray(im,'RGBA').save(f'{OUT}/atlas.png',optimize=True); print('atlas')
    n=512; g=(np.arange(n)+.5)/n*2-1; X,Y=np.meshgrid(g,g); f=n01(fbm(n,3.0,seed=400)); f2=n01(fbm(n,2.4,seed=401)); r=np.hypot(X,Y)
    a=np.clip((f*.8+f2*.3-r*.95+.05)*1.6,0,1)*np.clip((1-r)*3,0,1); L=.72+.28*n01(gb(a,6)-np.roll(gb(a,6),14,0))
    Image.fromarray((np.stack([L,L,L,a],-1)*255).astype('uint8'),'RGBA').save(f'{OUT}/cloud.webp',quality=80)
    n=512; a=n01(fbm(n,2.2,lo=3,seed=410)); b=n01(fbm(n,2.2,lo=3,seed=411)); h=a; dx=(np.roll(h,-1,1)-np.roll(h,1,1))*9; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*9
    Image.fromarray((np.clip(np.stack([dx*.5+.5,dy*.5+.5,b],-1),0,1)*255).astype('uint8')).save(f'{OUT}/water_n.webp',quality=88)
fs=dict(grass=grass,soil=soil,forest=forest,rock=rock,sand=sand,cracked=cracked,swamp=swamp,concrete=concrete,mycel=mycel,gravel=gravel,roots=roots,snow=snow,details=details,atlas=atlas)
if __name__=='__main__':
    for k in (sys.argv[1:] or fs): fs[k]()
