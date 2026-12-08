import sys, numpy as np
from PIL import Image
im=Image.open(sys.argv[1]).convert('L'); k=max(1,min(2.5,1800/im.width)); im=im.resize((round(im.width*k),round(im.height*k)),Image.BILINEAR)
a=np.asarray(im,dtype=float); inv=a.mean()<128
lo,hi=np.percentile(a,1),np.percentile(a,99); a=np.clip((a-lo)*255/max(40,hi-lo),0,255)
if inv: a=255-a
Image.fromarray(a.astype('uint8')).save(sys.argv[2])
