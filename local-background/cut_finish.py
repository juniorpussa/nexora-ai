"""Conservative white-matte decontamination at the PNG source.

The segmentation model supplies a soft mask, not foreground colours. On a
light neutral backdrop, estimate foreground/background mixtures from paired
local observations. Do not globally erode the mask or recolour solid product
pixels. Restore only enclosed false holes with high-confidence backdrop
evidence. Leave unsupported/ambiguous edges unchanged.
"""
from PIL import Image, ImageFilter
import numpy as np

VERSION = "7.0"



def protect_opaque_interior(rgb, alpha):
    """Restore only enclosed false holes with strong white-backdrop evidence.

    Run-length connected components avoid per-pixel flood-fill overhead. A
    genuine white opening, connected exterior, ambiguous/large hole or a
    non-white backdrop is not filled. Input alpha is checked by caller.
    """
    h, w = alpha.shape
    rim = np.concatenate((rgb[0], rgb[-1], rgb[:,0], rgb[:,-1]), axis=0)
    if np.mean((rim.min(axis=1)>=225)&(np.ptp(rim,axis=1)<=22)) < .95:
        return alpha
    target = alpha < 254
    parents, runs = [], []
    previous = []
    def root(i):
        while parents[i] != i:
            parents[i] = parents[parents[i]]
            i = parents[i]
        return i
    for y, row in enumerate(target):
        ends = np.flatnonzero(np.diff(np.r_[False,row,False]))
        current = []
        j = 0
        for lo, hi in ends.reshape(-1,2):
            lo, hi = int(lo), int(hi)
            i = len(parents)
            if i >= 120000: # complex/fragmented mask: fail conservative
                return alpha
            parents.append(i)
            runs.append((y,lo,hi))
            while j < len(previous) and previous[j][1] < lo:
                j += 1
            k = j
            # 8-connected, including diagonal escape to exterior.
            while k < len(previous) and previous[k][0] <= hi:
                parents[root(i)] = root(previous[k][2])
                k += 1
            current.append((lo,hi,i))
        previous = current
    groups = {}
    for i,(y,lo,hi) in enumerate(runs):
        groups.setdefault(root(i),[]).append((y,lo,hi))
    fixed = alpha.copy()
    for group in groups.values():
        if any(y==0 or y==h-1 or lo==0 or hi==w for y,lo,hi in group):
            continue
        area = sum(hi-lo for y,lo,hi in group)
        if not 4 <= area <= min(20000, h*w*.01):
            continue
        values = np.concatenate([rgb[y,lo:hi] for y,lo,hi in group],axis=0)
        mask = np.concatenate([alpha[y,lo:hi] for y,lo,hi in group])
        if mask.min() >= 200:
            continue
        # A real opening onto a white backdrop contains bright neutral pixels.
        # Reject entire component if there is meaningful white or uncertain
        # area, rather than patching a true hole from its dark border inward.
        if np.mean(values.max(axis=1) <= 205) < .98 or np.any(values.min(axis=1)>=225):
            continue
        for y,lo,hi in group:
            fixed[y,lo:hi] = 254
    return fixed


