#!/usr/bin/env bash
# NEXORA.AI - installation only, no execution. Paste the entire script as one block.
# Gates confirmed 02/01/2027: ASR PT/EN/ES, reservation concurrency, production SQL
# NEXORA_DISPATCH_PRODUCAO_OK (13:15 BRT). No new media generation.
(
set -Eeuo pipefail
trap 'echo "INSTALACAO INTERROMPIDA na linha $LINENO. Envie o resultado; nao repita automaticamente." >&2' ERR
P=nexora-motion
R=us-central1
REPO=nexora-native-render
JOB=nexora-native-render
SA=nexora-render-worker@$P.iam.gserviceaccount.com
IMAGE=nexora-asr-small-es-candidate:20270102
ROOT=$R-docker.pkg.dev/$P/$REPO/renderer
TAG=$ROOT:pt-en-es-20270102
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
import json, sys
from pathlib import Path
root, sa, job, repo = Path(sys.argv[1]), *sys.argv[2:]
load=lambda name:json.loads((root/name).read_text())
a=load("account.json")
assert str(a.get("uniqueId"))=="114494651196857050857" and a.get("email")==sa and not a.get("disabled"), "Identidade incorreta"
for b in load("project-iam.json").get("bindings",[]):
    assert not {"allUsers","allAuthenticatedUsers","serviceAccount:"+sa}.intersection(b.get("members",[])), "Permissao ampla/direta inesperada no projeto"
def names(items):
    return {(i.get("metadata",{}).get("name") or i.get("name") or "").split("/")[-1] for i in items}
assert job not in names(load("jobs.json")), "Job ja existe; inspecionar, sem sobrescrever"
assert repo not in names(load("repos.json")), "Repositorio ja existe; inspecionar, sem sobrescrever"
PY
echo "2/5 - Conferindo a imagem aprovada, sem renderizar nem baixar modelo."
docker image inspect "$IMAGE" > "$D/image.json"
python3 - "$D/image.json" <<'PY'
import json,sys
i=json.load(open(sys.argv[1]))[0]
c=i["Config"]
assert i["Id"] in {
    "sha256:ad539b2789bf88d31c805028152ab489e31d6f908325308e158ee421cb85dbd9",
    "sha256:57a330774739c5455d015cfce1776716d115fbd7d98bc4010e0e38c323fc4176",
    "sha256:658fe1fdf8b61c735096a8afb7baf4708b4e8ef9fdb5891cabc536a986572b9f"
}, "ID da imagem difere do build aprovado; envie o resultado"
assert i["Os"]=="linux" and i["Architecture"]=="amd64", "Arquitetura incorreta"
assert c.get("User")=="node" and c.get("Entrypoint")==["node","tools/native-render-worker.cjs"] and c.get("WorkingDir")=="/opt/nexora", "Configuracao divergente"
assert not any(x.split("=",1)[0].startswith(("SUPABASE_","FAL_","ELEVENLABS_","GOOGLE_APPLICATION_CREDENTIALS","NATIVE_RENDER_JOB_ID")) for x in c.get("Env",[])), "Variaveis inesperadas"
assert isinstance(i["Size"],int) and i["Size"] > 0, "Tamanho local invalido"
gib = i["Size"] / 1024**3
print(f"Tamanho local descompactado: {gib:.2f} GiB")
print(f"Estimativa de armazenamento mensal (sem franquia): USD {gib*0.10:.2f}; nao inclui execucao, transferencia ou analise de vulnerabilidades.")
# Docker reports a local uncompressed size, not the registry billable storage.
# It is not a Cloud Run deployment limit. Preserve the exact approved image;
# actual registry storage and running costs are monitored independently.
PY
# Exact approved manifest and model hashes; no audio/ASR tests are repeated.
docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges   --entrypoint /bin/sh "$IMAGE" -ec '
  printf "%s\n" "3507585c3b1800358a7ba4ad05d2e49a470083684d46346011be138352a4f58e  native-render-worker.SHA256SUMS" | sha256sum -c -
  sha256sum -c native-render-worker.SHA256SUMS
  printf "%s\n" "3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671  models/whisper-small/model.bin" | sha256sum -c -
'
echo "3/5 - Preservando uma unica imagem no Artifact Registry privado (armazenamento pode consumir credito)."
gcloud artifacts repositories create "$REPO" --project="$P" --location="$R" --repository-format=docker --description="NEXORA native renderer production"
gcloud artifacts repositories get-iam-policy "$REPO" --project="$P" --location="$R" --format=json > "$D/repo-iam.json"
python3 - "$D/repo-iam.json" <<'PY'
import json,sys
for b in json.load(open(sys.argv[1])).get("bindings",[]):
    assert not {"allUsers","allAuthenticatedUsers"}.intersection(b.get("members",[])), "Repositorio publico"
PY
gcloud auth configure-docker "$R-docker.pkg.dev" --quiet
docker tag "$IMAGE" "$TAG"
docker push "$TAG" | tee "$D/push.log"
DIGEST=$(sed -nE 's/.*digest: (sha256:[0-9a-f]{64}).*/\1/p' "$D/push.log" | tail -1)
[[ "$DIGEST" =~ ^sha256:[0-9a-f]{64}$ ]]
PIN="$ROOT@$DIGEST"
gcloud artifacts docker images describe "$PIN" --project="$P" --format='value(image_summary.digest)' > /dev/null
echo "4/5 - Criando job privado sem executar."
gcloud run jobs create "$JOB" --project="$P" --region="$R" --service-account="$SA"   --tasks=1 --parallelism=1 --max-retries=0 --task-timeout=480s   --labels=purpose=native-render,source=pt-en-es-20270102 --container=worker --image="$PIN" --cpu=2 --memory=4Gi
echo "5/5 - Conferindo configuracao e IAM, sem disparar tarefa."
gcloud run jobs describe "$JOB" --project="$P" --region="$R" --format=json > "$D/job.json"
gcloud run jobs get-iam-policy "$JOB" --project="$P" --region="$R" --format=json > "$D/job-iam.json"
python3 - "$D" "$SA" "$PIN" <<'PY'
import json,sys
from pathlib import Path
root,sa,pin=Path(sys.argv[1]),sys.argv[2],sys.argv[3]
j=json.loads((root/"job.json").read_text())
s=j["spec"]["template"]["spec"]
t=s["template"]["spec"]
c=t["containers"]
assert int(s["taskCount"])==1 and int(s["parallelism"])==1
assert int(t["maxRetries"])==0 and int(t["timeoutSeconds"])==480
assert t["serviceAccountName"]==sa
assert len(c)==1 and c[0]["name"]=="worker" and c[0]["image"]==pin
assert not c[0].get("env") and not c[0].get("command") and not c[0].get("args")
limits=c[0]["resources"]["limits"]
assert str(limits["cpu"]) in ("2","2000m") and limits["memory"]=="4Gi"
for b in json.loads((root/"job-iam.json").read_text()).get("bindings",[]):
    assert not {"allUsers","allAuthenticatedUsers"}.intersection(b.get("members",[])), "IAM publico"
print("NEXORA_CLOUD_RUN_JOB_PRIVATE_OK")
print("Imagem:",pin)
print("Sem execucao; dispatcher e site ainda desativados.")
PY
)
