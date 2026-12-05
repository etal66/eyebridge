const CLOSE_SCORE = 0.55;
const OPEN_SCORE = 0.30;
const MAX_FRAME_GAP_MS = 250;
const TRAIL_MS = 3000;
const eyes = [
  {blink: 'eyeBlinkLeft', iris: 473, corners: [362, 263], color: '#855925', trail: []},
  {blink: 'eyeBlinkRight', iris: 468, corners: [33, 133], color: '#315e7c', trail: []}
];
function relativePosition(landmarks, eye, width, height) {
  const iris = landmarks[eye.iris];
  const [a, b] = eye.corners.map(index => landmarks[index]);
  if (!iris || !a || !b || !width || !height) return;
  const axisX = (b.x - a.x) * width;
  const axisY = (b.y - a.y) * height;
  const spanSquared = axisX ** 2 + axisY ** 2;
  if (spanSquared < 100) return;
  const offsetX = (iris.x - (a.x + b.x) / 2) * width;
  const offsetY = (iris.y - (a.y + b.y) / 2) * height;
  const horizontal = -(offsetX * axisX + offsetY * axisY) / spanSquared;
  const vertical = (offsetY * axisX - offsetX * axisY) / spanSquared;
  if (!Number.isFinite(horizontal) || !Number.isFinite(vertical)) return;
  if (Math.abs(horizontal) > 0.6 || Math.abs(vertical) > 0.4) return;
  return {x: horizontal, y: vertical};
}

function pauseTracking(eyes) {
  for (const eye of eyes) eye.last = undefined;
}

function trackEyes(eyes, result, now, width, height) {
  const [landmarks] = result.faceLandmarks;
  const scores = result.faceBlendshapes[0]?.categories;
  if (!landmarks || !scores) {
    pauseTracking(eyes);
    return 'face-missing';
  }
  for (const eye of eyes) {
    const blink = scores.find(item => item.categoryName === eye.blink)?.score;
    if (blink === undefined || blink >= CLOSE_SCORE) eye.closed = true;
    else if (blink <= OPEN_SCORE || eye.closed === undefined) eye.closed = false;
    const position = eye.closed ? undefined : relativePosition(landmarks, eye, width, height);
    if (!position) {
      eye.last = undefined;
      continue;
    }
    const previous = eye.last;
    const connected = previous !== undefined && now - previous.time <= MAX_FRAME_GAP_MS;
    // Smooth adjacent readings slightly while keeping each new segment independent.
    const sample = connected ? {
      x: previous.x * 0.25 + position.x * 0.75,
      y: previous.y * 0.25 + position.y * 0.75
    } : position;
    eye.last = {...sample, time: now, connected};
    eye.trail.push(eye.last);
  }
  return eyes.some(eye => eye.last) ? 'tracking' : 'eyes-missing';
}

globalThis.IrisSession = class IrisSession {
  eyes = eyes.map(eye => ({...eye, trail: []}));

  sample(result, now, width, height) {
    const state = trackEyes(this.eyes, result, now, width, height);
    for (const eye of this.eyes) {
      while (eye.trail.length && now - eye.trail[0].time > TRAIL_MS) eye.trail.shift();
    }
    return {state, now, eyes: this.eyes.map(({trail, last}) => ({trail, last}))};
  }
};
