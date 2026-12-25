"""Build geo.js: cartoon coastlines + sea-only ferry paths.
usage: python3 tools/build_geo.py coast.json   (coast.json = {"ph":[ring..],"nb":[ring..]}, Natural Earth 10m, public domain)"""
import json,sys,heapq,math,os
from multiprocessing import Pool
H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
t=open(H+'/data.js',encoding='utf8').read();D=json.loads(t[t.index('{'):t.rindex('}')+1])
G=json.load(open(sys.argv[1]));PH=[[p[:2] for p in r] for r in G['ph']];NB=[[p[:2] for p in r] for r in G['nb']]
# small islands missing from the coastline data: port -> (rough half width, half height in degrees); drawn as simple cartoon islets
ISLET={'malalison':(.011,.006),'malapascua':(.009,.013),'apo':(.007,.009),'pamilacan':(.010,.008),'carnaza':(.018,.010),'higatangan':(.013,.017),'kalanggaman':(.006,.004),'taganak':(.012,.009)}
for k,(a,b) in ISLET.items():
    x,y=D['ports'][k][4:6];q=[[x+a*(1+.13*math.sin(3*t+len(k)))*math.cos(t),y+b*(1+.13*math.cos(2*t+len(k)))*math.sin(t)] for t in(i*math.pi/6 for i in range(12))];PH.append(q+[q[0]])
# ports that sit right by another island: snap them only to the island of the named port
SAME={'quezonal':'alabat','mactan':'angasil','bolinao':'manila'}
X0,Y0,S=116.6,4.4,0.02;W,Hh=int((127.2-X0)/S),int((21.2-Y0)/S)
def raster():
    m=[bytearray(W) for _ in range(Hh)]
    for r in PH+NB:
        ys=[p[1] for p in r]
        for j in range(max(0,int((min(ys)-Y0)/S)-1),min(Hh,int((max(ys)-Y0)/S)+2)):
            y=Y0+(j+.5)*S;xs=[]
            for (a,b),(c,d) in zip(r,r[1:]):
                if (b>y)!=(d>y): xs.append((c-a)*(y-b)/(d-b)+a)
            xs.sort()
            for u,v in zip(xs[::2],xs[1::2]):
                for i in range(max(0,math.ceil((u-X0)/S-.5)),min(W-1,math.floor((v-X0)/S-.5))+1): m[j][i]^=1
    return m
M=raster()
C=[[1.0]*W for _ in range(Hh)]
for rad,c in((3,1.15),(2,1.5),(1,2.6)):
    for j in range(Hh):
        for i in range(W):
            if M[j][i]:
                for q in range(max(0,j-rad),min(Hh,j+rad+1)):
                    row=C[q]
                    for p in range(max(0,i-rad),min(W,i+rad+1)):
                        if row[p]<c: row[p]=c
for j in range(Hh):
    for i in range(W):
        if M[j][i]: C[j][i]=45.0
def snap(x,y,only=None):
    b=(9,x,y,None);k=math.cos(math.radians(y))
    for r in ([only] if only else PH):
        for (a,c),(e,f) in zip(r,r[1:]):
            if abs(a-x)>.4 or abs(c-y)>.4: continue
            dx,dy=(e-a)*k,f-c;L=dx*dx+dy*dy;u=0 if L==0 else max(0,min(1,(((x-a)*k)*dx+(y-c)*dy)/L))
            px,py=a+u*(e-a),c+u*(f-c);d=math.hypot((px-x)*k,py-y)
            if d<b[0]: b=(d,px,py,r)
    return b
def cell(p): return int((p[0]-X0)/S),int((p[1]-Y0)/S)
def los(a,b):
    n=int(max(abs(a[0]-b[0]),abs(a[1]-b[1]))*3)+1
    lim=max(C[a[1]][a[0]],C[b[1]][b[0]],1.2) if n<12 else 1.2
    for q in range(1,n):
        i=round(a[0]+(b[0]-a[0])*q/n);j=round(a[1]+(b[1]-a[1])*q/n)
        if C[j][i]>lim: return False
    return True
