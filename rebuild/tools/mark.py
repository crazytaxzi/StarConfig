"""Where each control sits on the real photo (in cut-out pixels), and the yellow highlight made from the photo itself."""
import json,sys,math,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import cut
E=lambda x,y,rx,ry=None,r=0:('e',x,y,rx,ry or rx,r)
B=lambda x,y,w,h,r=0:('b',x,y,w,h,r)
P=lambda *p:('p',list(p))
def hat(k,x,y,rx,ry=None,press=None,r=0):
    ry=ry or rx;o={k+d:('w',x,y,rx,ry,a+r,press or 0) for d,a in zip('urdl',(-90,0,90,180))}
    if press:o[k+'c']=E(x,y,rx*press,ry*press,r)
    return o
def two(a,b,x,y,w,h,r=0):
    c,s=math.cos(math.radians(r)),math.sin(math.radians(r));d=h/4+1
    return {a:B(x+d*s,y-d*c,w,h/2-3,r),b:B(x-d*s,y+d*c,w,h/2-3,r)}
def vk(k,a4,a3,a1,a2,c1,f,sw,thr,en,b1,trig,lev,d1,rot=0,c1rot=0):
    x,y,w,h=lev;xs=[p[0] for p in trig];m=(min(xs)+max(xs))/2
    d={**hat('a4',*a4,press=.42,r=rot),**hat('a3',*a3,press=.4,r=rot),'a1':E(*a1),'a2':E(*a2),**hat('c1',*c1,press=.4,r=c1rot),
       'f2':B(*f[0]),'f1':B(*f[1]),'f3':B(*f[2]),**two('swu','swd',*sw),'thr':B(*thr),**two('enu','end',*en),'b1':E(*b1),'d1':E(*d1),'rapu':B(x,y-h/4,w,h/2-3),'rapd':B(x,y+h/4,w,h/2-3)}
    c=lambda t:[(p[0],p[1]) for p in t];n=len(trig);d['trig']=P(*c(trig));cx=sum(p[0] for p in trig)/n;cy=sum(p[1] for p in trig)/n
    d['trig2']=P(*[((p[0]+cx)/2,(p[1]+cy)/2) for p in trig])
    return {k+c:v for c,v in d.items()}
K={}
def row(keys,x,y,w=61,step=92):
    for i,k in enumerate(keys):K[k]=(x+i*step,y,w)
