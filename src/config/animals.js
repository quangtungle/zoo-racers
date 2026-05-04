export const ANIMALS = [
  {
    id: 'lion',
    emoji: '🦁',
    name: 'Lion',
    color: 0xf2a93b,
    stats: { topSpeed: 280, accel: 220, handling: 1.0 },
    power: 'roar',
    powerLabel: 'Roar — stuns the racer ahead'
  },
  {
    id: 'tiger',
    emoji: '🐯',
    name: 'Tiger',
    color: 0xf26d3b,
    stats: { topSpeed: 270, accel: 290, handling: 1.05 },
    power: 'dash',
    powerLabel: 'Dash — speed boost'
  },
  {
    id: 'monkey',
    emoji: '🐵',
    name: 'Monkey',
    color: 0x8b5a2b,
    stats: { topSpeed: 255, accel: 240, handling: 1.4 },
    power: 'banana',
    powerLabel: 'Banana — drop a slip hazard'
  },
  {
    id: 'elephant',
    emoji: '🐘',
    name: 'Elephant',
    color: 0x9aa0a6,
    stats: { topSpeed: 320, accel: 160, handling: 0.8 },
    power: 'stomp',
    powerLabel: 'Stomp — shockwave slows nearby'
  },
  {
    id: 'snake',
    emoji: '🐍',
    name: 'Snake',
    color: 0x4caf50,
    stats: { topSpeed: 280, accel: 240, handling: 1.25 },
    power: 'venom',
    powerLabel: 'Venom — slow trail behind you'
  }
];

export function getAnimal(id) {
  return ANIMALS.find(a => a.id === id) || ANIMALS[0];
}