def route(a):
    p,q=a;s,g=cell(p),cell(q);k=.98
    f=[(0,0,s)];best={s:0};par={}
    while f:
        _,d,u=heapq.heappop(f)
        if u==g: break
        if d>best[u]: continue
        for di,dj,w in((1,0,k),(-1,0,k),(0,1,1),(0,-1,1),(1,1,1.4),(1,-1,1.4),(-1,1,1.4),(-1,-1,1.4)):
            i,j=u[0]+di,u[1]+dj
            if not(0<=i<W and 0<=j<Hh): continue
            n=d+w*(C[j][i]+C[u[1]][u[0]])/2
            if n<best.get((i,j),1e18):
                best[i,j]=n;par[i,j]=u;heapq.heappush(f,(n+math.hypot((i-g[0])*k,j-g[1]),n,(i,j)))
    c=[g]
    while c[-1]!=s: c.append(par[c[-1]])
    c.reverse();land=sum(M[j][i] for i,j in c[2:-2])
    o=[c[0]];i=0
    while i<len(c)-1:
        j=min(len(c)-1,i+90)
        while j>i+1 and not los(c[i],c[j]): j-=1
        o.append(c[j]);i=j
    pts=[p]+[(X0+(i+.5)*S,Y0+(j+.5)*S) for i,j in o[1:-1]]+[q]
    km=sum(math.hypot((x2-x1)*math.cos(math.radians(y1)),y2-y1)*111.2 for (x1,y1),(x2,y2) in zip(pts,pts[1:]))
    return [[round(x,3),round(y,3)] for x,y in pts],round(km),land
def dp(r,tol):
    keep={0,len(r)-1};st=[(0,len(r)-1)]
    if r[0]==r[-1]:
        m=max(range(len(r)),key=lambda i:(r[i][0]-r[0][0])**2+(r[i][1]-r[0][1])**2);keep.add(m);st=[(0,m),(m,len(r)-1)]
    while st:
        a,b=st.pop();(x1,y1),(x2,y2)=r[a],r[b];L=math.hypot(x2-x1,y2-y1) or 1e-9;bd,bi=0,0
        for i in range(a+1,b):
            d=abs((x2-x1)*(y1-r[i][1])-(x1-r[i][0])*(y2-y1))/L
            if d>bd: bd,bi=d,i
        if bd>tol: keep.add(bi);st+=[(a,bi),(bi,b)]
    return [r[i] for i in sorted(keep)]
def area(r): return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(r,r[1:])))/2
def flat(r,tol):
    q=dp(r,tol)
    if len(q)<6: q=r if len(r)<14 else dp(r,tol/4)
    return [round(v,3) for p in q[:-1] for v in p]
if __name__=='__main__':
    P={}
    for k,v in D['ports'].items():
        w=SAME.get(k);d,x,y,_=snap(v[4],v[5],PH[list(ISLET).index(k)-len(ISLET)] if k in ISLET else snap(*D['ports'][w][4:6])[3] if w else None);ok=d<.12
        if d>.03: print('snap',k,round(d*111,1),'km','' if ok else 'KEPT')
        P[k]=[round(x,4),round(y,4)] if ok else [v[4],v[5]]
    with Pool(8) as p: R=p.map(route,[(P[r['a']],P[r['b']]) for r in D['routes']],4)
    paths={}
    for r,(pts,km,land) in zip(D['routes'],R):
        if land>3: print('land cells',r['a'],r['b'],land)
        paths[r['a']+'-'+r['b']]=[km]+[v for q in pts for v in q]
    ph=sorted(PH,key=area,reverse=True)
    nb=[r for r in NB if any(115<x<128.5 and 3<y<8.5 for x,y in r)]
    out={'land':[flat(r,.006) for r in ph if area(r)>2e-5 or r in PH[-len(ISLET):]],'near':[flat(r,.02) for r in nb],'ports':P,'paths':paths}
    s='window.GEO='+json.dumps(out,separators=(',',':'))+';\n';open(H+'/geo.js','w').write(s)
    print(len(s)//1024,'KB',len(out['land']),'islands',sum(map(len,out['land']))//2,'pts');print({k:v[0] for k,v in list(paths.items())[::6]})
