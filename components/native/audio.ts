// Decode once into mono PCM for reliable seeking, including microphone streams
// whose container has no final duration. Nothing here needs a network request.
export type Take = { url: string; seconds: number; peaks: number[]; file: string };
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
export async function decodeTake(blob: Blob, file = ''): Promise<Take> {
  const ctx = new AudioContext();
  try {
    const audio = await ctx.decodeAudioData(await blob.arrayBuffer());
    const channels = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i));
    const n = audio.length, rate = audio.sampleRate;
    if (!n) throw Error('empty');
    const data = new DataView(new ArrayBuffer(44 + 2 * n));
    const tag = (at:number, text:string) => Array.from(text).forEach((c,i) => data.setUint8(at+i,c.charCodeAt(0)));
    const long = (at:number, value:number) => data.setUint32(at,value,true);
    const short = (at:number, value:number) => data.setInt16(at,value,true);
    tag(0,'RIFF'); long(4,36+2*n); tag(8,'WAVEfmt '); long(16,16); short(20,1); short(22,1);
    long(24,rate); long(28,rate*2); short(32,2); short(34,16); tag(36,'data'); long(40,2*n);
    const peaks = Array<number>(100).fill(0);
    for (let i=0; i<n; i++) {
      let v=0;
      for(const channel of channels) v+=channel[i]/channels.length;
      const index = Math.floor(i*peaks.length/n);
      peaks[index] = Math.max(peaks[index],Math.abs(v));
      short(44+i*2,Math.round(Math.min(1,Math.max(-1,v))*32767));
    }
    return {url:URL.createObjectURL(new Blob([data.buffer],{type:'audio/wav'})),seconds:audio.duration,peaks,file};
  } finally {void ctx.close().catch(()=>{});}
}
