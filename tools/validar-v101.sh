#!/usr/bin/env bash
# Validação sem credenciais. Mantém um log por suíte, falha se alguma for pulada.
set -eu -o pipefail
cd "$(dirname "$0")/.."
export NX_CHROME="${NX_CHROME:-$(command -v chromium)}"
export NX_PW="${NX_PW:-/workspace/.nx-tools/node_modules}"
export NX_PG="${NX_PG:-/workspace/.nx-tools}"
export NX_TESS="${NX_TESS:-/workspace/.nx-ocr}"
logs="${NX_LOGS:-$(mktemp -d)}"
mkdir -p "$logs"
printf 'Logs em %s\n' "$logs"
for bin in node ffmpeg ffprobe timeout "$NX_CHROME"; do command -v "$bin" >/dev/null; done
test -f "$NX_TESS/lang/eng.traineddata.gz"
test -d "$NX_PG/node_modules/@electric-sql/pglite"
test -d "$NX_PW/playwright-core"
for f in *.js functions/api/*.js worker/*.mjs tests/*.cjs tests/*.mjs; do node --check "$f"; done
run_suite() {
  local name=$1
  shift
  printf '\n%s  %s\n' "$(date -u)" "$name"
  timeout --kill-after=10 650 node "$@" 2>&1 | tee "$logs/$name.log"
  if grep -Ei '✘|^PULADO|○ .*pulad|[1-9][0-9]* pulados' "$logs/$name.log"; then
    echo "Suíte incompleta: $name" >&2
    return 1
  fi
}
for t in run.js browser.cjs integration-plan.cjs regress-v901.cjs regress-v100-hand.cjs e2e-recovery.cjs e2e-resume.cjs e2e-script.cjs audio-selftest.cjs auth.cjs cloud.cjs worker.mjs cloud-browser.cjs; do
  run_suite "$t" "tests/$t"
done
worker_dir=$(sed -n 's|^OK · FFprobe \(.*\)/out.mp4$|\1|p' "$logs/cloud-browser.cjs.log")
test -r "$worker_dir/plan.json"
run_suite worker-service.mjs tests/worker-service.mjs "$worker_dir"
# Cada duração mantém o timeout interno do Playwright e o conjunto integral de verificações.
for sec in 10 15 20 30; do
  run_suite "export-$sec" tests/e2e-finalize.cjs --debug --sec="$sec"
done