def one(k,a,b,y):K[k]=(a,y,b-a)
R=[116,225,317,409,501,593]
one('esc',20,81,R[0]);row(['f1','f2','f3','f4'],202,R[0]);row(['f5','f6','f7','f8'],616,R[0]);row(['f9','f10','f11','f12'],1031,R[0])
row('`1234567890-=',20,R[1]);one('back',1215,1368,R[1]);one('tab',20,128,R[2]);row('qwertyuiop[]',158,R[2]);one('\\',1260,1368,R[2])
one('caps',20,152,R[3]);row("asdfghjkl;'",181,R[3]);one('enter',1190,1368,R[3]);one('lshift',20,198,R[4]);row('zxcvbnm,./',227,R[4]);one('rshift',1145,1368,R[4])
for k,a,b in(('lctrl',20,106),('win',134,220),('lalt',249,335),('space',363,908),('ralt',938,1024),('fn',1053,1138),('menu',1168,1253),('rctrl',1283,1368)):one(k,a,b,R[5])
Q=lambda *p:P(*[((x-76)*1.0386,(y-52)*1.0386) for x,y in p]);q=lambda x,y:((x-76)*1.0386,(y-52)*1.0386)
mir=lambda sh,m:P(*[(m-x,y) for x,y in sh[1]]) if sh[0]=='p' else (sh[0],m-sh[1],*sh[2:-1],-sh[-1])
t16={'b5':B(114,825,50,34,-8),'b6':B(173,824,50,40,-4),'b7':B(242,821,64,44),'b10':B(96,884,62,58),'b9':B(155,886,50,66),'b8':P((181,856),(268,856),(265,942),(242,966),(181,944))}
top={'b3':P((370,40),(418,48),(418,110),(407,136),(381,156),(370,96))}
M={
 'vkbo':(vk('O',(733,85,40,36),(700,215,44),(832,232,44),(745,328,31),(556,452,19,42),[(308,1024,62,24),(455,1018,66,28),(601,1025,62,24)],(295,1200,42,142),(453,1200,78,108),(611,1200,42,142),(1137,348,29),[(1168,450),(1200,437),(1262,448),(1328,482),(1297,533),(1235,484),(1170,474)],(1147,512,66,84),(1577,682,18,25),rot=30),
   {'Opush':(330,430),'Osway':(215,520),'Otwist':(105,610)},{}),
 'vkbl':(vk('L',(345,98,34,38),(430,195,42),(518,108,40),(537,225,28),(536,450,30,32),[(258,1045,58,22),(400,1042,64,26),(536,1046,58,22)],(250,1214,40,136),(398,1214,72,104),(545,1214,40,136),(1163,373,30),[(1117,413),(1167,422),(1205,468),(1218,506),(1197,525),(1159,525),(1150,468)],(1075,454,66,80),(1265,727,15,24),c1rot=30),
   {'Lpush':(385,560),'Lsway':(385,650),'Ltwist':(385,740)},{}),
 'vkbr':(vk('R',(444,97,34,38),(355,192,42),(276,105,40),(253,225,28),(252,440,36,38),[(259,1047,58,22),(396,1042,64,26),(532,1047,58,22)],(248,1214,40,136),(396,1214,72,104),(541,1214,40,136),(1621,368,30),[(1676,411),(1621,435),(1585,474),(1570,503),(1596,523),(1632,521),(1643,457)],(1716,454,68,80),(1523,727,15,24),c1rot=25),
   {'Rtilt':(395,580),'Rtwist':(395,710)},{}),
 't16':({**{'T'+k:v for k,v in t16.items()},**{'T'+b:mir(t16[a],1000) for a,b in(('b5','b11'),('b6','b12'),('b7','b13'),('b10','b16'),('b9','b15'),('b8','b14'))},'Tb3':top['b3'],'Tb4':mir(top['b3'],996),
   'Tb2':P((495,166),(554,210),(564,235),(521,254),(469,254),(425,240),(440,206)),**hat('That',498,62,64,46),'Tslider':B(493,1101,108,136),'Tb1':P((1363,221),(1417,292),(1428,353),(1399,398),(1375,422),(1373,389),(1385,345),(1352,286),(1346,257))},{'Ttilt':(498,400),'Ttwist':(498,520)},{}),
 'wstick':({**{'W'+k:v for k,v in {'b2':E(413,46,23),**hat('trim',534,50,60),**hat('tms',419,139,37),**hat('dms',528,149,42),**hat('cms',382,297,34,34,press=.4,r=-35),'b5':E(592,151,9,18),'b4':B(411,545,26,165),'b3':E(1305,641,15),'b1':E(418,232,15,20,-30),'b6':E(1293,328,16)}.items()}},{'Wtilt':(505,450)},{}),
 'wthr':({'H'+k:v for k,v in {**two('b22','b23',314,604,104,74,8),'b24':B(232,832,36,100,-6),'b25':B(384,875,36,100,-10),'b26':E(538,936,30),**two('b27','b28',639,961,38,100,-6),'b21':E(770,831,32),'b20':B(870,696,36,96,-4),**two('b31','b18',866,585,36,104,0),**two('b32','b19',1022,616,36,108,0),'b17':B(1121,499,36,96,0),'slider':P((868,884),(973,678),(1022,696),(1004,788),(918,897)),
   'b13':B(240,223,36,20),'b14':B(278,225,34,20),**hat('mic',2440,440,38,40,press=.4),**two('b7','b8',2438,586,62,104),**two('b9','b10',2416,676,62,92),**two('b11','b12',2381,762,58,94)}.items()},{'Hlever':(600,290)},
   {'Hb16':(985,470),'Hb15':(470,20),'Hslew':(955,55),'Hb1':(885,48),'Hcoolieu':(1078,48),'Hcoolied':(1078,100),'Hcooliel':(1046,74),'Hcoolier':(1110,74)}),
 'x56s':({'S'+k:v for k,v in {'a':E(386,35,22),**hat('pov',335,100,50),**hat('h1',492,36,48),**hat('h2',511,132,48),'nub':E(278,387,26,24),'c':E(323,412,15),'trig':B(1461,410,28,62,-8),'lev':B(1418,638,46,122,-6)}.items()},{'Stilt':(440,420),'Stwist':(440,560)},{'Sb':(592,95),'Sd':(1500,660)}),
 'x56t':({'Y'+k:v for k,v in {'e':B(1052,477,46,76,8),'h3u':0}.items() if v},{'Ylever':(640,450)},{}),
 'pad':({'ls':E(418,327,108),'rs':E(1091,588,108),'du':B(634,539,86,64),'dd':B(634,692,86,74),'dl':B(550,612,82,82),'dr':B(718,612,80,82),'view':E(736,327,41),'menu':E(987,325,41),'x':E(1190,329,60),'y':E(1307,216,60),'b':E(1425,335,60),'a':E(1309,447,60),
   'lb':P((262,112),(330,52),(440,20),(560,8),(588,24),(582,36),(440,50),(345,88),(287,132)),'rb':P(*[(1727-x,y) for x,y in((262,112),(330,52),(440,20),(560,8),(588,24),(582,36),(440,50),(345,88),(287,132))])},{},{'lt':(330,22),'rt':(1397,22)}),
 'ps':({'ls':E(614,588,108),'rs':E(1187,588,108),'du':E(340,235,52),'dd':E(340,453,52),'dl':E(231,344,52),'dr':E(449,344,52),'view':P((548,48),(1258,48),(1212,390),(596,390)),'menu':E(1320,148,26,44),'y':E(1458,213,58),'x':E(1327,344,58),'b':E(1591,344,58),'a':E(1458,477,58),
   'lb':P((226,78),(240,46),(300,20),(400,8),(456,14),(456,36),(330,50)),'rb':P(*[(1800-x,y) for x,y in((226,78),(240,46),(300,20),(400,8),(456,14),(456,36),(330,50))])},{},{'lt':(300,8),'rt':(1500,8)}),
 'kb':({k:B((x+w/2)/.773,(y+33)/.773-118,w/.773,66/.773) for k,(x,y,w) in K.items()},{},{}),
 'mouse':({'m1':P((222,88),(391,36),(401,693),(137,792),(158,636),(207,378)),'m2':P((551,15),(706,119),(784,404),(784,572),(559,642)),'wheel':E(476,344,46,118),'m5':P((1534,1050),(1734,999),(1734,1063),(1534,1097)),'m4':P((1775,991),(1992,947),(1992,1006),(1775,1058))},{'mmove':(440,1080)},{}),
 'wheel':({'wl':P((315,416),(391,398),(358,474),(265,589),(222,582)),'wr':P(*[(1446-x,y) for x,y in((315,416),(391,398),(358,474),(265,589),(222,582))]),'w1':E(944,533,28),'w2':E(997,576,28),'w3':E(996,482,28),'w4':E(1051,527,28),'w5':B(384,776,62,34),'w6':B(1062,774,62,34),'wd1':E(916,850,82),'wd2':E(520,830,64,34)},{'wturn':(723,1180)},{}),
 'pedals':({},{'rudder':(752,900),'ltoe':(370,120),'rtoe':(1130,120)},{}),
 'tart':({'g1':Q((605,70),(725,72),(700,165),(583,165)),'g2':Q((745,70),(860,74),(843,155),(728,150)),'g3':Q((890,74),(1005,78),(992,160),(878,155)),'g4':Q((1035,80),(1150,84),(1140,165),(1025,162)),'g5':Q((1180,86),(1312,92),(1300,200),(1170,165)),
  'g6':Q((570,165),(700,170),(680,268),(543,262)),'g7':Q((725,165),(835,165),(822,250),(697,245)),'g8':Q((860,170),(985,172),(970,262),(850,255)),'g9':Q((1000,180),(1125,182),(1110,272),(980,265)),'g10':Q((1145,185),(1280,195),(1250,290),(1130,275)),
  'g11':Q((530,262),(655,266),(625,362),(505,355)),'g12':Q((680,250),(805,255),(780,345),(655,338)),'g13':Q((825,255),(945,260),(925,350),(795,342)),'g14':Q((965,268),(1090,275),(1065,365),(935,355)),'g15':Q((1110,275),(1240,290),(1205,390),(1080,375)),
  'g16':Q((485,360),(615,365),(590,455),(462,460)),'g17':Q((640,350),(765,352),(745,410),(620,430)),'g18':Q((780,355),(905,362),(885,405),(755,400)),'g19':Q((920,365),(1045,375),(1020,430),(895,410)),'g20':Q((1070,895),(1290,840),(1370,935),(1380,970),(1120,1030)),
  'tb':E(*q(1273,470),54),**{('t'+k[1:]):v for k,v in hat('x',*q(1322,690),125,125).items()},'whu':E(*q(1112,412),46,16,-15),'whc':E(*q(1100,436),46,12,-15),'whd':E(*q(1088,460),46,16,-15)},{'twasd':q(880,260)},{})}
