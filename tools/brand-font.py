# Brand: the lettering of the catalog name. Each letter is a ribbon of constant width that bends in rounded corners.
# Writes catalog/brand.ttf with no dependencies: python3 tools/brand-font.py
import struct, math, os
U=1000; W=146; E=W/2; T=700; A,B=E,T-E            # ribbon, half ribbon, height, bottom and top center lines
X0,X1=E+42,E+42+300; R=128; WID=X1+E+42           # center columns, corner radius, default advance
def area(c): return sum(c[i][0]*c[(i+1)%len(c)][1]-c[(i+1)%len(c)][0]*c[i][1] for i in range(len(c)))/2
def filled(c): return c if area(c)<0 else c[::-1]
def empty(c): return c if area(c)>0 else c[::-1]
def center(P,closes):                               # (x,y[,radius]) -> center-line points with their normal
    P=[(p+(0,))[:3] for p in P]; n=len(P); S=[]
    for i,(x,y,r) in enumerate(P):
        if not closes and i in (0,n-1): S.append((x,y)); continue
        ax,ay,_=P[i-1]; bx,by,_=P[(i+1)%n]; la=math.hypot(ax-x,ay-y); lb=math.hypot(bx-x,by-y); u=((ax-x)/la,(ay-y)/la); v=((bx-x)/lb,(by-y)/lb)
        if not r: S.append((x,y)); continue
        c=u[0]*v[0]+u[1]*v[1]; ang=math.acos(max(-1,min(1,c))); d=r/math.tan(ang/2); m=(u[0]+v[0],u[1]+v[1]); lm=math.hypot(*m); h=r/math.sin(ang/2); cx,cy=x+m[0]/lm*h,y+m[1]/lm*h
        p,q=(x+u[0]*d,y+u[1]*d),(x+v[0]*d,y+v[1]*d); a0=math.atan2(p[1]-cy,p[0]-cx); da=(math.atan2(q[1]-cy,q[0]-cx)-a0+math.pi)%(2*math.pi)-math.pi
        for k in range(11): a=a0+da*k/10; S.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return S
def side(S,closes,w):
    n=len(S); o=[]
    for i,(x,y) in enumerate(S):
        a=S[i-1] if closes or i else None; b=S[(i+1)%n] if closes or i<n-1 else None; N=[]
        for p,q in ((a,(x,y)),((x,y),b)):
            if p and q: l=math.hypot(q[0]-p[0],q[1]-p[1]) or 1; N.append((-(q[1]-p[1])/l,(q[0]-p[0])/l))
        nx,ny=sum(v[0] for v in N),sum(v[1] for v in N); l=math.hypot(nx,ny) or 1; nx/=l; ny/=l; k=w/max(.3,nx*N[0][0]+ny*N[0][1]); o.append((x+nx*k,y+ny*k))
    return o
def ribbon(*P,closes=False,w=W):
    S=center(P,closes); a,b=side(S,closes,w/2),side(S,closes,-w/2)
    if not closes: return [filled(a+b[::-1])]
    a,b=(a,b) if abs(area(a))>abs(area(b)) else (b,a); return [filled(a),empty(b)]
