'use strict';
// Exportação local de um MP4 vertical finalizado, sem sobrescrever a origem.
const { execFileSync: run } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const [source, target, rate = '16'] = process.argv.slice(2);
if (!source || !/\.mp4$/i.test(target || '') || !/^(1[2-9]|20)$/.test(rate))
  throw Error('Uso: node tools/export-fullhd.cjs entrada.mp4 saida.mp4 [Mbps 12-20]');
const input = path.resolve(source), output = path.resolve(target);
const probe = file => JSON.parse(run('ffprobe', ['-v','error','-show_streams','-of','json',file])).streams;
const streams = probe(input);
const v = streams.find(s => s.codec_type === 'video');
const duration = Number(v?.duration);
if (![10,15,20,30].includes(duration) || v.width*16 !== v.height*9 ||
    ![undefined,'1:1','N/A'].includes(v.sample_aspect_ratio) ||
    v.side_data_list?.some(s => s.rotation) || !['24/1','30/1'].includes(v.avg_frame_rate) ||
    v.avg_frame_rate !== v.r_frame_rate || !streams.some(s=>s.codec_type==='audio'))
  throw Error('Requer 9:16 vertical, pixels quadrados, 24 ou 30 FPS constantes, áudio e 10/15/20/30 s');
const dir = fs.mkdtempSync(path.join(path.dirname(output),'.fullhd-'));
try {
  const result = path.join(dir,'export.mp4');
  for (const pass of ['1','2']) {
    run('ffmpeg',['-nostdin','-n','-v','error','-i',input,'-map','0:v:0',
      '-vf','scale=1080:1920:flags=spline+accurate_rnd,setsar=1,fps=30:round=near',
      '-fps_mode','passthrough','-c:v','libx264','-pix_fmt','yuv420p','-profile:v','high',
      '-preset','fast','-b:v',rate+'M','-maxrate','20M','-bufsize','32M',
      '-pass',pass,'-passlogfile',path.join(dir,'stats'),
      ...(pass==='1' ? ['-an','-f','null','-'] :
        ['-map','0:a:0','-c:a','copy','-video_track_timescale','90000','-movflags','+faststart',result])
    ],{stdio:'inherit'});
  }
  const video = probe(result)[0];
  if (video.width!==1080 || video.height!==1920 || video.avg_frame_rate!=='30/1' ||
      Number(video.duration)!==duration || Number(video.nb_frames)!==duration*30)
    throw Error('Exportação fora do padrão');
  fs.linkSync(result,output);
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}