Y={**two('t3u','t3d',1100,661,34,72),**two('t4u','t4d',1213,637,34,72),**two('t1u','t1d',1084,729,34,70),**two('t2u','t2d',1203,698,34,70),**two('s1u','s1d',505,890,44,110),**two('s2u','s2d',744,890,44,110),**two('s3u','s3d',982,890,44,110),**hat('h3',1147,483,40,36),**hat('h4',1145,587,40,38),'nub':E(1048,594,32),'rot1':P((985,95),(1000,60),(1062,6),(1190,0),(1300,8),(1386,62),(1396,100),(1300,130),(1080,130)),'rot2':P((1062,358),(1130,336),(1210,322),(1218,346),(1160,400),(1110,428),(1090,425)),'sld':B(1068,298,92,82,-10),'r3':B(1062,832,86,150),'r4':B(1197,805,96,140)}
off=lambda s:P(*[(x+100,y) for x,y in s[1]]) if s[0]=='p' else (s[0],s[1]+100,*s[2:])
M['x56t'][0].update({'Y'+k:v if k[:2] in('h3','h4','nu') else off(v) for k,v in Y.items()});M['x56t'][1]['Ylever']=(740,450)
HERO={'vkbo':lambda:cut.cut('GNE_OT_SCG_04.webp',thr=252),'vkbl':lambda:cut.cut('GNE_SCG-L_P_02.webp',thr=252),'vkbr':lambda:cut.cut('GNE_SCG-R_P_02.webp',thr=252),'t16':lambda:cut.cut('j1.jpg',erase=[(0,560,125,700)]),'wstick':lambda:cut.cut('w4.jpg'),'wthr':lambda:cut.cut('w6.jpg'),
 'x56s':lambda:cut.cut('s4.png'),'x56t':lambda:cut.cut('s1.png',box=(0,0,772,1382)),'x56':lambda:cut.cut('s3.png'),'mouse':lambda:cut.cut('lm4.png')}
