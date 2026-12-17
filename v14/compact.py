import sys,json,os
from PIL import ImageFont
from functools import lru_cache

@lru_cache(None)
def font(size):
    return ImageFont.truetype(os.path.join(os.path.dirname(__file__),'../fonts/Montserrat-ExtraBold.ttf'),size)

def compose(words,cta,platform,width,height,sec):
    shop=platform=='tiktok' and (width,height)==(1080,1920)
    margin={'youtube':.22,'instagram':.21}.get(platform,.2)
    x,y=(490,1200) if shop else (width//2,height*.65)
    zone=[120,240,840,1260] if shop else [round(width*margin),round(height*.60),round(width*(1-margin)),round(height*.70)]
    span=min(660,zone[2]-zone[0])
    first=len(words)-len(cta.split())
    cues=[]
    if any(set(w['word']) & set('{}\\\n\r') for w in words):
        raise ValueError('Texto inválido para ASS')
    for lo,hi in ([(0,first)] if first else [])+[(first,len(words))]:
        dp={hi:(0,[])}
        for i in range(hi-1,lo-1,-1):
            for j in range(i+1,min(i+4,hi)+1):
                if j not in dp:continue
                group=words[i:j]
                count=sum(len(w['word'].split()) for w in group)
                if not 2<=count<=4:continue
                lines=None
                for size in range(min(58,int(height*.046)) if height<1350 else 58, min(52,int(height*.04))-1,-1):
                    f=font(size)
                    def fits(g):return f.getlength(' '.join(w['word'] for w in g))*0.76<=span-52
                    if fits(group):
                        lines=[group];break
                if not lines:
                    size=min(52,int(height*.045))
                    f=font(size)
                    choices=[(group[:k],group[k:]) for k in range(1,len(group)) if fits(group[:k]) and fits(group[k:])]
                    if not choices:continue
                    lines=min(choices,key=lambda a:abs(f.getlength(' '.join(w['word'] for w in a[0]))-f.getlength(' '.join(w['word'] for w in a[1]))))
                bad=sum(10 for a,b in zip(group,group[1:]) if b['start']-a['end']>.2 or a['word'][-1] in '.,!?:')
                weak=group[-1]['word'].lower() in 'pra a o da do com na no sua seus essa por'.split()
                cost=(12 if j<hi and i<first and group[-1]['word'].istitle() and words[j]['word'].istitle() else 0)+dp[j][0]+4+bad+weak*16+abs(count-3)+(len(lines)-1)*4+(58-size)*.1
                if i not in dp or cost<dp[i][0]:
                    end=sec if j==len(words) else min(group[-1]['end']+.06,words[j]['start'])
                    dp[i]=(cost,[dict(words=group,lines=lines,start=group[0]['start'],end=end,xPx=x,yPx=y,fontPx=size,kind='cta' if lo==first else 'fala')]+dp[j][1])
        if lo not in dp: raise ValueError('Sem agrupamento seguro de 2–4 palavras')
        cues.extend(dp[lo][1])
    ass=f"""[Script Info]
ScriptType: v4.00+
PlayResX: {width}
PlayResY: {height}
ScaledBorderAndShadow: yes
WrapStyle: 2
Kerning: yes
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Cap,Montserrat ExtraBold,58,&H00FFFFFF,&H0000E6FF,&H00000000,&H40000000,0,0,0,0,100,100,0,0,1,5,0,5,0,0,0,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
    def stamp(t):return '0:00:%05.2f'%t
    events=[]
    for c in cues:
        size=c['fontPx']
        edges=[w['start'] for w in c['words']]+[c['end']]
        for k,(a,b) in enumerate(zip(edges,edges[1:])):
            events.append(dict(c,start=a,end=b,lines=[
                [dict(text=w['word'],hl=w is c['words'][k]) for w in line]
                for line in c['lines']]))
            for r,line in enumerate(c['lines']):
                yy=round(y)+round((r-(len(c['lines'])-1)/2)*(size-7))
                for layer in [0,1]:
                    style=r'\1c&H000000&\alpha&H40&\blur8' if not layer else ''
                    body=[]
                    for w in line:
                        color=(r'{\1c&H00E6FF&}' if w is c['words'][k] else r'{\1c&HFFFFFF&}') if layer else ''
                        body.append(color+w['word'])
                    ass+=f'Dialogue: {layer},{stamp(a)},{stamp(b)},Cap,,0,0,0,,{{\\pos({x},{yy+4*(1-layer)})\\fs{size}\\fscx{120 if len(c["lines"])==1 else 100}\\fscy{120 if len(c["lines"])==1 else 100}{style}}}'+ ' '.join(body)+'\n'
    return dict(ass=ass,cues=cues,width=width,height=height,zone=zone,events=events)
if __name__=='__main__':
    print(json.dumps(compose(*json.load(sys.stdin))))