def ring(*P): return ribbon(*P,closes=True)
def ret(x0,y0,x1,y1): return [filled([(x0,y0),(x1,y0),(x1,y1),(x0,y1)])]
def dg(x0,y0,x1,y1,w=W*1.12): return [filled([(x0-w/2,y0),(x0+w/2,y0),(x1+w/2,y1),(x1-w/2,y1)])]
G={}
def g(ch,l,*C): G[ch]=(round(l),sum(C,[]))
M=350; L0,L1=X0-E,X1+E                             # middle and edges
g(' ',210); g('A',WID,ribbon((X0,0),(X0,B,R),(X1,B,R),(X1,0)),ret(X0,190,X1,190+W*.86))
g('B',WID+4,ring((X0,A),(X1+4,A,R*.9),(X1+4,M+10,60),(X0,M+10)),ring((X0,M-6),(X1-14,M-6,60),(X1-14,B,R*.9),(X0,B)))
g('C',WID-6,ribbon((X1,250),(X1,A,R),(X0,A,R),(X0,B,R),(X1,B,R),(X1,450))); g('D',WID,ring((X0,A),(X1,A,R),(X1,B,R),(X0,B)))
g('E',WID-52,ret(L0,0,L0+W,T),ret(L0,0,L1-46,W*.94),ret(L0,M-W*.45,L1-84,M+W*.45),ret(L0,T-W*.94,L1-46,T)); g('F',WID-66,ret(L0,0,L0+W,T),ret(L0,M-W*.55,L1-90,M+W*.35),ret(L0,T-W*.94,L1-52,T))
g('G',WID,ribbon((X1,460),(X1,B,R),(X0,B,R),(X0,A,R),(X1,A,R),(X1,386)),ret(X0+112,M-92,L1,M+38)); g('H',WID,ret(L0,0,L0+W,T),ret(L1-W,0,L1,T),ret(L0,M-W*.46,L1,M+W*.46))
g('I',W+84,ret(42,0,42+W,T)); g('J',WID-22,ribbon((X0-10,250),(X0-10,A,R),(X1-20,A,R),(X1-20,T))); g('K',WID+6,ret(L0,0,L0+W,T),dg(L1-W*.52,0,L0+W+30,430,W*1.2),dg(L0+W-6,240,L1-W*.6,T,W*1.2))
g('L',WID-74,ret(L0,0,L0+W,T),ret(L0,0,L1-66,W*.94)); g('M',WID+150,ret(L0,0,L0+W,T),ret(L1+150-W,0,L1+150,T),dg((L0+L1+150)/2,150,L0+W*.56,T),dg((L0+L1+150)/2,150,L1+150-W*.56,T))
g('N',WID+26,ret(L0,0,L0+W,T),ret(L1+26-W,0,L1+26,T),dg(L1+26-W*.6,0,L0+W*.6,T,W*1.2)); g('O',WID,ring((X0,A,R),(X1,A,R),(X1,B,R),(X0,B,R)))
g('P',WID-14,ret(L0,0,L0+W,T),ring((X0,268),(X1-8,268,R),(X1-8,B,R),(X0,B))); g('Q',WID,ring((X0,A,R),(X1,A,R),(X1,B,R),(X0,B,R)),dg(X1+44,-50,X1-100,230,W*.98))
g('R',WID+4,ret(L0,0,L0+W,T),ring((X0,286),(X1-6,286,R),(X1-6,B,R),(X0,B)),dg(L1-W*.52,0,X0+146,300,W*1.12)); g('S',WID-8,ribbon((X1-4,488),(X1-4,B,R*.95),(X0,B,R*.95),(X0,M,R*.86),(X1-4,M,R*.86),(X1-4,A,R*.95),(X0,A,R*.95),(X0,212)))
g('T',WID-40,ret(18,T-W*.94,WID-58,T),ret((WID-40)/2-E,0,(WID-40)/2+E,T)); g('U',WID,ribbon((X0,T),(X0,A,R),(X1,A,R),(X1,T)))
c=(WID-8)/2; g('V',WID-8,dg(c,0,W*.6+4,T),dg(c,0,WID-12-W*.6,T)); g('W',WID+190,dg(170,0,W*.6+4,T,W),dg(170,0,(WID+190)/2,T*.86,W),dg(WID+20,0,(WID+190)/2,T*.86,W),dg(WID+20,0,WID+186-W*.6,T,W))
g('X',WID+4,dg(W*.62+8,0,WID-4-W*.62,T,W*1.2),dg(WID-4-W*.62,0,W*.62+8,T,W*1.2)); g('Y',WID-8,ret(c-E,0,c+E,330),dg(c,270,W*.6+4,T),dg(c,270,WID-12-W*.6,T)); g('Z',WID-36,ret(L0-10,T-W*.94,L1-26,T),ret(L0-10,0,L1-26,W*.94),dg(L0-10+W*.62,W*.5,L1-26-W*.62,T-W*.5,W*1.24))
g('0',WID,*[G['O'][1]]); g('1',WID-150,ret(150,0,150+W,T),dg(108,500,176,T,W*1.1)); g('2',WID-14,ribbon((X0,480),(X0,B,R),(X1-10,B,R),(X1-10,M+16,R*.8),(X0,M-24,R*.8),(X0,40)),ret(L0,0,L1-10,W*.94))
g('3',WID-10,ribbon((X0,490),(X0,B,R),(X1-6,B,R),(X1-6,M,70),(X0+130,M)),ribbon((X0+130,M),(X1,M,70),(X1,A,R),(X0,A,R),(X0,210))); g('4',WID+4,ret(X1-E-10,0,X1+E-10,T),ret(L0-14,150,L1+22,150+W*.9),dg(L0-14+W*.56,190,X1-E-20,T,W*1.12))
g('5',WID-10,ret(L0,T-W*.94,L1-26,T),ret(L0,330,L0+W,T),ribbon((X0,410),(X1-6,410,R),(X1-6,A,R),(X0,A,R),(X0,222))); g('6',WID,ring((X0,A,R),(X1,A,R),(X1,406,R),(X0,406,R)),ribbon((X0,300),(X0,B,R),(X1,B,R),(X1,478)))
g('7',WID-40,ret(L0-14,T-W*.94,L1-26,T),dg(X0+76,0,L1-26-W*.58,T-20,W*1.16)); g('8',WID,ring((X0,A,R*.9),(X1,A,R*.9),(X1,M+6,R*.7),(X0,M+6,R*.7)),ring((X0+6,M-2,R*.7),(X1-6,M-2,R*.7),(X1-6,B,R*.9),(X0+6,B,R*.9)))
g('9',WID,ring((X0,294,R),(X1,294,R),(X1,B,R),(X0,B,R)),ribbon((X1,400),(X1,A,R),(X0,A,R),(X0,222)))
p=W*1.02; g('.',p+70,ret(35,0,35+p,p)); g(',',p+70,ret(35,0,35+p,p),dg(35+p*.42,-110,35+p*.62,20,p*.7)); g(':',p+76,ret(38,60,38+p,60+p),ret(38,390,38+p,390+p)); g('-',320,ret(40,M-60,280,M+60)); g('·',p+90,ret(45,M-p/2,45+p,M+p/2))
g('!',W+100,ret(50,240,50+W,T),ret(50,0,50+W,p)); g('?',WID-30,ribbon((X0-8,478),(X0-8,B,R),(X1-22,B,R),(X1-22,M+20,R*.8),(X0+120,M+20,20),(X0+120,232)),ret(X0+120-E,0,X0+120+E,p)); g('/',330,dg(76,-60,254,760,W*.86)); g("'",W+70,ret(42,450,42+W*.86,T)); g('+',400,ret(40,M-58,360,M+58),ret(142,M-160,258,M+160)); g('(',300,ribbon((250,740),(110,740,R),(110,-40,R),(250,-40),w=120)); g(')',300,ribbon((50,740),(190,740,R),(190,-40,R),(50,-40),w=120))
def ac(t,x):
    y=T+44
    if t=='highTone': return dg(x-34,y,x+50,y+150,136)
    if t=='lowTone': return dg(x+34,y,x-50,y+150,136)
    if t=='circ': return [filled([(x-172,y),(x-60,y),(x,y+58),(x+60,y),(x+172,y),(x+62,y+150),(x-62,y+150)])]
    if t=='til': return ribbon((x-150,y+18),(x-150,y+104,54),(x-16,y+104,46),(x+16,y+46,46),(x+150,y+46,54),(x+150,y+132),w=80)
    return ret(x-42,-70,x+34,20)+ribbon((x-4,-58),(x+66,-58,40),(x+66,-170,40),(x-84,-170),w=66)