def finish_cut(image, mask):
    source = np.asarray(image, dtype=np.uint8)
    original_alpha = source[..., 3]
    guessed = np.asarray(mask, dtype=np.uint8)
    if guessed.shape != original_alpha.shape:
        raise ValueError("Mask dimensions")
    out = source.copy()
    alpha = (original_alpha.astype(np.uint16) * guessed.astype(np.uint16) // 255).astype(np.uint8)
    out[..., 3] = alpha
    # A transparent input has no recoverable original backdrop. Do not
    # reinterpret existing glass/alpha as contamination.
    if np.any(original_alpha != 255):
        return Image.fromarray(out)
    h, w = alpha.shape
    if min(h, w) < 12:
        return Image.fromarray(out)
    rgb = source[..., :3]
    alpha = protect_opaque_interior(rgb, alpha)
    out[...,3] = alpha
    # Near-zero mask dust on a spatially uniform white field is not product.
    # Keep any low-alpha pixel adjacent to detail, including dark/coloured
    # fine structures and all sent-in alpha. No global threshold.
    flat_white = np.asarray(Image.fromarray(rgb.min(axis=2)).filter(ImageFilter.MinFilter(5))) >= 245
    quiet_mask = np.asarray(Image.fromarray(alpha).filter(ImageFilter.MaxFilter(5))) <= 12
    dust = flat_white & quiet_mask & (alpha > 0) & (alpha <= 7)
    alpha[dust] = 0
    out[..., 3] = alpha
    # Limit the correction to positions close to a known mask transition.
    # The range grows gently with source resolution; never blanket-erode.
    radius = min(20, max(8, round(min(h, w) / 75)))
    opaque_edge = (alpha >= 250) & (np.asarray(Image.fromarray(alpha).filter(ImageFilter.MinFilter(7))) < 250)
    yn, xn = np.nonzero(((alpha > 0) & (alpha < 250)) | opaque_edge)
    if not len(yn):
        return Image.fromarray(out)
    # In the worst case (e.g. glass) the mask has no convincing interior.
    # Skip instead of allocating huge arrays or making guesses.
    if len(yn) > min(250000, h*w//3):
        return Image.fromarray(out)
    solid = np.asarray(Image.fromarray(alpha).filter(ImageFilter.MinFilter(5))) >= 250
    y, x = yn.astype(np.int32), xn.astype(np.int32)
    c = rgb[y, x].astype(np.float32)
    a = alpha[y, x].astype(np.float32) / 255
    n = len(y)
    best = np.full(n, np.inf, dtype=np.float32)
    chosen_rgb = c.copy()
    chosen_a = alpha[y, x].copy()
    ids = np.arange(n)
    # Pair a neutral bright exterior with a stable foreground sample on the
    # opposite ray. A true white edge has little separation and is rejected.
    for dy, dx in ((0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
        bdist = np.zeros(n, dtype=np.int16)
        fdist = np.zeros(n, dtype=np.int16)
        bc = np.zeros_like(c)
        fc = np.zeros_like(c)
        for d in range(1, radius+1):
            idx = ids[bdist == 0]
            if len(idx):
                yy, xx = y[idx]-dy*d, x[idx]-dx*d
                inside = (yy>=0)&(yy<h)&(xx>=0)&(xx<w)
                idx, yy, xx = idx[inside], yy[inside], xx[inside]
                vals = rgb[yy,xx]
                valid = (alpha[yy,xx]<=8)&(vals.min(axis=1)>=225)&(np.ptp(vals,axis=1)<=20)
                selected = idx[valid]
                bc[selected]=vals[valid]
                bdist[selected]=d
            idx = ids[fdist == 0]
            if len(idx):
                yy, xx = y[idx]+dy*d, x[idx]+dx*d
                inside=(yy>=1)&(yy<h-1)&(xx>=1)&(xx<w-1)
                idx, yy, xx=idx[inside], yy[inside], xx[inside]
                vals=rgb[yy,xx].astype(np.float32)
                # Stable local interior: don't sample a sudden label/metal
                # glint or a foreground pixel still mixed with backdrop.
                values=np.stack([rgb[yy-1,xx],rgb[yy+1,xx],rgb[yy,xx-1],rgb[yy,xx+1],vals],axis=1).astype(np.float32)
                valid=solid[yy,xx] & (np.ptp(values,axis=1).max(axis=1)<=32)
                selected=idx[valid]
                fc[selected]=np.median(values[valid],axis=1)
                fdist[selected]=d
        idx=ids[(bdist>0)&(fdist>0)]
        if not len(idx):
            continue
        b,f,obs=bc[idx],fc[idx],c[idx]
        v=f-b
        norm=(v*v).sum(axis=1)
        t=((obs-b)*v).sum(axis=1)/np.maximum(norm,1)
        expected=b+t[:,None]*v
        error=np.sqrt(((obs-expected)**2).mean(axis=1))
        contrast=np.sqrt(norm/3)
        # Restrict the fitted colour to the physical mixture segment, with
        # a little JPEG tolerance. Avoid white products and weak contrasts.
        valid=(contrast>=65)&(t>=-0.025)&(t<=1.025)&(error<=8)
        # Existing opaque pixels: only clearly mixed edge pixels may become
        # semi-transparent, bounded to a thin ramp (never remove opaque core).
        # Output RGB of retained opaque pixels must remain byte-identical.
        is_opaque=a[idx]>=250/255
        valid &= np.where(is_opaque, (t>=.65)&(t<=.94)&(bdist[idx]<=radius)&(fdist[idx]<=6), np.abs(t-a[idx])<=.48)
        # When source is darker than the local solid sample, the edge might
        # instead be a real dark marking; never lighten it.
        valid &= (obs.mean(axis=1)>=f.mean(axis=1)-4)
        score=error+0.33*(bdist[idx]+fdist[idx])+5*np.abs(t-a[idx])
        valid &= score<best[idx]
        if not np.any(valid):
            continue
        pos=idx[valid]
        bb, ff, cc, tt=b[valid],f[valid],obs[valid],np.clip(t[valid],0,1)
        # Matting inversion: remove measured backdrop contribution, not a
        # generated texture. Near-zero alpha uses the adjacent observed RGB.
        safe=np.maximum(tt,.075)
        recovered=(cc-(1-safe[:,None])*bb)/safe[:,None]
        recovered=np.clip(recovered,ff-20,ff+20)
        recovered=np.where((tt<.075)[:,None],ff,recovered)
        recovered=np.clip(recovered,0,255)
        model_a=a[pos]
        # Respect the model as a ceiling; only correct downward. Opaque rim
        # may lose at most 45 alpha values, and only under strong evidence.
        new_a=np.minimum(model_a,tt)
        new_a=np.where(model_a>=250/255,np.maximum(new_a,model_a-45/255),new_a)
        new_a=np.where(new_a<.018,0,new_a)
        aa=np.rint(new_a*255).astype(np.uint8)
        # Full correction within a validated ramp, preserve source if fully
        # opaque or if no actual colour cleanup is required.
        output=np.rint(recovered).astype(np.uint8)
        keep=(aa>=250)|(tt>=.985)
        output[keep]=cc[keep].astype(np.uint8)
        aa[keep]=alpha[y[pos[keep]],x[pos[keep]]]
        chosen_rgb[pos]=output
        chosen_a[pos]=aa
        best[pos]=score[valid]
    out[y,x,:3]=chosen_rgb.astype(np.uint8)
    # Suppress pixel-to-pixel discontinuities in the inferred correction,
    # not in the product itself. No global feather, shape expansion or blur.
    # A narrow mean of the downward correction avoids single-pixel jumps
    # while retaining most of the validated matte and the original mask.
    delta = np.zeros_like(alpha)
    delta[y,x] = alpha[y,x] - chosen_a
    averaged = np.asarray(Image.fromarray(delta).filter(ImageFilter.GaussianBlur(.75)))
    # On corrected pixels only, use a bounded continuous correction.
    # RGB remains unchanged whenever the resulting pixel is near-opaque.
    adjusted = np.rint(.65*delta[y,x]+.35*averaged[y,x]).astype(np.uint8)
    adjusted = np.where(delta[y,x]>0, adjusted, 0).astype(np.uint8)
    adjusted = np.where(alpha[y,x]>=250, np.minimum(adjusted,45), adjusted).astype(np.uint8)
    final_a = alpha[y,x] - np.minimum(adjusted, alpha[y,x])
    keep = final_a>=250
    out[y[keep],x[keep],:3] = rgb[y[keep],x[keep]]
    out[y,x,3]=final_a
    # Preserve unassociated RGB in already transparent pixels; a zero alpha
    # pixel is invisible; no extra erosion, fill, sharpening or upscaling.
    return Image.fromarray(out)
