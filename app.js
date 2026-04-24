const canvas = document.querySelector('#visualizer');
const ctx = canvas.getContext('2d', { alpha: false });
const offscreen = document.createElement('canvas');
offscreen.width = canvas.width;
offscreen.height = canvas.height;
const offCtx = offscreen.getContext('2d');

const controls = {
  palette: document.querySelector('#palette'),
  dotSize: document.querySelector('#dotSize'),
  depth: document.querySelector('#depth'),
  wave: document.querySelector('#wave'),
  distortion: document.querySelector('#distortion'),
  glitch: document.querySelector('#glitch'),
  imageMix: document.querySelector('#imageMix'),
  sensitivity: document.querySelector('#sensitivity'),
};

const statusEl = document.querySelector('#status');
const audioPlayer = document.querySelector('#audioPlayer');

const PALETTES = {
  neon: ['#54f7ff', '#59ff90', '#f8ff74', '#ff5faf'],
  sunset: ['#ff824a', '#ff4f87', '#f2db6b', '#8f6bff'],
  ocean: ['#43d8ff', '#1ab3a6', '#7af1ea', '#2e7dff'],
  mono: ['#f5f5f5', '#bdbdbd', '#7c7c7c', '#2c2c2c'],
  prism: ['#ff3f3f', '#ffdd00', '#42ff8a', '#4ca3ff'],
};

const state = {
  audioCtx: null,
  analyser: null,
  data: new Uint8Array(1024),
  sourceNode: null,
  stream: null,
  image: null,
  frame: 0,
};

function setStatus(msg) {
  statusEl.textContent = msg;
}

function ensureAudioContext() {
  if (!state.audioCtx) {
    state.audioCtx = new AudioContext();
    state.analyser = state.audioCtx.createAnalyser();
    state.analyser.fftSize = 2048;
    state.data = new Uint8Array(state.analyser.frequencyBinCount);
  }

  if (state.audioCtx.state === 'suspended') {
    state.audioCtx.resume();
  }
}

function disconnectCurrentAudioSource() {
  if (state.sourceNode) {
    state.sourceNode.disconnect();
    state.sourceNode = null;
  }
  if (state.stream) {
    state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
  }
}

function connectStream(stream) {
  ensureAudioContext();
  disconnectCurrentAudioSource();

  state.stream = stream;
  state.sourceNode = state.audioCtx.createMediaStreamSource(stream);
  state.sourceNode.connect(state.analyser);
  setStatus('Audio stream connected.');
}

async function connectMic() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    connectStream(stream);
  } catch (error) {
    setStatus(`Mic access failed: ${error.message}`);
  }
}

