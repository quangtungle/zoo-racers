export const TRACK = {
  worldW: 1600,
  worldH: 1200,
  cx: 800,
  cy: 600,
  rx: 650,
  ry: 430,
  width: 180,
  laps: 3,
  numWaypoints: 24
};

export function generateWaypoints() {
  const wps = [];
  const ringRX = TRACK.rx - TRACK.width / 2;
  const ringRY = TRACK.ry - TRACK.width / 2;
  for (let i = 0; i < TRACK.numWaypoints; i++) {
    const theta = -i * (Math.PI * 2 / TRACK.numWaypoints);
    wps.push({
      x: TRACK.cx + Math.cos(theta) * ringRX,
      y: TRACK.cy + Math.sin(theta) * ringRY,
      theta
    });
  }
  return wps;
}

export function isOnTrack(x, y) {
  const dxO = (x - TRACK.cx) / TRACK.rx;
  const dyO = (y - TRACK.cy) / TRACK.ry;
  if (dxO * dxO + dyO * dyO > 1) return false;
  const innerRX = TRACK.rx - TRACK.width;
  const innerRY = TRACK.ry - TRACK.width;
  const dxI = (x - TRACK.cx) / innerRX;
  const dyI = (y - TRACK.cy) / innerRY;
  if (dxI * dxI + dyI * dyI < 1) return false;
  return true;
}

export function getStartPositions(count) {
  const baseX = TRACK.cx + TRACK.rx - TRACK.width / 2;
  const baseY = TRACK.cy + 40;
  const positions = [];
  for (let i = 0; i < count; i++) {
    const row = i % 2;
    const col = Math.floor(i / 2);
    positions.push({
      x: baseX + (row === 0 ? -28 : 28),
      y: baseY + col * 50,
      heading: -Math.PI / 2
    });
  }
  return positions;
}