for ch,(b,t) in {'Á':('A','highTone'),'À':('A','lowTone'),'Â':('A','circ'),'Ã':('A','til'),'É':('E','highTone'),'Ê':('E','circ'),'Í':('I','highTone'),'Ó':('O','highTone'),'Ô':('O','circ'),'Õ':('O','til'),'Ú':('U','highTone'),'Ç':('C','ced')}.items(): g(ch,G[b][0],G[b][1],ac(t,G[b][0]/2))
for ch in list(G):
    m=ch.lower()
    if m!=ch and len(m)==1: G[m]=G[ch]
# ---------- TrueType ----------
order=sorted(G); names=[None]+order
def glyph(c):
    if not c: return b''
    pts=[(round(x),round(y)) for k in c for x,y in k]; xs=[p[0] for p in pts]; ys=[p[1] for p in pts]; o=struct.pack('>hhhhh',len(c),min(xs),min(ys),max(xs),max(ys)); n=-1
    for k in c: n+=len(k); o+=struct.pack('>H',n)
    o+=struct.pack('>H',0)+bytes([1]*len(pts)); a=0
    for x in xs: o+=struct.pack('>h',x-a); a=x
    a=0
    for y in ys: o+=struct.pack('>h',y-a); a=y
    return o+b'\0'*(-len(o)%4)