async function captureTabAudio() {
  if (!navigator.mediaDevices.getDisplayMedia) {
    setStatus('Tab audio capture is not supported in this browser.');
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    if (!stream.getAudioTracks().length) {
      setStatus('No audio track received. When sharing, choose a tab and enable audio.');
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    connectStream(stream);
    setStatus('Tab audio capture connected.');
  } catch (error) {
    setStatus(`Tab audio capture failed: ${error.message}`);
  }
}

function connectAudioElement(file) {
  ensureAudioContext();
  disconnectCurrentAudioSource();

  const url = URL.createObjectURL(file);
  audioPlayer.src = url;
  audioPlayer.play().catch(() => setStatus('Click page then retry playback.'));

  state.sourceNode = state.audioCtx.createMediaElementSource(audioPlayer);
  state.sourceNode.connect(state.analyser);
  state.sourceNode.connect(state.audioCtx.destination);

  setStatus(`Playing uploaded track: ${file.name}`);
}

function randomPaletteColor(palette, t) {
  const colors = PALETTES[palette];
  const i = Math.floor(t * colors.length) % colors.length;
  return colors[i];
}

function generateImage() {
  const gen = document.createElement('canvas');
  gen.width = 1280;
  gen.height = 720;
  const gctx = gen.getContext('2d');
  const gradient = gctx.createLinearGradient(0, 0, gen.width, gen.height);
  const colors = PALETTES[controls.palette.value];
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(0.35, colors[1]);
  gradient.addColorStop(0.7, colors[2]);
  gradient.addColorStop(1, colors[3]);
  gctx.fillStyle = gradient;
  gctx.fillRect(0, 0, gen.width, gen.height);

  for (let i = 0; i < 1800; i += 1) {
    const x = Math.random() * gen.width;
    const y = Math.random() * gen.height;
    const size = 2 + Math.random() * 24;
    gctx.fillStyle = `hsla(${Math.random() * 360},90%,70%,${Math.random() * 0.35})`;
    gctx.beginPath();
    gctx.arc(x, y, size, 0, Math.PI * 2);
    gctx.fill();
  }

  const img = new Image();
  img.onload = () => {
    state.image = img;
    setStatus('Generated 16:9 image ready and reactive to audio.');
  };
  img.src = gen.toDataURL('image/png');
}

function fitImageTo16x9(image) {
  const targetW = 1280;
  const targetH = 720;
  const stage = document.createElement('canvas');
  stage.width = targetW;
  stage.height = targetH;
  const sctx = stage.getContext('2d');

  const srcRatio = image.width / image.height;
  const targetRatio = targetW / targetH;

  let sx = 0;
  let sy = 0;
  let sw = image.width;
  let sh = image.height;

  if (srcRatio > targetRatio) {
    sw = image.height * targetRatio;
    sx = (image.width - sw) / 2;
  } else {
    sh = image.width / targetRatio;
    sy = (image.height - sh) / 2;
  }

  sctx.drawImage(image, sx, sy, sw, sh, 0, 0, targetW, targetH);

  const fitted = new Image();
  fitted.onload = () => {
    state.image = fitted;
    setStatus('Uploaded image resized/cropped to 16:9 and linked to music distortion.');
  };
  fitted.src = stage.toDataURL('image/png');
}

function getEnergy() {
  if (!state.analyser) return { bass: 0, mids: 0, highs: 0, avg: 0 };
  state.analyser.getByteFrequencyData(state.data);

  const rangeAvg = (from, to) => {
    let sum = 0;
    for (let i = from; i < to; i += 1) sum += state.data[i] || 0;
    return (sum / Math.max(to - from, 1)) / 255;
  };

  const bass = rangeAvg(0, 30);
  const mids = rangeAvg(30, 140);
  const highs = rangeAvg(140, 420);
  const avg = rangeAvg(0, state.data.length);
  return { bass, mids, highs, avg };
}

function drawImageReactive(t, energy, sensitivity) {
  if (!state.image) return;
  const amount = Number(controls.imageMix.value);
  const wave = Number(controls.wave.value);
  const glitch = Number(controls.glitch.value);

  offCtx.clearRect(0, 0, offscreen.width, offscreen.height);
  offCtx.drawImage(state.image, 0, 0, offscreen.width, offscreen.height);

  const strips = 32;
  for (let i = 0; i < strips; i += 1) {
    const y = (offscreen.height / strips) * i;
    const h = offscreen.height / strips;
    const shift = Math.sin(t * 2.3 + i * 0.75) * energy.mids * 60 * wave * sensitivity;
    ctx.drawImage(offscreen, 0, y, offscreen.width, h, shift, y, offscreen.width, h);
  }

  if (glitch > 0.02 && Math.random() < glitch * (0.15 + energy.highs * 0.5)) {
    const glitchY = Math.random() * canvas.height;
    const glitchH = 6 + Math.random() * 38;
    const channelShift = (Math.random() - 0.5) * 30 * glitch;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(canvas, 0, glitchY, canvas.width, glitchH, channelShift, glitchY, canvas.width, glitchH);
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.fillStyle = `rgba(0,0,0,${0.45 - amount * 0.28})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawDots(t, energy, sensitivity) {
  const dotBase = Number(controls.dotSize.value);
  const depth = Number(controls.depth.value);
  const wave = Number(controls.wave.value);
  const distort = Number(controls.distortion.value);
  const palette = controls.palette.value;

  const spacing = 18;
  const cols = Math.ceil(canvas.width / spacing);
  const rows = Math.ceil(canvas.height / spacing);

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const px = x * spacing;
      const py = y * spacing;

      const noise = Math.sin(x * 0.52 + t * 2.4) + Math.cos(y * 0.41 + t * 1.7);
      const waveOffset = Math.sin((px + py) * 0.008 + t * 4.2) * wave;
      const audioBump = energy.bass * 52 * sensitivity;
      const z = (noise + waveOffset) * depth + audioBump * 0.06;

      const dx = px + Math.sin(py * 0.03 + t * 3 + z) * distort * 16;
      const dy = py + Math.cos(px * 0.022 + t * 2 + z) * distort * 16;

      const size = Math.max(0.75, dotBase + z + energy.highs * sensitivity * 3);
      const shade = Math.min(1, 0.28 + energy.avg * 1.2 + z * 0.08);

      ctx.fillStyle = randomPaletteColor(palette, (x * 0.13 + y * 0.07 + t) * 0.1);
      ctx.globalAlpha = shade;
      ctx.beginPath();
      ctx.arc(dx, dy, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalAlpha = 1;
}

function frame() {
  state.frame += 1;
  const t = state.frame / 60;
  const sensitivity = Number(controls.sensitivity.value);
  const energy = getEnergy();

  ctx.fillStyle = 'rgba(3,7,15,0.45)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (state.image) {
    drawImageReactive(t, energy, sensitivity);
  }

  drawDots(t, energy, sensitivity);

  requestAnimationFrame(frame);
}

function fitCanvas() {
  const wrap = canvas.parentElement;
  const width = Math.min(wrap.clientWidth - 16, 1280);
  canvas.style.width = `${width}px`;
}

document.querySelector('#connectMic').addEventListener('click', connectMic);
document.querySelector('#captureTabAudio').addEventListener('click', captureTabAudio);

document.querySelector('#uploadAudio').addEventListener('click', () => {
  document.querySelector('#audioFile').click();
});

document.querySelector('#audioFile').addEventListener('change', (event) => {
  const [file] = event.target.files || [];
  if (file) connectAudioElement(file);
  event.target.value = '';
});

document.querySelector('#generateImage').addEventListener('click', generateImage);
document.querySelector('#uploadImage').addEventListener('click', () => {
  document.querySelector('#imageFile').click();
});

document.querySelector('#imageFile').addEventListener('change', (event) => {
  const [file] = event.target.files || [];
  if (!file) return;

  const image = new Image();
  image.onload = () => fitImageTo16x9(image);
  image.src = URL.createObjectURL(file);

  event.target.value = '';
});

document.querySelector('#clearImage').addEventListener('click', () => {
  state.image = null;
  setStatus('Image cleared. Dot field mode only.');
});

document.querySelector('#downloadFrame').addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = `visualizer-${Date.now()}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
});

document.querySelector('#toggleFullscreen').addEventListener('click', async () => {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
    setStatus('Entered fullscreen mode.');
  } else {
    await document.exitFullscreen();
    setStatus('Exited fullscreen mode.');
  }
});

window.addEventListener('resize', fitCanvas);
fitCanvas();
generateImage();
frame();
