"""V7 contract and optional regression using private, existing reference/mask pairs.

No segmentation model download or inference. Run:
  python tests/local-cut-finish.py [../audit]
"""
import sys
import time
from pathlib import Path
import numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parents[1]/"local-background"))
from cut_finish import finish_cut, protect_opaque_interior


def run(src, alpha):
    got=np.asarray(finish_cut(Image.fromarray(src),Image.fromarray(alpha)))
    assert got.shape==src.shape
    limit=(src[...,3].astype(np.uint16)*alpha.astype(np.uint16)//255).astype(np.uint8)
    if np.all(src[...,3]==255):
        limit=protect_opaque_interior(src[...,:3],limit)
    assert np.all(got[...,3]<=limit)
    solid=got[...,3]>=250
    assert np.array_equal(got[solid,:3],src[solid,:3])
    return got


def fixture(fg=(30,50,70),bg=(255,255,255)):
    h,w=80,100
    t=np.zeros((h,w),np.float32)
    t[12:68,24:76]=1
    for x in range(19,24):
        t[12:68,x]=(x-18)/6
    src=np.empty((h,w,4),np.uint8)
    src[...,:3]=np.rint(t[...,None]*np.array(fg)+(1-t[...,None])*np.array(bg)).astype(np.uint8)
    src[...,3]=255
    a=np.rint(t*255).astype(np.uint8)
    a[12:68,23]=252 # false near-opaque matte band
    a[12:68,22]=210
    a[4,4]=4 # background dust
    return src,a

src,alpha=fixture()
original=src.copy()
out=run(src,alpha)
assert np.array_equal(src,original), "source remains unchanged"
assert np.max(np.abs(out[40,21,:3].astype(int)-[30,50,70]))<=5, "unmixed partial edge"
assert out[40,23,3]<250 and out[40,23,3]>=207, "bounded near opaque correction"
assert np.array_equal(out[40,40,:3],src[40,40,:3]), "solid color"
assert out[4,4,3]==0, "uniform white near-zero alpha dust"
assert np.array_equal(out[40,78,:3],src[40,78,:3]), "invisible input RGB unchanged"
# White product has no evidence of a contrasting interior; preserve its edges.
src,alpha=fixture((248,248,248))
out=run(src,alpha)
assert np.array_equal(out[12:68,18:76,3],alpha[12:68,18:76])
assert np.array_equal(out[12:68,18:76,:3],src[12:68,18:76,:3])
# Neither a dark/colourful backdrop nor preexisting transparency is whitened.
src,alpha=fixture((30,50,70),(10,0,70))
out=run(src,alpha)
assert np.array_equal(out[...,:3],src[...,:3])
assert np.array_equal(out[...,3],alpha)
src,alpha=fixture()
src[2,2,3]=144
out=run(src,alpha)
assert np.array_equal(out[...,:3],src[...,:3])
assert np.array_equal(out[...,3],src[...,3].astype(np.uint16)*alpha.astype(np.uint16)//255)
# A dark, enclosed false hole is restored; white real holes remain open.
src,alpha=fixture()
alpha[32:40,34:42]=0
alpha[42:50,53:62]=0
src[42:50,53:62,:3]=255
out=run(src,alpha)
assert np.all(out[32:40,34:42,3]>=254), "restore original dark opaque detail"
assert np.array_equal(out[32:40,34:42,:3],src[32:40,34:42,:3])
assert np.all(out[42:50,53:62,3]==0), "white opening must remain transparent"
# Background-connected gap must stay open even if source is dark.
alpha[12:35,44:48]=0
out=run(src,alpha)
assert np.all(out[12:35,44:48,3]==0)
# A colored backdrop never activates enclosed-hole repair.
src,alpha=fixture((30,50,70),(10,0,70))
alpha[30:35,40:45]=0
out=run(src,alpha)
assert np.all(out[30:35,40:45,3]==0)
print("OK: white-matte inversion, core RGB exact, bounded alpha, white object, dark scene, preserved input transparency and dust.")
if len(sys.argv)>1:
    directory=Path(sys.argv[1])
    for n,w,h in [('Relogio-Original',1089,1920),('Referencia-Relogio-Depois',720,1279),('Fone',1280,720)]:
        src=np.fromfile(directory/f'gate-{n}-ref.rgba',np.uint8).reshape(h,w,4)
        old=np.fromfile(directory/f'gate-{n}-cut.rgba',np.uint8).reshape(h,w,4)
        alpha=old[...,3]
        start=time.perf_counter()
        new=run(src,alpha)
        ms=round((time.perf_counter()-start)*1000)
        changed=(new!=old).any(axis=2)
        near=(alpha>=250)&(new[...,3]<250)
        assert (new[...,3][near].astype(int)>=alpha[near].astype(int)-45).all()
        assert (alpha.astype(np.int64).sum()-new[...,3].astype(np.int64).sum())/alpha.astype(np.int64).sum()<.01
        partial=(alpha>0)&(alpha<250)&changed&(new[...,3]<=alpha)
        if n=='Relogio-Original':
            repaired=(alpha<128)&(new[...,3]>=250)
            assert repaired.sum()==2844, "restore both false holes seen on the watch"
            assert np.array_equal(new[repaired,:3],src[repaired,:3])
            print(f"  restored {repaired.sum()} low-alpha interior pixels, RGB exact")
            assert partial.sum()>10000 and near.sum()>0
            v0=np.mean(old[partial,:3].astype(float)*alpha[partial,None]/255)
            v1=np.mean(new[partial,:3].astype(float)*new[partial,3,None]/255)
            assert v1<v0*.75, "reduce residual brightness on black"
            print(f"  partial modified pixel brightness over black: {v0:.2f} -> {v1:.2f}")
        print(n, f"{ms} ms",f"{changed.sum()} pixels modified",f"{near.sum()} opaque rim pixels transitioned", "zero retained opaque RGB changes")
