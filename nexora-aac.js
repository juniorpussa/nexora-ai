// AAC-LC stereo 48 kHz. Remove o atraso do encoder antes de marcar os cortes.
import aac from './vendor/aac/aac-encode.js'
export async function muxAudio(buffer, muxer) {
  if (buffer.sampleRate !== 48000) throw Error('Mixagem precisa de 48 kHz')
  const encoder = await aac({sampleRate:48000, channels:2, bitrate:192})
  let samples = -encoder.priming
  const time = n => Math.round(n * 1e6 / 48000)
  function append(data) {
    for (let i=0; i<data.length;) {
      const size = ((data[i+3]&3)<<11) | (data[i+4]<<3) | (data[i+5]>>5)
      if (size<=7 || i+size>data.length || data[i]!==255) throw Error('AAC inválido')
      if (samples>=0 && samples<buffer.length) {
        const end = Math.min(buffer.length, samples+1024)
        muxer.addAudioChunkRaw(data.slice(i+7,i+size),'key',time(samples),time(end)-time(samples),
          samples ? undefined : {decoderConfig:{codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,description:new Uint8Array([0x11,0x90])}})
      }
      samples+=1024
      i+=size
    }
  }
  try {
    const channels = [buffer.getChannelData(0),buffer.getChannelData(buffer.numberOfChannels-1)]
    for(let i=0;i<buffer.length;i+=8192) append(await encoder.encode(channels.map(c=>c.subarray(i,i+8192))))
    append(await encoder.flush())
    if(samples<buffer.length) throw Error('AAC incompleto')
  } finally { encoder.free() }
}