def mask(size,s,ss=2):
    m=Image.new('L',(size[0]*ss,size[1]*ss),0);d=ImageDraw.Draw(m)
    if s[0]=='p':d.polygon([(x*ss,y*ss) for x,y in s[1]],fill=255);return m.resize(size,Image.LANCZOS)
    x,y,w,h=[v*ss for v in s[1:5]];r=math.radians(s[5]);f=lambda a,b:(x+a*math.cos(r)-b*math.sin(r),y+a*math.sin(r)+b*math.cos(r))
    if s[0]=='e':d.polygon([f(w*math.cos(t/36*math.pi),h*math.sin(t/36*math.pi)) for t in range(72)],fill=255)
    if s[0]=='b':
        q=min(w,h)*.18;pt=[]
        for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
            for t in range(0,91,15):a=math.radians(a0+t);pt.append(f(sx*(w/2-q)+q*math.cos(a),sy*(h/2-q)+q*math.sin(a)))
        d.polygon(pt,fill=255)
    if s[0]=='w':
        a0=s[5];pr=s[6];pt=[]
        for t in range(-41,42,4):a=math.radians(a0+t);pt.append((x+w*math.cos(a),y+h*math.sin(a)))
        if pr:
            for t in range(38,-39,-4):a=math.radians(a0+t);pt.append((x+w*(pr+.1)*math.cos(a),y+h*(pr+.1)*math.sin(a)))
        else:a=math.radians(a0);pt.append((x+w*.1*math.cos(a),y+h*.1*math.sin(a)))
        d.polygon(pt,fill=255)
    return m.resize(size,Image.LANCZOS)
