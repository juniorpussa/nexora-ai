#!/usr/bin/env bash
# Recover and persist the approved renderer. No media generation or job execution.
# Reuse a verified immutable registry image, even after Cloud Shell resets.
(
set -Eeuo pipefail
trap 'echo "INSTALACAO INTERROMPIDA na linha $LINENO. Envie o resultado; nao repita automaticamente." >&2' ERR
P=nexora-motion
R=us-central1
REPO=nexora-native-render
JOB=nexora-native-render
SA=nexora-render-worker@$P.iam.gserviceaccount.com
IMAGE=nexora-asr-small-es-candidate:20270102
REBUILT=nexora-native-render-rebuilt:20270102
ROOT=$R-docker.pkg.dev/$P/$REPO/renderer
TAG=$ROOT:pt-en-es-20270102
SOURCE=9cbe8ac1e41a3c6066e396838c24415bcfe644f6
MANIFEST=3507585c3b1800358a7ba4ad05d2e49a470083684d46346011be138352a4f58e
D=$(mktemp -d)
trap 'rm -rf -- "$D"' EXIT
echo "1/5 - Conferindo projeto, identidade e recursos existentes."
test "$(gcloud projects describe "$P" --format='value(projectNumber)')" = 887485203077
test "$(gcloud billing projects describe "$P" --format='value(billingEnabled)' | tr A-Z a-z)" = true
gcloud iam service-accounts describe "$SA" --project="$P" --format=json > "$D/account.json"
gcloud projects get-iam-policy "$P" --format=json > "$D/project-iam.json"
gcloud run jobs list --project="$P" --region="$R" --format=json > "$D/jobs.json"
gcloud artifacts repositories list --project="$P" --location="$R" --format=json > "$D/repos.json"
python3 - "$D" "$SA" "$JOB" "$REPO" <<'PY'
import json,sys
from pathlib import Path
root,sa,job,repo=Path(sys.argv[1]),*sys.argv[2:]
load=lambda name:json.loads((root/name).read_text())
a=load("account.json")
assert str(a.get("uniqueId"))=="114494651196857050857" and a.get("email")==sa and not a.get("disabled"), "Identidade incorreta"
for b in load("project-iam.json").get("bindings",[]):
    assert not {"allUsers","allAuthenticatedUsers","serviceAccount:"+sa}.intersection(b.get("members",[])), "Permissao ampla/direta inesperada no projeto"
def names(items):
    return {(i.get("metadata",{}).get("name") or i.get("name") or "").split("/")[-1] for i in items}
(root/"job-exists").write_text(str(job in names(load("jobs.json"))).lower())
(root/"repo-exists").write_text(str(repo in names(load("repos.json"))).lower())
PY
JOB_EXISTS=$(cat "$D/job-exists")
REPO_EXISTS=$(cat "$D/repo-exists")
# The tag API distinguishes a missing tag from forbidden or transient errors.
tag_digest() {
  python3 - "$P" "$R" "$REPO" <<'PY'
import json,re,subprocess,sys,urllib.request,urllib.error
p,r,repo=sys.argv[1:]
base=f"projects/{p}/locations/{r}/repositories/{repo}/packages/renderer"
name=base+"/tags/pt-en-es-20270102"
token=subprocess.check_output(["gcloud","auth","print-access-token","--project="+p],text=True).strip()
req=urllib.request.Request("https://artifactregistry.googleapis.com/v1/"+name,headers={"Authorization":"Bearer "+token})
try:
    with urllib.request.urlopen(req,timeout=30) as res: tag=json.load(res)
except urllib.error.HTTPError as e:
    if e.code==404: sys.exit(0)
    raise RuntimeError(f"Consulta do Artifact Registry falhou: HTTP {e.code}") from None
prefix=r"projects/(?:nexora-motion|887485203077)"+re.escape(f"/locations/{r}/repositories/{repo}/packages/renderer")
assert re.fullmatch(prefix+r"/tags/pt-en-es-20270102",tag.get("name","")), "Tag inesperada"
v=tag.get("version","")
assert re.fullmatch(prefix+r"/versions/sha256:[0-9a-f]{64}",v), "Digest inesperado"
print(v.rsplit("/",1)[-1])
PY
}
verify_repo() {
  gcloud artifacts repositories describe "$REPO" --project="$P" --location="$R" --format=json > "$D/repo.json"
  gcloud artifacts repositories get-iam-policy "$REPO" --project="$P" --location="$R" --format=json > "$D/repo-iam.json"
  python3 - "$D" <<'PY'
import json,sys
from pathlib import Path
p=Path(sys.argv[1]); repo=json.loads((p/"repo.json").read_text())
assert repo.get("format")=="DOCKER" and repo.get("mode","STANDARD_REPOSITORY")=="STANDARD_REPOSITORY", "Repositorio inesperado"
assert repo.get("description")=="NEXORA native renderer production" and repo.get("dockerConfig",{}).get("immutableTags") is True, "Repositorio nao corresponde ao instalador imutavel; nao sobrescrever"
for b in json.loads((p/"repo-iam.json").read_text()).get("bindings",[]):
    assert not {"allUsers","allAuthenticatedUsers"}.intersection(b.get("members",[])), "Repositorio publico"
PY
}
DIGEST=""
if [[ "$REPO_EXISTS" == true ]]; then
  verify_repo
  DIGEST=$(tag_digest)
fi
if [[ "$JOB_EXISTS" == true && -z "$DIGEST" ]]; then
  echo "Job existente sem a tag de producao esperada; nao alterar." >&2; exit 1
fi
echo "2/5 - Recuperando motor (sem nova geracao de video ou narracao)."
if [[ -n "$DIGEST" ]]; then
  PIN="$ROOT@$DIGEST"
  echo "Imagem permanente encontrada: $PIN"
  gcloud auth configure-docker "$R-docker.pkg.dev" --quiet
  if ! docker image inspect "$PIN" >/dev/null 2>&1; then docker pull --platform linux/amd64 "$PIN"; fi
  IMAGE="$PIN"
elif ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  if docker image inspect "$REBUILT" >/dev/null 2>&1; then
    IMAGE="$REBUILT"
  else
    echo "Imagem local ausente. Reconstruindo do commit fixado, com mesmo modelo e arquivos aprovados."
    C="$D/source"; mkdir -p "$C"
    fetch_file() { mkdir -p "$C/$(dirname "$1")"; curl -fsSL --retry 2 --max-time 120 "https://raw.githubusercontent.com/juniorpussa/nexora-ai/$SOURCE/$1" -o "$C/$1"; }
    fetch_file native-render-worker.SHA256SUMS
    fetch_file Dockerfile.native-render-worker
    fetch_file Dockerfile.native-render-worker.dockerignore
    (cd "$C"; printf '%s\n' "$MANIFEST  native-render-worker.SHA256SUMS" '7651a3a9427de71ab6f1387669b1e26966d2cff8ad7db128528d860d0c952ec9  Dockerfile.native-render-worker' '043636c71833492453d5e15260cb0d4ac3377db1cf54a1084508c71db774ea28  Dockerfile.native-render-worker.dockerignore' | sha256sum -c -)
    while read -r sum file; do fetch_file "$file"; done < "$C/native-render-worker.SHA256SUMS"
    (cd "$C"; sha256sum -c native-render-worker.SHA256SUMS)
    # Same Node base digest recorded in the previously approved build logs.
    sed -i 's|^FROM node:24-trixie-slim AS worker$|FROM node:24-trixie-slim@sha256:fc3d17e5f2086c620cceb5410af6a7b1e44e6e3079865fbd991101784c896fe6 AS worker|' "$C/Dockerfile.native-render-worker"
    docker build --platform linux/amd64 --target production -f "$C/Dockerfile.native-render-worker" --label "org.opencontainers.image.revision=$SOURCE" --label "com.nexora.worker.manifest.sha256=$MANIFEST" -t "$REBUILT" "$C"
    IMAGE="$REBUILT"
  fi
fi
docker image inspect "$IMAGE" > "$D/image.json"
python3 - "$D/image.json" "$SOURCE" "$MANIFEST" <<'PY'
import json,sys
i=json.load(open(sys.argv[1]))[0]; c=i["Config"]
approved=i["Id"] in {"sha256:ad539b2789bf88d31c805028152ab489e31d6f908325308e158ee421cb85dbd9", "sha256:57a330774739c5455d015cfce1776716d115fbd7d98bc4010e0e38c323fc4176", "sha256:658fe1fdf8b61c735096a8afb7baf4708b4e8ef9fdb5891cabc536a986572b9f"}
labels=c.get("Labels") or {}
rebuilt=(labels.get("org.opencontainers.image.revision")==sys.argv[2] and labels.get("com.nexora.worker.manifest.sha256")==sys.argv[3])
assert approved or rebuilt, "Imagem sem identidade aprovada ou origem de build fixada"
assert i["Os"]=="linux" and i["Architecture"]=="amd64", "Arquitetura incorreta"
assert c.get("User")=="node" and c.get("Entrypoint")==["node","tools/native-render-worker.cjs"] and c.get("WorkingDir")=="/opt/nexora", "Configuracao divergente"
assert not any(x.split("=",1)[0].startswith(("SUPABASE_","FAL_","ELEVENLABS_","GOOGLE_APPLICATION_CREDENTIALS","NATIVE_RENDER_JOB_ID")) for x in c.get("Env",[])), "Variaveis inesperadas"
assert isinstance(i["Size"],int) and i["Size"]>0, "Tamanho local invalido"
gib=i["Size"]/1024**3
print("Imagem original aprovada" if approved else "Imagem reconstruida dos fontes fixados; novo digest")
print(f"Tamanho local descompactado: {gib:.2f} GiB. Estimativa armazenamento mensal (sem franquia): USD {gib*0.10:.2f}; sem execucao, transferencia ou scanning.")
PY
# Verify source hashes, model and runtime imports. No ASR inference or paid API calls.
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges --entrypoint /bin/sh "$IMAGE" -ec '
  printf "%s\n" "3507585c3b1800358a7ba4ad05d2e49a470083684d46346011be138352a4f58e  native-render-worker.SHA256SUMS" | sha256sum -c -
  sha256sum -c native-render-worker.SHA256SUMS
  printf "%s\n" "3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671  models/whisper-small/model.bin" | sha256sum -c -
  /opt/nexora-asr/bin/python -I -c "import faster_whisper,ctranslate2; print(faster_whisper.__version__,ctranslate2.__version__)"
  node --check tools/native-render-worker.cjs
  ffprobe -version >/dev/null
'
echo "3/5 - Preservando UMA imagem em registro privado, imutavel (armazenamento pode consumir credito)."
if [[ -z "$DIGEST" ]]; then
  if [[ "$REPO_EXISTS" == false ]]; then
    gcloud artifacts repositories create "$REPO" --project="$P" --location="$R" --repository-format=docker --immutable-tags --description="NEXORA native renderer production"
    verify_repo
  fi
  gcloud auth configure-docker "$R-docker.pkg.dev" --quiet
  docker tag "$IMAGE" "$TAG"
  docker push "$TAG"
  DIGEST=$(tag_digest)
  [[ "$DIGEST" =~ ^sha256:[0-9a-f]{64}$ ]]
fi
PIN="$ROOT@$DIGEST"
echo "NEXORA_IMAGEM_PERSISTENTE_OK $PIN"
echo "4/5 - Criando ou conferindo job privado; sem executar."
if [[ "$JOB_EXISTS" == false ]]; then
  gcloud run jobs create "$JOB" --project="$P" --region="$R" --service-account="$SA" --tasks=1 --parallelism=1 --max-retries=0 --task-timeout=480s --labels=purpose=native-render,source=pt-en-es-20270102 --container=worker --image="$PIN" --cpu=2 --memory=4Gi
fi
echo "5/5 - Conferindo configuracao e IAM, sem disparar tarefa."
gcloud run jobs describe "$JOB" --project="$P" --region="$R" --format=json > "$D/job.json"
gcloud run jobs get-iam-policy "$JOB" --project="$P" --region="$R" --format=json > "$D/job-iam.json"
python3 - "$D" "$SA" "$PIN" <<'PY'
import json,sys
from pathlib import Path
root,sa,pin=Path(sys.argv[1]),sys.argv[2],sys.argv[3]
j=json.loads((root/"job.json").read_text()); s=j["spec"]["template"]["spec"]; t=s["template"]["spec"]; c=t["containers"]
assert int(s.get("taskCount",1))==1 and int(s.get("parallelism",1))==1
assert int(t["maxRetries"])==0 and int(t["timeoutSeconds"])==480
assert t["serviceAccountName"]==sa
assert len(c)==1 and c[0]["name"]=="worker" and c[0]["image"]==pin
assert not c[0].get("env") and not c[0].get("command") and not c[0].get("args")
limits=c[0]["resources"]["limits"]
assert str(limits["cpu"]) in ("2","2000m") and limits["memory"] in ("4Gi","4096Mi")
for b in json.loads((root/"job-iam.json").read_text()).get("bindings",[]):
    assert not {"allUsers","allAuthenticatedUsers"}.intersection(b.get("members",[])), "IAM publico"
print("NEXORA_CLOUD_RUN_JOB_PRIVATE_OK")
print("Imagem:",pin)
print("Imagem persistida e job instalado. Integracao ao site e execucao real ainda pendentes.")
PY
)
