"""Processamento local da faixa composta. Não requer serviços externos."""
import sys,json
import numpy as np
from scipy import signal as sig, ndimage as ndi

RATE=48000

def weighted(x):
    # ITU-R BS.1770, 48 kHz
    y=sig.lfilter([1.53512486,-2.69169619,1.19839281],[1,-1.69065929,.73248077],x,axis=0)
    return sig.lfilter([1,-2,1],[1,-1.99004745,.99007225],y,axis=0)

def power(x):
    return np.mean(weighted(x)**2)

def sweep(rng):
    # Versão offline do passa-faixa de hidden-compose.js, Q 1.1.
    t=np.arange(round(.34*RATE))/RATE
    hz=np.exp(np.interp(t,[0,.17,.34],np.log([150,4200,7200])))
    w=2*np.pi*hz/RATE
    alpha=np.sin(w)/2.2
    noise=rng.uniform(-1,1,len(t))
    out=np.zeros_like(noise)
    cos=np.cos(w)
    for i in range(2,len(t)):
        out[i]=(alpha[i]*(noise[i]-noise[i-2])+2*cos[i]*out[i-1]-(1-alpha[i])*out[i-2])/(1+alpha[i])
    return out*np.interp(t,[0,.12,.18,.34],[0,1,.48,0])**1.65

def process(bed,marks,ratio=.95):
    assert 0<ratio<=1
    # Máscara espectral nos cortes: preservar energia transitória acima do fundo local.
    music=bed.copy()
    fx=np.zeros_like(bed)
    rng=np.random.default_rng(149)
    last=-1
    for mark in sorted(set(marks)):
        n=round(mark*RATE)
        if mark-last<.85 or n<.12*RATE or n+.22*RATE>=len(bed):continue
        last=mark
        x=slice(max(0,n-24000),min(len(bed),n+24000))
        for ch in range(2):
            f,t,z=sig.stft(bed[x,ch],RATE,nperseg=1024,noverlap=896)
            mag=np.abs(z)
            ref=ndi.median_filter(mag,size=(1,55))
            transient=np.clip(1-1.6*ref/(mag+1e-9),0,1)
            mask=np.exp(-((t+(x.start-n)/RATE)/.18)**4)
            _,s=sig.istft(z*transient*mask,RATE,nperseg=1024,noverlap=896)
            music[x,ch]-=s[:len(music[x])]
        a=n-round(.12*RATE)
        y=sweep(rng)[:,None]
        sl=slice(a,a+len(y))
        # Mesma energia ponderada na janela ativa, independente do volume da voz.
        win=slice(2400,10560)
        gain=np.sqrt(power(music[sl][win]*ratio)/max(power(y[win]),1e-12))
        fx[sl]=y*gain
    return music,bed-music,fx

if __name__=='__main__':
    bed=np.fromfile(sys.argv[1],'<f4').reshape(-1,2)
    music,residual,fx=process(bed,json.loads(sys.argv[2]))
    for name,data in [('music',music),('original_fx',residual),('whoosh',fx),('backing',music*.95+residual+fx*1.10)]:
        data.astype('<f4').tofile(sys.argv[1]+'.'+name)
