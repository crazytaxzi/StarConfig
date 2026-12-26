"""Cut makers' photos out of their white backgrounds. Nothing is redrawn: crop, cut out, enlarge."""
import numpy as np, sys
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as nd
import os
P=os.environ.get('PHOTO_DIR','photos')+'/'  # the makers' original photos, kept out of this public repository
def soft(size,p):
    m=Image.new('L',(size[0]*4,size[1]*4),0);ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in p],fill=255);return np.array(m.resize(size,Image.LANCZOS))/255
def cut(f,box=None,H=1400,thr=247,poly=None,erase=(),holes=True,lift=1.0,flip=False,clip=None,bb=None):
    im=Image.open(P+f); 
    if im.mode in('RGBA','LA','P') and np.array(im.convert('RGBA'))[...,3].min()<20:
        im=im.convert('RGBA'); im=im.crop(box) if box else im
        if clip: al=np.array(im.getchannel('A'))*soft(im.size,clip); im.putalpha(Image.fromarray(al.astype(np.uint8)))
    else:
        im=im.convert('RGB'); im=im.crop(box) if box else im
        a=np.array(im).astype(int); w=a.min(2)
        for e in erase: w[e[1]:e[3],e[0]:e[2]]=255
        if poly:
            m=Image.new('L',(im.width*4,im.height*4),0);ImageDraw.Draw(m).polygon([(x*4,y*4) for x,y in poly],fill=255)
            al=np.array(m.resize(im.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7)))
        else:
            bg=w>=thr; lab,n=nd.label(bg); edge=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))-{0}
            m=np.isin(lab,list(edge))
            if holes: # gaps you can see through
                sz=nd.sum(bg,lab,range(1,n+1)); m|=np.isin(lab,[i+1 for i,s in enumerate(sz) if s>holes*1 and w[lab==i+1].mean()>253.5]) if holes is not True else np.zeros_like(m)
            near=nd.binary_dilation(m,iterations=3)&~m
            ins=(~nd.binary_dilation(m,iterations=4)).astype(float);I=nd.gaussian_filter(np.minimum(w,250)*ins,4)/np.maximum(nd.gaussian_filter(ins,4),1e-3);I=np.where(nd.gaussian_filter(ins,4)>.01,I,60)
            al=np.where(m,0,255).astype(float); al[near]=np.clip((255-w[near])/np.maximum(255-I[near],12),0,1)*255
            fg=~m; lab,n=nd.label(al>40); s=nd.sum(np.ones_like(lab),lab,range(1,n+1)); keep=[i+1 for i,v in enumerate(s) if v>=max(s)*.05]; al[~np.isin(lab,keep)]=0
            # take the white out of the edge pixels
            k=np.clip(al/255,.05,1)[...,None]; a=np.clip((a-255*(1-k))/k,0,255)
        if clip: al=al*soft(im.size,clip)
        im=Image.fromarray(np.dstack([a,al]).astype(np.uint8),'RGBA')
    b=im.getchannel('A').point(lambda v:255*(v>30)).getbbox(); im=im.crop(bb or b)
    s=H/im.height; im=im.resize((round(im.width*s),H),Image.LANCZOS)
    if s>1.3: rgb=im.convert('RGB').filter(ImageFilter.UnsharpMask(1.8,38,2)); rgb.putalpha(im.getchannel('A')); im=rgb
    if lift!=1: a=np.array(im).astype(float); a[...,:3]=255*(a[...,:3]/255)**lift; im=Image.fromarray(a.astype(np.uint8),'RGBA')
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
def side(*ims,gap=90,align='b'):
    H=max(i.height for i in ims);W=sum(i.width for i in ims)+gap*(len(ims)-1);o=Image.new('RGBA',(W,H));x=0
    for i in ims:o.paste(i,(x,H-i.height if align=='b' else 0));x+=i.width+gap
    return o