def make(n):
    im=cut.D[n]();sh,vv,far=M[n];k=min(1,1900/im.width);W,H=im.size
    out=im.resize((round(W*k),round(H*k)),Image.LANCZOS) if k<1 else im;w,h=out.size
    out.save(f'../preview/img/{n}.webp',quality=88,method=5)
    he=HERO[n]() if n in HERO else im.copy();he.thumbnail((1000,1000),Image.LANCZOS);he.save(f'../preview/img/{n}_c.webp',quality=88,method=5)
    a=np.array(out).astype(float);assert a.shape[:2]==(h,w),(n,a.shape,w,h);lum=a[...,:3]@np.array([.3,.59,.11])/255;c={};spr=[]
    sc=lambda s:P(*[(x*k,y*k) for x,y in s[1]]) if s[0]=='p' else (s[0],*[v*k for v in s[1:5]],*s[5:])
    for id_,s in sh.items():
        m=mask((w,h),sc(s));bx=m.point(lambda v:255*(v>20)).getbbox();bx=(bx[0],bx[1],min(bx[2],w),min(bx[3],h));mm=np.array(m.crop(bx)).astype(float)*(np.array(out.getchannel('A').crop(bx))>60)
        if (mm>120).sum()<20: print('EMPTY',n,id_);far=dict(far);far[id_]=(s[1],s[2]) if s[0]!='p' else s[1][0];continue
        L=lum[bx[1]:bx[3],bx[0]:bx[2]];lo,hi=np.percentile(L[mm>120],(5,95)) if (mm>120).any() else (0,1);t=np.clip((L-lo)/max(hi-lo,.12),0,1)
        g=np.array([255,214,10])*(.52+.48*t)[...,None];s4=Image.fromarray(np.dstack([g,mm*.94]).astype(np.uint8),'RGBA')
        ys,xs=np.where(mm>120);cy=int(ys.mean());rx=xs[np.abs(ys-cy)<=1];rx=rx if len(rx) else xs
        c[id_]=[bx[0],bx[1],bx[2]-bx[0],bx[3]-bx[1],int(bx[0]+rx.min()),int(bx[0]+rx.max()),int(bx[1]+cy)];spr.append((id_,s4))
    AW=max(1000,max((s.width for _,s in spr),default=1));X=Yy=hh=0;put=[]
    for id_,s in sorted(spr,key=lambda t:-t[1].height):
        if X+s.width>AW:X=0;Yy+=hh+2;hh=0
        put.append((s,X,Yy));c[id_]+=[X,Yy];X+=s.width+2;hh=max(hh,s.height)
    at=Image.new('RGBA',(AW,max(Yy+hh,1)),(255,214,10,0));[at.paste(s,(x,y)) for s,x,y in put];at.save(f'../preview/img/{n}_on.webp',quality=84,method=5)
    pc=lambda d:{i:[round(x/W*100,1),round(y/H*100,1)] for i,(x,y) in d.items()}
    dbg=Image.new('RGB',(w,h),'#2743e8');dbg.paste(out,(0,0),out);[dbg.paste(s,(c[i][0],c[i][1]),s) for i,s in spr];d=ImageDraw.Draw(dbg)
    for x,y in list(vv.values())+list(far.values()):d.ellipse((x*k-12,y*k-12,x*k+12,y*k+12),outline='white',width=4)
    dbg.save(f'ann/d_{n}.png')
    return n,{'w':w,'h':h,'aw':AW,'ah':at.height,'c':c,'v':pc(vv),**({'far':pc(far)} if far else {})}
if __name__=='__main__':
    from multiprocessing import Pool
    G=json.load(open('geo2.json')) if os.path.exists('geo2.json') else {}
    with Pool(4) as p:
        for n,g in p.imap_unordered(make,sys.argv[1:] or list(M)):G[n]=g;print(n,g['w'],g['h'],len(g['c']))
    if not sys.argv[1:]:i=HERO['x56']();i.thumbnail((1000,1000));i.save('../preview/img/x56_c.webp',quality=88)
    json.dump(G,open('geo2.json','w'));open('../preview/geo.js','w').write('// Where each control sits on its photo, in pixels: x, y, w, h, line start left, right, y, then its place in the highlight sheet.\nconst GEO='+json.dumps(G)+';\n')
