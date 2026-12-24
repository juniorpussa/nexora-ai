"""Filtro experimental local, apenas para ângulos comparáveis e máscaras de produto."""
import argparse, json, re, time
from pathlib import Path
import cv2
import numpy as np
from rapidocr import RapidOCR, EngineType, LangDet, LangRec, ModelType, OCRVersion

ROOT = Path(__file__).resolve().parent

def create_ocr():
    p = ROOT / "models"
    return RapidOCR(params={
        "Global.use_cls": False, "Global.text_score": 0.4,
        "Det.engine_type": EngineType.ONNXRUNTIME, "Det.lang_type": LangDet.CH,
        "Det.model_type": ModelType.MOBILE, "Det.ocr_version": OCRVersion.PPOCRV5,
        "Rec.engine_type": EngineType.ONNXRUNTIME, "Rec.lang_type": LangRec.LATIN,
        "Rec.model_type": ModelType.MOBILE, "Rec.ocr_version": OCRVersion.PPOCRV5,
        "Det.model_path": str(p / "ch_PP-OCRv5_det_mobile.onnx"),
        "Rec.model_path": str(p / "latin_PP-OCRv5_rec_mobile.onnx"),
        "EngineConfig.onnxruntime.intra_op_num_threads": 4,
        "EngineConfig.onnxruntime.inter_op_num_threads": 1,
    })

def read_image(path):
    im = cv2.imread(str(path), cv2.IMREAD_UNCHANGED)
    if im is None:
        raise ValueError(f"Imagem inválida: {path}")
    if im.dtype == np.uint16: im = np.rint(im.astype(np.float32)/257).astype(np.uint8)
    if im.dtype != np.uint8: raise ValueError("Profundidade de imagem não suportada")
    if im.ndim == 2:
        return cv2.cvtColor(im, cv2.COLOR_GRAY2BGR), None
    if im.shape[2] == 4:
        a = im[..., 3:4].astype(np.float32)/255.
        return (im[..., :3]*a + (1-a)*255).astype(np.uint8), im[..., 3]
    return im, None

def get_geometry(image, alpha):
    if alpha is None: return None
    m = np.uint8(alpha >= 128)
    x,y,w,h = cv2.boundingRect(m)
    if min(w, h) < 32 or m.mean() > 0.98: return None
    m = m[y:y+h,x:x+w]
    hsv = cv2.cvtColor(image[y:y+h,x:x+w], cv2.COLOR_BGR2HSV)
    sat = (m>0)&(hsv[...,1]>45)&(hsv[...,2]>35)
    hist = cv2.calcHist([hsv],[0],sat.astype("uint8"),[36],[0,180])
    return {
        "aspect": w/h, "silhouette": cv2.resize(m,(256,256),interpolation=cv2.INTER_NEAREST)>0,
        "hue": hist/hist.sum() if hist.sum()>100 else None,
        "saturation_coverage":float(sat.sum()/max(1,m.sum())),
    }

def ocr_tokens(ocr,image):
    r = ocr(image)
    if r.txts is None: return []
    return [{"text":str(t),"confidence":float(s),"box":np.asarray(b).tolist()}
            for t,s,b in zip(r.txts,r.scores,r.boxes)]

def bbox(t):
    b=np.asarray(t["box"])
    return b[:,0].min(),b[:,1].min(),b[:,0].max(),b[:,1].max()

def quantities(tokens):
    """Só quantidade em gramas; vizinhança espacial exigida se OCR separar número e unidade."""
    found=set()
    for t in tokens:
        m=re.fullmatch(r"(\d+(?:[.,]\d+)?)\s*g",t["text"].strip(),re.I)
        if m and t["confidence"]>=.90:
            found.add(float(m.group(1).replace(",",".")))
        if not re.fullmatch(r"\d+(?:[.,]\d+)?",t["text"].strip()) or t["confidence"]<.90: continue
        x1,y1,x2,y2=bbox(t); h=y2-y1
        for u in tokens:
            if u["text"].strip().lower()!="g" or u["confidence"]<.75: continue
            a,b,c,d=bbox(u)
            if -h*.2<=a-x2<=h*1.2 and min(y2,d)-max(y1,b)>=.4*min(h,d-b):
                found.add(float(t["text"].replace(",",".")))
    return sorted(found)

def analyze(ocr,path):
    start=time.perf_counter()
    image, alpha=read_image(path)
    tok=ocr_tokens(ocr,image)
    return {"geometry":get_geometry(image,alpha), "tokens":tok,"grams":quantities(tok),
            "seconds":round(time.perf_counter()-start,3)}

def compare(ref, candidate, *, comparable=False, brand=None, grams=None):
    alerts, review = [],[]
    metrics={}
    if brand:
        if not any(t["text"].strip().casefold()==brand.casefold() and t["confidence"]>=.90 for t in ref["tokens"]):
            review.append("marca de referência não confirmada pelo OCR")
        if not any(t["text"].strip().casefold()==brand.casefold() and t["confidence"]>=.90 for t in candidate["tokens"]):
            review.append("marca esperada não reconhecida; identidade precisa de revisão")
    if grams is not None:
        if ref["grams"] != [grams]:
            review.append("peso de referência não confirmado ou ambíguo")
        if len(candidate["grams"])!=1:
            review.append("peso do candidato não reconhecido ou ambíguo")
        elif candidate["grams"] != [grams]:
            alerts.append("RÓTULO")
    if comparable:
        g,h=ref["geometry"],candidate["geometry"]
        if g is None or h is None:
            review.append("máscara ou primeiro plano não disponível")
        else:
            ar=abs(h["aspect"]/g["aspect"]-1)
            iou=float(np.logical_and(g["silhouette"],h["silhouette"]).sum()/np.logical_or(g["silhouette"],h["silhouette"]).sum())
            metrics.update(aspect_delta=round(ar,4),silhouette_iou=round(iou,4))
            if ar>.08 or iou<.88:
                alerts.append("GEOMETRIA")
            if g["hue"] is not None and h["hue"] is not None and min(g["saturation_coverage"],h["saturation_coverage"])>.12:
                dist=float(cv2.compareHist(g["hue"],h["hue"],cv2.HISTCMP_BHATTACHARYYA))
                metrics["hue_distance"]=round(dist,4)
                if dist>.30:alerts.append("COR")
            else:
                review.append("matiz não conclusiva; produto pouco cromático")
    elif not (brand or grams is not None):
        review.append("ângulo/identidade não comparável")
    if review: status="REVISÃO"
    elif alerts: status="ALERTA " + " + ".join(alerts)
    else: status="SEM ALERTA"
    return {"status":status,"alerts":alerts,"review":review,"metrics":metrics}

def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--reference",type=Path); ap.add_argument("--candidate",type=Path)
    ap.add_argument("--comparable",action="store_true",help="Confirme antes: mesmo ângulo, com recorte de produto nos dois arquivos")
    ap.add_argument("--brand"); ap.add_argument("--grams",type=float); ap.add_argument("--output",type=Path)
    args=ap.parse_args()
    if args.reference and args.candidate:
        ocr=create_ocr()
        a,b=analyze(ocr,args.reference),analyze(ocr,args.candidate)
        result=compare(a,b,comparable=args.comparable,brand=args.brand,grams=args.grams)
        encoded=json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False)
        if args.output:
            with args.output.open("x",encoding="utf-8") as f: f.write(encoded)
        else: print(encoded)
        return
    ap.error("informe referência e candidato juntos")

if __name__=="__main__": main()
