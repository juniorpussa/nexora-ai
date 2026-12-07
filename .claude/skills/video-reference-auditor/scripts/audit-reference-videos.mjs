#!/usr/bin/env node
/**
 * NEXORA Video Reference Auditor
 * Varre ../pacote-referencia e ./referencias-mestras, extrai frames a cada 1s (00:00, 00:01...)
 * e trilha de áudio via ffmpeg (com fallback OpenCV/Python), detecta cortes de cena (scdet)
 * e, quando GEMINI_API_KEY está presente (ou sem --extract-only), envia frames + áudio para a
 * API multimodal do Gemini e grava ./referencias-mestras/DECUPAGEM_VIDEOS_REFERENCIA.md.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';

const VIDEO_EXTS = new Set(['.mp4', '.mov', '.mkv', '.webm']);
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const DOC_EXTS = new Set(['.md', '.txt', '.json', '.prompt']);

const DEFAULT_MODEL = process.env.GEMINI_AUDIT_MODEL || 'gemini-2.5-flash';

function parseArgs(argv) {
  const opts = {
    extractOnly: false,
    keepTemp: false,
    outDir: '',
    outputMd: path.resolve(process.cwd(), 'referencias-mestras', 'DECUPAGEM_VIDEOS_REFERENCIA.md'),
    sources: [
      path.resolve(process.cwd(), '..', 'pacote-referencia'),
      path.resolve(process.cwd(), 'referencias-mestras'),
    ],
    fps: 1,
    model: DEFAULT_MODEL,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--extract-only') opts.extractOnly = true;
    else if (a === '--keep-temp') opts.keepTemp = true;
    else if (a === '--out-dir' && argv[i + 1]) opts.outDir = path.resolve(argv[++i]);
    else if (a === '--output-md' && argv[i + 1]) opts.outputMd = path.resolve(argv[++i]);
    else if (a === '--fps' && argv[i + 1]) opts.fps = Number(argv[++i]) || 1;
    else if (a === '--model' && argv[i + 1]) opts.model = argv[++i];
  }
  return opts;
}

function loadDotEnv() {
  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '.env.local'),
    path.resolve(process.cwd(), '.dev.vars'),
    path.resolve(process.cwd(), '..', '.env'),
  ];
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

function hasCommand(cmd) {
  const res = spawnSync(cmd, ['-version'], { stdio: 'ignore' });
  return res.status === 0;
}

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function sha256Short(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex').slice(0, 12).toUpperCase();
}

function probeVideo(filePath) {
  try {
    const raw = execFileSync(
      'ffprobe',
      ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', filePath],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );
    const data = JSON.parse(raw);
    const v = (data.streams || []).find((s) => s.codec_type === 'video') || {};
    const a = (data.streams || []).find((s) => s.codec_type === 'audio') || null;
    const duration = Number(data.format?.duration || v.duration || 0);
    return {
      duration: Number(duration.toFixed(2)),
      width: Number(v.width || 0),
      height: Number(v.height || 0),
      fps: v.r_frame_rate || v.avg_frame_rate || 'unknown',
      videoCodec: v.codec_name || 'unknown',
      hasAudio: Boolean(a),
      audioCodec: a?.codec_name || null,
      audioSampleRate: a?.sample_rate ? Number(a.sample_rate) : null,
      sizeBytes: Number(data.format?.size || fs.statSync(filePath).size),
    };
  } catch {
    return {
      duration: 0,
      width: 0,
      height: 0,
      fps: 'unknown',
      videoCodec: 'unknown',
      hasAudio: false,
      audioCodec: null,
      audioSampleRate: null,
      sizeBytes: fs.statSync(filePath).size,
    };
  }
}

function detectSceneCuts(filePath, threshold = 10) {
  try {
    const res = spawnSync(
      'ffmpeg',
      ['-hide_banner', '-i', filePath, '-vf', `scdet=threshold=${threshold}`, '-f', 'null', '-'],
      { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
    );
    const stderr = res.stderr || '';
    const cuts = [];
    const regex = /lavfi\.scd\.score:\s*([\d.]+),\s*lavfi\.scd\.time:\s*([\d.]+)/g;
    let m;
    while ((m = regex.exec(stderr)) !== null) {
      cuts.push({
        time: Number(Number(m[2]).toFixed(2)),
        score: Number(Number(m[1]).toFixed(1)),
      });
    }
    return cuts;
  } catch {
    return [];
  }
}

function analyzeAudioStats(filePath) {
  try {
    const res = spawnSync(
      'ffmpeg',
      ['-hide_banner', '-i', filePath, '-af', 'volumedetect', '-vn', '-f', 'null', '-'],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );
    const stderr = res.stderr || '';
    const meanMatch = stderr.match(/mean_volume:\s*([-\d.]+)\s*dB/);
    const maxMatch = stderr.match(/max_volume:\s*([-\d.]+)\s*dB/);
    return {
      meanVolumeDb: meanMatch ? Number(meanMatch[1]) : null,
      maxVolumeDb: maxMatch ? Number(maxMatch[1]) : null,
    };
  } catch {
    return { meanVolumeDb: null, maxVolumeDb: null };
  }
}

function formatSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function extractWithFfmpeg(filePath, targetDir, fps = 1, hasAudio = true) {
  fs.mkdirSync(targetDir, { recursive: true });
  const framePattern = path.join(targetDir, 'raw_%04d.jpg');

  // Extract 1 frame per second starting at t=0.0s (00:00, 00:01, 00:02...)
  execFileSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-loglevel', 'error',
      '-y',
      '-i', filePath,
      '-vf', `fps=${fps}:start_time=0,scale=-2:'min(720,ih)'`,
      '-q:v', '3',
      framePattern,
    ],
    { stdio: 'pipe' }
  );

  const rawFiles = fs.readdirSync(targetDir).filter((f) => /^raw_\d+\.jpg$/.test(f)).sort();
  const frames = [];
  rawFiles.forEach((fname, idx) => {
    const sec = Math.round(idx / fps);
    const tsLabel = formatSec(sec);
    const safeTs = tsLabel.replace(':', 'm') + 's';
    const renamed = path.join(targetDir, `frame_${safeTs}.jpg`);
    fs.renameSync(path.join(targetDir, fname), renamed);
    frames.push({ index: idx, seconds: sec, timestamp: tsLabel, path: renamed });
  });

  // Generate timestamped contact sheet (5 columns)
  let contactSheet = null;
  if (frames.length > 0) {
    const cols = Math.min(5, frames.length);
    const rows = Math.ceil(frames.length / cols);
    const sheetPath = path.join(targetDir, 'contact_sheet.jpg');
    try {
      execFileSync(
        'ffmpeg',
        [
          '-hide_banner',
          '-loglevel', 'error',
          '-y',
          '-i', filePath,
          '-vf',
          `fps=${fps}:start_time=0,scale=270:480:force_original_aspect_ratio=decrease,pad=270:480:(ow-iw)/2:(oh-ih)/2:black,drawbox=x=0:y=0:w=96:h=30:color=black@0.75:t=fill,drawtext=text='%{pts\\:gmtime\\:0\\:%M\\\\\\:%S}':x=8:y=6:fontsize=20:fontcolor=white,tile=${cols}x${rows}`,
          '-frames:v', '1',
          '-q:v', '3',
          sheetPath,
        ],
        { stdio: 'pipe' }
      );
      if (fs.existsSync(sheetPath)) contactSheet = sheetPath;
    } catch {
      // Fallback without drawtext (in case fontconfig is missing)
      try {
        execFileSync(
          'ffmpeg',
          [
            '-hide_banner',
            '-loglevel', 'error',
            '-y',
            '-i', filePath,
            '-vf',
            `fps=${fps}:start_time=0,scale=270:480:force_original_aspect_ratio=decrease,pad=270:480:(ow-iw)/2:(oh-ih)/2:black,tile=${cols}x${rows}`,
            '-frames:v', '1',
            '-q:v', '3',
            sheetPath,
          ],
          { stdio: 'pipe' }
        );
        if (fs.existsSync(sheetPath)) contactSheet = sheetPath;
      } catch {
        contactSheet = null;
      }
    }
  }

  // Extract audio track
  let audioPath = null;
  if (hasAudio) {
    const outAudio = path.join(targetDir, 'audio.mp3');
    try {
      execFileSync(
        'ffmpeg',
        ['-hide_banner', '-loglevel', 'error', '-y', '-i', filePath, '-vn', '-ac', '1', '-b:a', '64k', outAudio],
        { stdio: 'pipe' }
      );
      if (fs.existsSync(outAudio) && fs.statSync(outAudio).size > 0) {
        audioPath = outAudio;
      }
    } catch {
      audioPath = null;
    }
  }

  return { frames, contactSheet, audioPath };
}

function extractWithOpenCV(filePath, targetDir, fps = 1) {
  fs.mkdirSync(targetDir, { recursive: true });
  const pyCode = `
import cv2, json, os, sys
src, out_dir, step_fps = sys.argv[1], sys.argv[2], float(sys.argv[3])
cap = cv2.VideoCapture(src)
vid_fps = cap.get(cv2.CAP_PROP_FPS) or 24.0
total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
dur = total / vid_fps if vid_fps > 0 else 0
sec = 0.0
frames = []
idx = 0
while sec <= dur + 0.01:
    cap.set(cv2.CAP_PROP_POS_MSEC, sec * 1000.0)
    ok, frame = cap.read()
    if not ok:
        break
    h, w = frame.shape[:2]
    if h > 720:
        scale = 720.0 / h
        frame = cv2.resize(frame, (int(w * scale), 720))
    s_int = int(round(sec))
    ts = f"{s_int//60:02d}:{s_int%60:02d}"
    out_path = os.path.join(out_dir, f"frame_{s_int//60:02d}m{s_int%60:02d}s.jpg")
    cv2.imwrite(out_path, frame, [int(cv2.IMWRITE_JPEG_QUALITY), 88])
    frames.append({"index": idx, "seconds": s_int, "timestamp": ts, "path": out_path})
    idx += 1
    sec += 1.0 / step_fps
cap.release()
print(json.dumps({"frames": frames, "contactSheet": None, "audioPath": None}))
`;
  const raw = execFileSync('python', ['-c', pyCode, filePath, targetDir, String(fps)], {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
  });
  return JSON.parse(raw.trim());
}

async function callGeminiAudit(apiKey, model, videoItem) {
  const parts = [];
  const promptText = `Você é o Diretor Cinematográfico e Auditor Técnico de Vídeos de Referência da NEXORA.AI (comerciais verticais 9:16 de alta conversão para TikTok Shop).

Analise minuciosamente TODOS os frames (1 frame por segundo: ${videoItem.frames.map((f) => f.timestamp).join(', ')}) e a trilha de áudio anexada deste vídeo de referência:
- Arquivo: ${videoItem.filename}
- Duração: ${videoItem.meta.duration}s | Resolução: ${videoItem.meta.width}x${videoItem.meta.height} | FPS: ${videoItem.meta.fps}
- Cortes objetivos detectados por ffmpeg (scdet): ${videoItem.sceneCuts.map((c) => `${c.time}s (score ${c.score})`).join(', ') || 'nenhum acima do limiar'}
- Estatísticas de áudio: média ${videoItem.audioStats.meanVolumeDb ?? 'N/A'} dB / pico ${videoItem.audioStats.maxVolumeDb ?? 'N/A'} dB

Responda em Markdown estruturado em português do Brasil contendo EXATAMENTE estas seções:
- **Nicho e Categoria Visual** (sem prender a marca — abstraia o arquétipo do produto)
- **Timeline Segundo a Segundo (00:00 → fim)**: descreva cada segundo visível nos frames
- **Enquadramento e Composição 9:16**: tipos de plano, zona segura, bokeh/nitidez
- **Movimentação de Câmera**: push-in, snap-zoom, whip-pan, órbita, handheld, etc.
- **Ritmo de Cortes (em segundos)**: timestamps exatos, duração média por plano (ASL), transições e se o último frame termina em movimento contínuo
- **Iluminação, Paleta e Cenário**: luz principal/recorte, temperatura, reflexos, bancada/ambiente
- **Física do Produto e Anatomia**: gravidade, apoio, mão humana (5 dedos), rigidez, ausência de morphing
- **Áudio e Trilha**: gênero musical, energia/BPM aproximado, SFX (whoosh/cliques), presença ou não de fala/voz
- **Estilo de Demonstração e Estrutura de Prompt Transferível**: padrão cinematográfico/comercial reutilizável em inglês para qualquer produto (sem citar o produto específico).`;

  parts.push({ text: promptText });

  for (const frame of videoItem.frames) {
    parts.push({ text: `[Frame ${frame.timestamp}]` });
    parts.push({
      inline_data: {
        mime_type: 'image/jpeg',
        data: fs.readFileSync(frame.path).toString('base64'),
      },
    });
  }

  if (videoItem.audioPath && fs.existsSync(videoItem.audioPath)) {
    parts.push({ text: '[Trilha de áudio completa do vídeo]' });
    parts.push({
      inline_data: {
        mime_type: 'audio/mpeg',
        data: fs.readFileSync(videoItem.audioPath).toString('base64'),
      },
    });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim() || '(sem resposta)';
}

async function callGeminiImageAudit(apiKey, model, imageItem) {
  const ext = path.extname(imageItem.path).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Analise esta imagem de referência (${imageItem.filename}) para o padrão de Multi-Ângulo / Hero PNG da NEXORA.AI: enquadramento, ângulo (frontal vs perfil oposto 135-180°), iluminação, fundo, contagem exata de componentes visíveis e o que ela ensina sobre fidelidade estrutural.`,
            },
            { inline_data: { mime_type: mime, data: fs.readFileSync(imageItem.path).toString('base64') } },
          ],
        },
      ],
      generationConfig: { temperature: 0.2, maxOutputTokens: 800 },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim() || '(sem resposta)';
}

async function main() {
  loadDotEnv();
  const opts = parseArgs(process.argv.slice(2));
  const useFfmpeg = hasCommand('ffmpeg') && hasCommand('ffprobe');

  const allFiles = [];
  for (const src of opts.sources) {
    for (const f of walkFiles(src)) {
      allFiles.push({ sourceRoot: src, path: f, filename: path.basename(f), ext: path.extname(f).toLowerCase() });
    }
  }

  const videos = allFiles.filter((f) => VIDEO_EXTS.has(f.ext)).sort((a, b) => a.filename.localeCompare(b.filename));
  const images = allFiles.filter((f) => IMAGE_EXTS.has(f.ext)).sort((a, b) => a.filename.localeCompare(b.filename));
  const docs = allFiles.filter((f) => DOC_EXTS.has(f.ext)).sort((a, b) => a.filename.localeCompare(b.filename));

  const tempRoot = opts.outDir || path.join(os.tmpdir(), `nexora-video-audit-${Date.now()}`);
  fs.mkdirSync(tempRoot, { recursive: true });

  console.log(`[NEXORA Auditor] Ferramenta: ${useFfmpeg ? 'ffmpeg + ffprobe' : 'python/OpenCV'}`);
  console.log(`[NEXORA Auditor] Encontrados: ${videos.length} vídeos, ${images.length} imagens, ${docs.length} documentos.`);
  console.log(`[NEXORA Auditor] Pasta temporária: ${tempRoot}`);

  const seenHashes = new Map();
  const videoResults = [];

  for (let i = 0; i < videos.length; i++) {
    const v = videos[i];
    const hash = sha256Short(v.path);
    const duplicateOf = seenHashes.get(hash) || null;
    if (!duplicateOf) seenHashes.set(hash, v.filename);

    const meta = useFfmpeg ? probeVideo(v.path) : { duration: 0, width: 0, height: 0, fps: 'unknown', hasAudio: false, sizeBytes: fs.statSync(v.path).size };
    const slug = `${String(i + 1).padStart(2, '0')}_${path.basename(v.filename, v.ext)}`;
    const targetDir = path.join(tempRoot, slug);

    let extracted = { frames: [], contactSheet: null, audioPath: null };
    let sceneCuts = [];
    let audioStats = { meanVolumeDb: null, maxVolumeDb: null };

    if (!duplicateOf) {
      extracted = useFfmpeg
        ? extractWithFfmpeg(v.path, targetDir, opts.fps, meta.hasAudio)
        : extractWithOpenCV(v.path, targetDir, opts.fps);
      if (useFfmpeg) {
        sceneCuts = detectSceneCuts(v.path, 10);
        if (meta.hasAudio) audioStats = analyzeAudioStats(v.path);
      }
      console.log(`  [${i + 1}/${videos.length}] ${v.filename} -> ${extracted.frames.length} frames, ${sceneCuts.length} cortes detectados`);
    } else {
      console.log(`  [${i + 1}/${videos.length}] ${v.filename} -> duplicata exata de ${duplicateOf} (SHA256 ${hash})`);
    }

    videoResults.push({
      index: i + 1,
      filename: v.filename,
      path: v.path,
      sha256: hash,
      duplicateOf,
      meta,
      sceneCuts,
      audioStats,
      ...extracted,
    });
  }

  const imageResults = images.map((img, idx) => ({
    index: idx + 1,
    filename: img.filename,
    path: img.path,
    sha256: sha256Short(img.path),
    sizeBytes: fs.statSync(img.path).size,
  }));

  const manifest = {
    generatedAt: new Date().toISOString(),
    extractor: useFfmpeg ? 'ffmpeg' : 'opencv',
    tempRoot,
    sources: opts.sources,
    counts: {
      videosTotal: videoResults.length,
      videosUnique: videoResults.filter((v) => !v.duplicateOf).length,
      images: imageResults.length,
      docs: docs.length,
    },
    videos: videoResults,
    images: imageResults,
    docs: docs.map((d) => ({ filename: d.filename, path: d.path })),
  };

  const manifestPath = path.join(tempRoot, 'manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[NEXORA Auditor] Manifest salvo em: ${manifestPath}`);

  if (opts.extractOnly) {
    console.log('[NEXORA Auditor] Modo --extract-only concluído. Pasta temporária preservada para inspeção multimodal.');
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('[NEXORA Auditor] GEMINI_API_KEY não encontrada no ambiente ou .env.');
    console.error('Use --extract-only para extrair frames/áudio e inspecionar via visão nativa, ou defina GEMINI_API_KEY.');
    process.exitCode = 2;
    return;
  }

  const lines = [
    '# DECUPAGEM TÉCNICA DOS VÍDEOS DE REFERÊNCIA — NEXORA.AI',
    '',
    `> Gerado automaticamente em ${new Date().toISOString()} via \`video-reference-auditor\` (${opts.model}).`,
    `> Total auditado: ${manifest.counts.videosTotal} vídeos (${manifest.counts.videosUnique} únicos) e ${manifest.counts.images} imagens de \`../pacote-referencia\`.`,
    '',
  ];

  for (const v of videoResults) {
    lines.push(`## Vídeo ${String(v.index).padStart(2, '0')} — \`${v.filename}\``);
    if (v.duplicateOf) {
      lines.push(`- **Status:** Duplicata binária exata de \`${v.duplicateOf}\` (SHA-256: \`${v.sha256}\`).`);
      lines.push('');
      continue;
    }
    lines.push(
      `- **Metadados:** ${v.meta.duration}s | ${v.meta.width}x${v.meta.height} | FPS ${v.meta.fps} | Áudio: ${v.meta.hasAudio ? `${v.meta.audioCodec} (média ${v.audioStats.meanVolumeDb ?? 'N/A'} dB)` : 'sem áudio'} | SHA-256: \`${v.sha256}\``
    );
    lines.push(
      `- **Cortes objetivos (ffmpeg scdet):** ${v.sceneCuts.map((c) => `${c.time}s`).join(', ') || 'plano contínuo / transições suaves'}`
    );
    lines.push('');
    console.log(`[Gemini API] Auditando ${v.filename}...`);
    const report = await callGeminiAudit(apiKey, opts.model, v);
    lines.push(report);
    lines.push('');
  }

  if (imageResults.length > 0) {
    lines.push('## Imagens de Referência Multi-Ângulo');
    lines.push('');
    for (const img of imageResults) {
      lines.push(`### Imagem ${img.index} — \`${img.filename}\``);
      console.log(`[Gemini API] Auditando ${img.filename}...`);
      const report = await callGeminiImageAudit(apiKey, opts.model, img);
      lines.push(report);
      lines.push('');
    }
  }

  fs.mkdirSync(path.dirname(opts.outputMd), { recursive: true });
  fs.writeFileSync(opts.outputMd, lines.join('\n'), 'utf8');
  console.log(`[NEXORA Auditor] Decupagem salva em: ${opts.outputMd}`);

  if (!opts.keepTemp) {
    fs.rmSync(tempRoot, { recursive: true, force: true });
    console.log('[NEXORA Auditor] Pasta temporária removida.');
  }
}

main().catch((err) => {
  console.error('[NEXORA Auditor] Erro fatal:', err);
  process.exit(1);
});
