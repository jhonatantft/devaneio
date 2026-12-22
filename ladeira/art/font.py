# Draws the clay-roller lettering of the game and writes a minimal TrueType (no dependencies), as base64 inside js/lettering.js
import struct, math, base64, os
U=1000; W=150; R=W/2
def rnd(s):
    x=math.sin(s*127.1+311.7)*43758.5453; return x-math.floor(x)
sem=[1]
def area(c): return sum(c[i][0]*c[(i+1)%len(c)][1]-c[(i+1)%len(c)][0]*c[i][1] for i in range(len(c)))/2
def filled(c): return c if area(c)<0 else c[::-1]
# roller: outline of a stroke of almost constant width, with round ends
def roller(P,w=W):
    n=len(P); e=[]; d=[]; sem[0]+=1; f=rnd(sem[0])*6
    def nor(i):
        a=P[max(0,i-1)]; b=P[min(n-1,i+1)]; x,y=b[0]-a[0],b[1]-a[1]; l=math.hypot(x,y) or 1; return -y/l,x/l
    r=[w/2*(1+.035*math.sin(f+i*1.3)) for i in range(n)]
    for i,(x,y) in enumerate(P):
        a,b=nor(i); e.append((x+a*r[i],y+b*r[i])); d.append((x-a*r[i],y-b*r[i]))
    def tip(i,s):
        a,b=nor(i); x,y=P[i]; t=math.atan2(b*s,a*s); return [(x+math.cos(t-k*math.pi/7)*r[i],y+math.sin(t-k*math.pi/7)*r[i]) for k in range(1,7)]
    return filled(e+tip(n-1,1)+d[::-1]+tip(0,-1))
def L(*p,w=W):                                   # straight segments, each one a roller (the joints end up round)
    q=[(p[i],p[i+1]) for i in range(0,len(p),2)]; o=[]
    for a,b in zip(q,q[1:]):
        m=((a[0]+b[0])/2,(a[1]+b[1])/2); o.append(roller([a,m,b],w))
    return o
def A(cx,cy,rx,ry,a0,a1,before=(),later=(),w=W):  # arc (degrees), with straight pieces attached to the ends
    k=max(4,int(abs(a1-a0)/17)); P=[(cx+rx*math.cos(math.radians(a0+(a1-a0)*i/k)),cy+ry*math.sin(math.radians(a0+(a1-a0)*i/k))) for i in range(k+1)]
    return [roller(list(before)+P+list(later),w)]
def ball(x,y,r=88): return [filled([(x+math.cos(i/12*6.2832)*r,y+math.sin(i/12*6.2832)*r) for i in range(12)])]
G={}
def g(ch,wid,*l):
    c=[]
    for x in l: c+=x
    G[ch]=(wid,c)
