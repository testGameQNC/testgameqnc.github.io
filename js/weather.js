/* 夜班窗外的雨和远雷。雨声为本地合成，雷声为录制音效。 */
(function () {
  'use strict';
  const rate = 22050;

  function makeRain(ctx) {
    const length = 60 * rate, overlap = 2 * rate;
    const buffer = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const samples = new Float32Array(length + overlap);
      let soft = 0, slow = 0;
      for (let i = 0; i < samples.length; i++) {
        const white = Math.random() * 2 - 1;
        soft += .36 * (white - soft);
        slow += .017 * (soft - slow);
        samples[i] = (soft - slow) * .352;
      }
      // Short, differently pitched impacts on the glass over a continuous diffuse bed.
      for (let at = 0; at < samples.length; at += 70 + Math.floor(Math.random() * 540)) {
        const pitch = 680 + Math.random() * 1900, amp = .018 + Math.random() ** 2 * .16;
        const decay = 65 + Math.random() * 105;
        for (let j = 0; j < decay * 5 && at + j < samples.length; j++) {
          const env = (1 - Math.exp(-j / 5)) * Math.exp(-j / decay);
          samples[at + j] += amp * env * Math.sin(2 * Math.PI * pitch * j / rate);
        }
      }
      const channel = buffer.getChannelData(ch);
      channel.set(samples.subarray(0, length));
      for (let i = 0; i < overlap; i++) {
        // Equal-power crossfade: joining independent rain noise must not lower
        // the average volume around the loop boundary.
        const angle = i / (overlap - 1) * Math.PI / 2;
        channel[i] = samples[length + i] * Math.cos(angle) + samples[i] * Math.sin(angle);
      }
    }
    return buffer;
  }

  function makeThunder(ctx) {
    const {sampleRate, channels, pcm} = window.thunderSample;
    const raw = atob(pcm), bytes = new Uint8Array(raw.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = raw.charCodeAt(i);
    const samples = new DataView(bytes.buffer);
    const buffer = ctx.createBuffer(channels, bytes.length / (channels * 2), sampleRate);
    for (let ch = 0; ch < channels; ch++) {
      const output = buffer.getChannelData(ch);
      for (let i = 0; i < output.length; i++) {
        output[i] = samples.getInt16((i * channels + ch) * 2, true) / 32768;
      }
    }
    return buffer;
  }

  window.createWeatherAudio = function (ctx) {
    let rainBuffer, thunderBuffer;
    let rain, thunder, rainLevel = 0, thunderLevel = 0;
    let rainPreviewTimer, stormTimer, thunderPreview = false;

    function play(buffer, level, loop) {
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = loop;
      source.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setTargetAtTime(level, ctx.currentTime, loop ? .18 : .025);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (thunder?.source === source) { thunder = null; thunderPreview = false; }
      };
      source.start();
      return {source, gain};
    }
    function fade(voice) {
      if (!voice) return;
      voice.gain.gain.setTargetAtTime(0, ctx.currentTime, .025);
      voice.source.stop(ctx.currentTime + .16);
    }
    function updateRain() {
      const level = Math.max(rainLevel, rainPreviewTimer ? .38 : 0);
      if (!level) { fade(rain); rain = null; }
      else if (rain) rain.gain.gain.setTargetAtTime(level, ctx.currentTime, .35);
      else { rainBuffer ||= makeRain(ctx); rain = play(rainBuffer, level, true); }
    }
    function stopThunder() {
      fade(thunder);
      thunder = null;
      thunderPreview = false;
    }
    function roll(level, preview) {
      stopThunder();
      try {
        thunderBuffer ||= makeThunder(ctx);
        thunder = play(thunderBuffer, level, false);
        thunderPreview = preview;
        return true;
      } catch {
        return false;
      }
    }
    function schedule(first) {
      const quiet = thunderLevel < .3;
      const seconds = first ? 3 + Math.random()*4 : (quiet ? 50 : 22) + Math.random()*(quiet ? 33 : 24);
      stormTimer = setTimeout(() => {
        if (!thunder && !thunderPreview) roll(thunderLevel, false);
        schedule(false);
      }, seconds * 1000);
    }
    function cancelPreview(kind) {
      if (kind === 'rain' && rainPreviewTimer) {
        clearTimeout(rainPreviewTimer); rainPreviewTimer = null; updateRain();
      }
      if (kind === 'thunder' && thunderPreview) {
        stopThunder();
      }
    }
    return {
      sync(nextRain, nextThunder, allowPreview) {
        if (!allowPreview) { cancelPreview('rain'); cancelPreview('thunder'); }
        if (nextRain !== rainLevel) { rainLevel = nextRain; updateRain(); }
        if (nextThunder !== thunderLevel) {
          const hadStorm = !!thunderLevel;
          clearTimeout(stormTimer);
          thunderLevel = nextThunder;
          if (nextThunder) schedule(!hadStorm);
          else if (!thunderPreview) stopThunder();
        }
      },
      cancelPreview,
      preview(kind) {
        if (kind === 'thunder') return roll(.38, true);
        clearTimeout(rainPreviewTimer);
        rainPreviewTimer = setTimeout(() => { rainPreviewTimer = null; updateRain(); }, 3500);
        updateRain();
        return true;
      }
    };
  };
})();