gl=[glyph(area_n) for area_n in [[ [(80,0),(80,700),(420,700),(420,0)] ]]]+[glyph(G[c][1]) for c in order]; wid=[500]+[G[c][0] for c in order]
esq=[80]+[round(min((p[0] for k in G[c][1] for p in k),default=0)) for c in order]
loca=[0]
for b in gl: loca.append(loca[-1]+len(b))
n=len(gl); everyone=[p for c in order for k in G[c][1] for p in k]; xm,ym,xM,yM=[round(f(p[i] for p in everyone)) for f,i in((min,0),(min,1),(max,0),(max,1))]
cod=sorted((ord(c),i+1) for i,c in enumerate(order)); segs=[(c,c,(g_-c)&0xffff) for c,g_ in cod]+[(0xffff,0xffff,1)]; sc=len(segs); es=int(math.log2(sc)); sr=2*2**es
f4=struct.pack('>HHHHHHH',4,16+8*sc,0,sc*2,sr,es,sc*2-sr)+b''.join(struct.pack('>H',s[1]) for s in segs)+b'\0\0'+b''.join(struct.pack('>H',s[0]) for s in segs)+b''.join(struct.pack('>H',s[2]) for s in segs)+b'\0\0'*sc
nm=['','Brand','Regular','Brand 1','Brand','1.0','Brand']; st=b''; rec=b''
for i,t in enumerate(nm):
    if not t: continue
    e=t.encode('utf-16-be'); rec+=struct.pack('>HHHHHH',3,1,0x409,i,len(e),len(st)); st+=e
T={'cmap':struct.pack('>HHHHI',0,1,3,1,12)+f4,'glyf':b''.join(gl),'head':struct.pack('>IIIIHHqqhhhhHHhhh',0x10000,0x10000,0,0x5F0F3CF5,3,U,0,0,xm,ym,xM,yM,0,8,2,1,0),'hhea':struct.pack('>IhhhHhhhhhhhhhhhH',0x10000,930,-220,0,max(wid),xm,0,xM,1,0,0,0,0,0,0,0,n),'hmtx':b''.join(struct.pack('>Hh',l,e) for l,e in zip(wid,esq)),'loca':b''.join(struct.pack('>I',x) for x in loca),'maxp':struct.pack('>IHHHHHHHHHHHHHH',0x10000,n,200,12,0,0,1,0,0,0,0,0,0,0,0),'name':struct.pack('>HHH',0,rec.__len__()//12,6+len(rec))+rec+st,'post':struct.pack('>IIhhIIIII',0x30000,0,-100,50,0,0,0,0,0),
 'OS/2':struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHII hhHHH'.replace(' ',''),4,500,700,5,0,650,600,0,75,650,600,0,350,50,300,0,b'\0'*10,3,0,0,0,b'LOCA',64,32,255,930,-220,0,930,220,1,0,500,700,0,32,1)}
def addTo(b):
    b+=b'\0'*(-len(b)%4); return sum(struct.unpack('>%dI'%(len(b)//4),b))&0xffffffff
nt=len(T); e=int(math.log2(nt)); sr=16*2**e; cab=struct.pack('>IHHHH',0x10000,nt,sr,e,nt*16-sr); off=12+16*nt; dire=b''; body=b''
for k in sorted(T): b=T[k]; dire+=k.encode()+struct.pack('>III',addTo(b),off+len(body),len(b)); body+=b+b'\0'*(-len(b)%4)
font=bytearray(cab+dire+body); aj=(0xB1B0AFBA-addTo(bytes(font)))&0xffffffff; i=font.index(b'head')
ho=struct.unpack('>I',font[i+8:i+12])[0]; font[ho+8:ho+12]=struct.pack('>I',aj)
exits=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','catalog','brand.ttf'); open(exits,'wb').write(font); print('font',len(font),'bytes',n,'letters')