LOGO=[]
TP=[(200+x/2,260+y/2) for x,y in[(598,52),(640,56),(1340,88),(1366,96),(1380,150),(1382,222),(1362,330),(1392,326),(1416,344),(1452,400),(1492,520),(1500,560),(1494,640),(1462,740),(1410,812),(1380,850),(1350,868),(1372,935),(1380,975),(1390,1010),(1397,1055),(1385,1078),(1150,1152),(1130,1148),(1100,1080),(1078,1020),(980,1034),(960,1080),(905,1200),(890,1330),(870,1372),(820,1398),(780,1400),(600,1400),(330,1330),(180,1260),(118,1210),(92,1130),(76,1050),(90,1000),(130,940),(200,850),(260,740),(330,640),(410,568),(396,540),(390,490),(480,280),(562,90),(575,62)]]
XC=[(0,0),(1600,0),(1600,1060),(1416,1060),(1406,1130),(1372,1190),(1332,1222),(1297,1231),(1262,1216),(1227,1182),(1130,1062),(1080,1007),(1020,987),(580,987),(520,1007),(470,1062),(373,1182),(338,1216),(303,1231),(268,1222),(228,1190),(194,1130),(184,1060),(0,1060)]
PC=[(0,0),(1600,0),(1600,640),(1283,640),(1265,715),(1235,755),(1200,767),(1155,770),(1138,757),(1100,700),(500,700),(462,757),(445,770),(400,767),(365,755),(335,715),(317,640),(0,640)]
JP=[(429,52),(588,52),(601,74),(597,120),(590,160),(593,170),(583,270),(571,376),(566,452),(600,452),(640,455),(668,470),(686,495),(688,518),(676,542),(652,558),(740,558),(770,571),(797,597),(815,640),(821,690),(817,712),(819,765),(811,795),(790,828),(747,868),(692,893),(600,912),(510,916),(420,912),(330,895),(275,868),(228,828),(206,795),(198,760),(199,712),(192,690),(197,640),(215,600),(240,568),(262,556),(396,553),(412,545),(434,548),(422,528),(421,500),(443,472),(449,464),(449,376),(432,340),(412,290),(384,240),(378,215),(388,194),(410,183),(429,180),(424,130),(417,80)]
D={
 'vkbo':lambda:side(cut('GNE_OT_SCG_04.webp',thr=252),cut('GNE_OT_SCG_06.webp',thr=252,H=1250)),
 'vkbl':lambda:side(cut('GNE_SCG-L_P_01.webp',thr=252),cut('GNE_SCG-L_P_05.webp',thr=252,H=1300)),
 'vkbr':lambda:side(cut('GNE_SCG-R_P_01.webp',thr=252),cut('GNE_SCG-R_P_04.webp',thr=252,H=1300)),
 'tart':lambda:cut('r4.jpg',poly=TP,lift=.62),
 't16':lambda:side(cut('j2.jpg',poly=JP,bb=(190,50,823,949)),cut('j1.jpg',H=1300,erase=[(0,560,125,700)])),
 'wstick':lambda:side(cut('w4.jpg'),cut('w1.jpg',box=(500,120,1000,800),H=1300,erase=[(0,420,34,680)])),
 'wthr':lambda:side(cut('w6.jpg'),cut('w5.jpg',H=1050)),
 'x56s':lambda:side(cut('s1.png',box=(805,0,1600,1382)),cut('s4.png',H=1300)),
 'x56t':lambda:cut('s1.png',box=(0,0,772,1382)),'x56f':lambda:cut('s1.png'),
 'pad':lambda:cut('x1.jpg',H=1200,thr=150,clip=XC),'ps':lambda:cut('p1.jpg',H=1200,thr=250,clip=PC),
 'kb':lambda:cut('lk4.png',H=900,box=(0,205,1600,700)).crop((0,118,2176,900)),'kb3':lambda:cut('lk3.png',H=800),'mouse':lambda:side(cut('lm4.png'),cut('lf0.png',H=620)),'mouse2':lambda:cut('lm3.png'),'mousep':lambda:cut('lf0.png',H=700),
 'wheel':lambda:cut('lw2.png'),'pedals':lambda:cut('d4.jpg',H=1200,thr=240,holes=60)}
if __name__=='__main__':
    for n in sys.argv[1:] or D:
        im=D[n]();im.save(f'pho/{n}.png');print(n,im.size)
