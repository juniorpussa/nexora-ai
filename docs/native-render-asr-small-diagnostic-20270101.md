# ASR Small diagnostic checkpoint — 2027-01-01 (BRT)

User's Cloud Shell screenshot at 21:16 confirms the restored local diagnostic container and fixed candidate model download with model.bin SHA256 OK. No Cloud Run deployment, API synthesis, billing upgrade or SQL migration occurred.

- Candidate: Systran/faster-whisper-small, revision 536b0662742c02347bc0e980a01041f333bce120, model.bin SHA256 3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671.
- CPU int8, two threads, forced language, beam size 5, eSpeak NG samples, existing strict collect_words and normalized word-for-word comparison. Actual screenshot result 4/6 (prior Base run 0/6 under comparable forced-language diagnostic).
- English 2/2, Spanish 2/2, Portuguese 0/2. Short PT sample recognized "Este é um teste de base em português." rather than "... de voz ...". Long PT sample printed matching text yet failed the strict collector or normalized word comparison; the diagnostic did not expose its underlying rejection reason. Do not assert which check failed.
- This is a synthetic recognizer diagnostic, NOT full ASR/FFmpeg/video integration or paid voice homologation. Forced language here differs from the candidate production Base auto-detection path. The Small diagnostic does not approve any language for production.
- Stop repeating approved parts and avoid weakening confidence/timing/ownership rules or inventing timestamps. Validate on existing isolated provider-generated voice assets with known scripts and measured timings, avoiding new provider POSTs or spend. Compare actual provider timestamps where already available with same-audio provenance; no new paid requests or silent provider change.
- Keep draft PR #48 inactive, no model replacement or deploy until real PT/EN/ES narration and private full render gates are met. Preserve current paid voice selection and existing site workflow.
