"""Cuts a sheet of animals on a white page into one transparent WebP per animal (or per swim frame).

  stills:  python3 scripts/ocean-sprites.py sheet.jpg --cols 4 --names stingray,sea-star,...
  frames:  python3 scripts/ocean-sprites.py sheet.jpg --cols 4 --names blue-whale,... --frames swim
           (one row per animal, one column per frame; frames stay lined up with each other)

Writes src/assets/ocean-explorers/animals/<id>/ and updates src/data/ocean/artSizes.json.
Needs: pip install opencv-python-headless numpy scipy
"""
import argparse, json, os, pathlib
import cv2, numpy as np
from scipy import ndimage as nd

ROOT=pathlib.Path(__file__).resolve().parent.parent
OUT=ROOT/'src/assets/ocean-explorers/animals'; SIZES=ROOT/'src/data/ocean/artSizes.json'
# Animals with see-through gaps between their arms. The number is how far down the body the gaps start,
# so the white shine on the jellyfish's bell is kept.
GAPS={'octopus':0,'jellyfish':.42}
def alpha(img):
    mn=img.min(2).astype(np.float32); sat=(img.max(2).astype(int)-img.min(2)).astype(np.float32)
    white=(mn>238)&(sat<14)
    lab,_=nd.label(white); edge=np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]])
    bg=np.isin(lab,edge[edge>0])
    # white pockets fully enclosed by outline and pure paper white
    n=lab.max(); ar=np.bincount(lab.ravel())
    enc=[i for i in range(1,n+1) if ar[i]>150 and i not in set(edge)]
    return bg,lab,enc,mn
def matte(img,bg,mn):
    near=cv2.dilate(bg.astype(np.uint8),np.ones((5,5)))>0
    a=np.where(bg,0,1.0).astype(np.float32)
    soft=np.clip((250-mn)/110,0,1); a=np.where(near&~bg,soft,a)
    c=img.astype(np.float32); am=np.maximum(a,.05)[...,None]
    un=np.clip((c-250*(1-am))/am,0,255); c=np.where((near&~bg)[...,None],un,c)
    return c,a
def keep(a):
    lab,n=nd.label(a>.2,np.ones((3,3))); s=np.bincount(lab.ravel()); s[0]=0
    return lab,s
def save(c,a,box,path,w):
    x0,y0,x1,y1=box; rgba=np.dstack([c,a*255])[y0:y1,x0:x1]
    p=rgba.copy(); p[...,:3]*=a[y0:y1,x0:x1,None]
    h=round((y1-y0)*w/(x1-x0)); p=cv2.resize(p,(w,h),interpolation=cv2.INTER_AREA)
    al=np.maximum(p[...,3:]/255,1e-3); p[...,:3]=np.where(p[...,3:]>1,p[...,:3]/al,0)
    cv2.imwrite(path,np.clip(p,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,82]); return w,h
meta=json.loads(SIZES.read_text()) if SIZES.exists() else {}
def comps(img,cols,names,frames):
    rows=len(names) if frames else -(-len(names)//cols)
    bg,lab,enc,mn=alpha(img); c,a=matte(img,bg,mn); L,s=keep(a)
    big=[i for i in np.argsort(-s)[:cols*rows]]; obj=nd.find_objects(L); H,Wd=a.shape; cw=Wd/cols
    cells={}
    for i in big:
        ys,xs=obj[i-1]; col=int(((xs.start+xs.stop)/2)//cw); cells.setdefault(col,[]).append((ys.start,i,xs,ys))
    for col in cells: cells[col].sort(key=lambda t:t[0])
    assert all(len(v)==rows for v in cells.values()),{k:len(v) for k,v in cells.items()}
    if frames:
        for r in range(rows):
            boxes=[cells[k][r] for k in range(cols)]
            x0=min(b[2].start-k*cw for k,b in enumerate(boxes))-4; x1=max(b[2].stop-k*cw for k,b in enumerate(boxes))+4
            # registered on the eye line: use the cell-relative y as drawn
            y0=min(b[3].start for b in boxes)-4; y1=max(b[3].stop for b in boxes)+4
            d=f'{OUT}/{names[r]}'; os.makedirs(d,exist_ok=True)
            for k,b in enumerate(boxes):
                ox=round(k*cw); m=np.where(L==b[1],a,0).astype(np.float32)
                X0,X1=round(x0)+ox,round(x1)+ox; px0,px1=max(0,-X0),max(0,X1-Wd); py0,py1=max(0,-y0),max(0,y1-H)
                C=np.pad(c,((py0,py1),(px0,px1),(0,0))); M=np.pad(m,((py0,py1),(px0,px1)))
                wh=save(C,M,(X0+px0,y0+py0,X1+px0,y1+py0),f'{d}/{frames}-{k+1}.webp',480)
            meta.setdefault(names[r],{})[frames]=wh
    else:
        for r in range(rows):
            for k in range(cols):
                _,i,xs,ys=cells[k][r]; n=names[r*cols+k]; d=f'{OUT}/{n}'; os.makedirs(d,exist_ok=True)
                m=np.where(L==i,a,0).astype(np.float32)
                if n in GAPS:
                    for e in enc:
                        y,x=nd.center_of_mass(lab==e)
                        if xs.start<x<xs.stop and ys.start+GAPS[n]*(ys.stop-ys.start)<y<ys.stop: m=np.where(cv2.dilate((lab==e).astype(np.uint8),np.ones((2,2)))>0,0,m)
                meta.setdefault(n,{})['still']=save(c,m,(xs.start,ys.start,xs.stop,ys.stop),f'{d}/still.webp',min(560,xs.stop-xs.start))

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('sheet'); p.add_argument('--cols',type=int,default=4); p.add_argument('--names',required=True); p.add_argument('--frames')
    o=p.parse_args(); comps(cv2.imread(o.sheet),o.cols,o.names.split(','),o.frames)
    SIZES.write_text(json.dumps({k:{s:list(v) for s,v in meta[k].items()} for k in meta},indent=2)+'\n')