T,B,M=625,75,355
def O(x0,x1,y0=B,y1=T,w=W):
    cx,cy,rx,ry=(x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2; return A(cx,cy,rx,ry,-80,280+4,w=w)
g('A',620,L(95,B,310,T,525,B),L(180,250,440,250))
g('B',590,L(110,B,110,T),A(300,490,165,135,90,-90,[(110,T)],[(110,M)]),A(310,215,180,140,90,-90,[(110,M)],[(110,B)]))
g('C',590,A(345,350,245,275,48,312))
g('D',630,L(110,B,110,T),A(270,350,250,275,90,-90,[(110,T)],[(110,B)]))
g('E',540,L(110,B,110,T),L(110,T,440,T),L(110,M,390,M),L(110,B,445,B))
g('F',520,L(110,B,110,T),L(110,T,435,T),L(110,340,380,340))
g('G',640,A(345,350,245,275,48,360-28),L(560,220,560,330,390,330))
g('H',640,L(110,B,110,T),L(530,B,530,T),L(110,M,530,M))
g('I',240,L(120,B,120,T))
g('J',480,A(215,235,150,160,195,360,[],[(365,T)]))
g('K',600,L(110,B,110,T),L(480,T,130,320),L(230,390,500,B))
g('L',500,L(110,T,110,B,420,B))
g('M',760,L(110,B,130,T,380,230,630,T,650,B))
g('N',650,L(110,B,110,T,540,B,540,T))
g('O',680,O(95,585))
g('P',570,L(110,B,110,T),A(295,460,175,165,90,-90,[(110,T)],[(110,295)]))
g('Q',680,O(95,585),L(420,210,590,45))
g('R',600,L(110,B,110,T),A(300,470,170,155,90,-90,[(110,T)],[(110,315)]),L(300,310,490,B))
g('S',560,A(285,487,185,138,40,250),A(280,213,195,138,72,-140))
g('T',560,L(280,B,280,T),L(75,T,485,T))
g('U',630,A(315,275,205,200,180,360,[(110,T)],[(520,T)]))
g('V',620,L(95,T,310,B,525,T))
g('W',840,L(85,T,235,B,420,480,605,B,755,T))
g('X',600,L(100,B,500,T),L(100,T,500,B))
g('Y',590,L(295,B,295,320),L(85,T,295,320,505,T))
g('Z',570,L(95,T,470,T,95,B,480,B))
g('0',600,O(90,510)); g('1',380,L(80,500,230,T,230,B)); g('2',560,A(275,465,180,160,160,-38,[],[(95,B)]),L(95,B,480,B))
g('3',560,A(265,490,175,135,140,-90),A(270,215,195,140,90,-140)); g('4',590,L(390,T,85,235,510,235),L(390,400,390,B)); g('5',560,L(440,T,140,T,120,370),A(270,245,195,170,140,-140))
g('6',580,O(90,490,B,430),A(420,300,330,325,97,180)); g('7',530,L(85,T,450,T,200,B)); g('8',580,O(120,460,370,T),O(90,490,B,360)); g('9',580,O(90,490,270,T),A(160,400,330,325,0,-83))
g(' ',230); g('.',210,ball(105,85)); g(',',220,ball(115,90),L(130,70,75,-50,w=90)); g('-',380,L(95,310,285,310,w=130)); g('—',640,L(95,310,545,310,w=130)); g(':',220,ball(110,130),ball(110,430)); g('!',240,L(120,290,120,T),ball(120,85)); g('?',520,A(255,470,165,155,165,-60,[],[(255,265)]),ball(255,75))
g("'",180,L(90,T,90,510,w=110)); g('×',460,L(110,170,350,430,w=130),L(110,430,350,170,w=130)); g('·',230,ball(115,320,72)); g('/',420,L(80,0,340,680,w=120)); g('+',500,L(90,320,410,320,w=135),L(250,160,250,480,w=135)); g('º',360,A(180,520,95,105,-80,284,w=95),L(110,340,250,340,w=80)); g('ª',360,A(170,530,85,90,-80,284,w=90),L(262,440,262,620,w=90),L(100,340,260,340,w=80))
ac={'highTone':lambda x:L(x-20,760,x+70,840,w=105),'til':lambda x:[roller([(x-130,765),(x-70,825),(x,800),(x+70,775),(x+130,835)],92)],'circ':lambda x:L(x-105,755,x,840,x+105,755,w=98),'lowTone':lambda x:L(x+20,760,x-70,840,w=105),'ced':lambda x:A(x,-75,70,65,90,-120,[(x-5,30)],w=80)}
for ch,(b,a,x) in {'Á':('A','highTone',310),'Ã':('A','til',310),'Â':('A','circ',310),'À':('A','lowTone',310),'É':('E','highTone',270),'Ê':('E','circ',270),'Í':('I','highTone',110),'Ó':('O','highTone',330),'Õ':('O','til',340),'Ô':('O','circ',340),'Ú':('U','highTone',310),'Ç':('C','ced',350)}.items(): g(ch,G[b][0],G[b][1],ac[a](x))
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
loca=[0]
for b in gl: loca.append(loca[-1]+len(b))
n=len(gl); everyone=[p for c in order for k in G[c][1] for p in k]; xm,ym,xM,yM=[round(f(p[i] for p in everyone)) for f,i in((min,0),(min,1),(max,0),(max,1))]
cod=sorted((ord(c),i+1) for i,c in enumerate(order)); segs=[(c,c,(g_-c)&0xffff) for c,g_ in cod]+[(0xffff,0xffff,1)]; sc=len(segs); es=int(math.log2(sc)); sr=2*2**es
f4=struct.pack('>HHHHHHH',4,16+8*sc,0,sc*2,sr,es,sc*2-sr)+b''.join(struct.pack('>H',s[1]) for s in segs)+b'\0\0'+b''.join(struct.pack('>H',s[0]) for s in segs)+b''.join(struct.pack('>H',s[2]) for s in segs)+b'\0\0'*sc
nm=['','Ladeira Roller','Regular','Ladeira Roller 1','Ladeira Roller','1.0','LadeiraRoller']; st=b''; rec=b''
for i,t in enumerate(nm):
    if not t: continue
    e=t.encode('utf-16-be'); rec+=struct.pack('>HHHHHH',3,1,0x409,i,len(e),len(st)); st+=e
T={'cmap':struct.pack('>HHHHI',0,1,3,1,12)+f4,'glyf':b''.join(gl),'head':struct.pack('>IIIIHHqqhhhhHHhhh',0x10000,0x10000,0,0x5F0F3CF5,3,U,0,0,xm,ym,xM,yM,0,8,2,1,0),'hhea':struct.pack('>IhhhHhhhhhhhhhhhH',0x10000,930,-220,0,max(wid),xm,0,xM,1,0,0,0,0,0,0,0,n),'hmtx':b''.join(struct.pack('>Hh',l,0) for l in wid),'loca':b''.join(struct.pack('>I',x) for x in loca),'maxp':struct.pack('>IHHHHHHHHHHHHHH',0x10000,n,400,16,0,0,1,0,0,0,0,0,0,0,0),'name':struct.pack('>HHH',0,rec.__len__()//12,6+len(rec))+rec+st,'post':struct.pack('>IIhhIIIII',0x30000,0,-100,50,0,0,0,0,0),
 'OS/2':struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHII hhHHH'.replace(' ',''),4,500,700,5,0,650,600,0,75,650,600,0,350,50,300,0,b'\0'*10,3,0,0,0,b'LADR',64,32,255,930,-220,0,930,220,1,0,500,700,0,32,1)}
def addTo(b):
    b+=b'\0'*(-len(b)%4); return sum(struct.unpack('>%dI'%(len(b)//4),b))&0xffffffff
nt=len(T); e=int(math.log2(nt)); sr=16*2**e; cab=struct.pack('>IHHHH',0x10000,nt,sr,e,nt*16-sr); off=12+16*nt; dire=b''; body=b''
for k in sorted(T): b=T[k]; dire+=k.encode()+struct.pack('>III',addTo(b),off+len(body),len(b)); body+=b+b'\0'*(-len(b)%4)
font=bytearray(cab+dire+body); aj=(0xB1B0AFBA-addTo(bytes(font)))&0xffffffff; i=font.index(b'head')
ho=struct.unpack('>I',font[i+8:i+12])[0]; font[ho+8:ho+12]=struct.pack('>I',aj)
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); open(os.path.join(root,'js/lettering.js'),'w').write("// Ladeira: the clay-roller lettering, drawn by art/font.py\nexport const LETTERING = 'data:font/ttf;base64,"+base64.b64encode(font).decode()+"';\n"); print('font',len(font),'bytes',n,'letters')
