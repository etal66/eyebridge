/* Classic worker so MediaPipe's WebAssembly loader can use importScripts. */
importScripts('./iris-session.js');
let reader;
let cameraTrack;
let stopped = false;
let canReport = true;

self.onmessage = async ({data}) => {
  if (data.type === 'next-snapshot') {
    canReport = true;
    return;
  }
  if (data.type === 'stop') {
    stopped = true;
    cameraTrack?.stop();
    await reader?.cancel().catch(() => {});
    self.close();
    return;
  }

  let detector;
  try {
    cameraTrack = data.track;
    const frames = data.frames ?? new MediaStreamTrackProcessor({track: cameraTrack, maxBufferSize: 1}).readable;
    reader = frames.getReader();
    const {FilesetResolver, FaceLandmarker} = await import('../blink/vendor/vision_bundle.mjs');
    const files = await FilesetResolver.forVisionTasks(new URL('../blink/vendor/wasm', self.location.href).href);
    detector = await FaceLandmarker.createFromOptions(files, {
      baseOptions: {modelAssetPath: new URL('../blink/vendor/face_landmarker.task', self.location.href).href},
      runningMode: 'VIDEO',
      numFaces: 1,
      outputFaceBlendshapes: true,
    });
    const session = new IrisSession();
    let lastTime = -Infinity;
    while (!stopped) {
      const {done, value: frame} = await reader.read();
      if (done) {
        if (!stopped) self.postMessage({type: 'ended'});
        break;
      }
      let bitmap;
      try {
        const now = frame.timestamp / 1000;
        if (now <= lastTime) continue;
        lastTime = now;
        bitmap = await createImageBitmap(frame);
        const stats = session.sample(detector.detectForVideo(bitmap, now), now, bitmap.width, bitmap.height);
        if (canReport) {
          canReport = false;
          self.postMessage({type: 'frame', stats});
        }
      } finally {
        bitmap?.close();
        frame.close();
      }
    }
  } catch (error) {
    if (!stopped) self.postMessage({type: 'error', message: error.message});
  } finally {
    detector?.close();
    cameraTrack?.stop();
    if (reader) {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  }
};

