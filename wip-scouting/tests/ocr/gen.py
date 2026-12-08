from PIL import Image, ImageDraw, ImageFont
import random
F='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'; FB='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
teams=[('Boca de cali',[5,4,1,0,18,6,12,13]),('Os Fênix',[5,3,1,1,14,8,6,10]),('Los Titanes FC',[5,3,0,2,12,9,3,9]),('Atlético Cumbia',[5,2,2,1,9,8,1,8]),('Real Hax',[5,2,0,3,7,11,-4,6]),('Deportivo Lag',[5,1,1,3,6,12,-6,4]),('Red Bulls HX',[5,0,2,3,5,9,-4,2]),('Furia Roja',[5,0,1,4,3,15,-12,1])]
def fmt(v,i):
    return ('+%d'%v if i==6 and v>0 else str(v))
def make(name,bg,alt,fg,head,w,rh,logos,combine,light=False):
    cols=['PJ','G','E','P','GF','GC','DG','Pts']
    H=60+rh*(len(teams)+1)+30; im=Image.new('RGB',(w,H),bg); d=ImageDraw.Draw(im)
    f=ImageFont.truetype(F,int(rh*0.42)); fb=ImageFont.truetype(FB,int(rh*0.42))
    x0=int(w*0.46); step=(w-x0-20)/len(cols)
    d.text((20,18),'CLASIFICACIÓN',font=fb,fill=head)
    y=60
    d.text((20,y+rh*0.25),'#  EQUIPO',font=fb,fill=head)
    for i,c in enumerate(cols): d.text((x0+i*step+step/2,y+rh*0.25),c,font=fb,fill=head,anchor='ma')
    for r,(t,v) in enumerate(teams):
        y=60+rh*(r+1)
        if r%2==0: d.rectangle([10,y,w-10,y+rh],fill=alt)
        d.text((24,y+rh*0.28),str(r+1),font=f,fill=fg)
        tx=70
        if logos:
            d.ellipse([tx,y+rh*0.2,tx+rh*0.6,y+rh*0.8],fill=(random.randint(40,255),random.randint(40,255),random.randint(40,255))); tx+=rh*0.8
        d.text((tx,y+rh*0.28),t,font=f,fill=fg)
        for i,x in enumerate(v):
            s=fmt(x,i)
            if combine and i in(4,): s='%d:%d'%(v[4],v[5])
            if combine and i==5: continue
            d.text((x0+i*step+step/2,y+rh*0.28),s,font=(fb if i==7 else f),fill=fg,anchor='ma')
    im.save(name)
make('A_dark.png',(17,17,17),(30,30,30),(235,235,235),(200,154,61),720,64,False,False)
make('B_light.png',(255,255,255),(238,242,248),(20,20,20),(60,60,60),900,56,True,False)
make('C_phone.png',(24,24,28),(36,36,44),(240,240,240),(120,200,120),540,52,True,True)
