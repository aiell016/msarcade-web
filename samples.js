// build.py supplies the original mono PCM frames from samples.zip.
const pcm = /*BANK*/{};
const buffers = new Map(), voices = new Map();
let ambience = null, flightOrigin = null;
function silence(id) {
  const source = voices.get(id);
  if (source) {
    source.stop();
    voices.delete(id);
  }
}
function silenceAll() {
  for (const id of voices.keys()) silence(id);
  ambience = flightOrigin = null;
}
function sample(id, loop = false, offset = 0) {
  if (!sound || !audio || paused) return;
  silence(id);
  if (!buffers.has(id)) {
    const raw = atob(pcm[id]), buffer = audio.createBuffer(1, raw.length, 11025);
    const out = buffer.getChannelData(0);
    for (let i = 0; i < raw.length; i++) out[i] = (raw.charCodeAt(i) - 128) / 128;
    buffers.set(id,buffer);
  }
  const source = audio.createBufferSource(), gain = audio.createGain();
  source.buffer = buffers.get(id);
  source.loop = loop;
  gain.gain.value = loop ? .14 : id === "TM7" ? .5 : .30;
  source.connect(gain).connect(audio.destination);
  voices.set(id,source);
  source.onended = () => {
    if (voices.get(id) === source) voices.delete(id);
    source.disconnect();
    gain.disconnect();
  };
  source.start(0,offset);
}
function syncSamples() {
  if (!audio || paused || !sound) return silenceAll();
  if (game.lives && game.flight) {
    const offset = (game.flight - 1) / 60;
    const origin = audio.currentTime - offset;
    if (flightOrigin === null || Math.abs(origin - flightOrigin) > .18) {
      sample("TM7", false, offset);
      flightOrigin = origin;
    }
  } else if (flightOrigin !== null) {
    silence("TM7");
    flightOrigin = null;
  }
  const next = !game.lives ? null : game.thrust ? "THRUST" :
      index === 2 ? "CP1" : index === 1 ? (game.moving ? "BZ1" : "BZ14") : null;
  if (next !== ambience) {
    silence(ambience);
    if (next) sample(next,true);
    ambience = next;
  }
}
