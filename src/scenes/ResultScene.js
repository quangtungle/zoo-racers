import Phaser from 'phaser';

export default class ResultScene extends Phaser.Scene {
  constructor() {
    super('Result');
  }

  init(data) {
    this.playerAnimalId = data.playerAnimalId;
    this.finishOrder = data.finishOrder || [];
    this.playerPosition = data.playerPosition || null;
  }

  create() {
    const { width, height } = this.scale;

    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a2e);

    const playerWon = this.playerPosition === 1;
    const headline = playerWon ? 'WINNER!' : 'RACE OVER';

    const title = this.add.text(width / 2, height * 0.1, headline, {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: Math.min(width * 0.13, 72) + 'px',
      color: playerWon ? '#ffd54f' : '#ffffff',
      stroke: '#000000',
      strokeThickness: 6
    }).setOrigin(0.5);

    if (playerWon) {
      this.tweens.add({
        targets: title,
        scale: { from: 1, to: 1.08 },
        yoyo: true,
        repeat: -1,
        duration: 600,
        ease: 'Sine.easeInOut'
      });
    }

    const rowH = Math.min(height * 0.085, 56);
    const startY = height * 0.26;
    const rowW = Math.min(width * 0.78, 520);
    const x = width / 2;

    this.finishOrder.forEach((r, i) => {
      const pos = i + 1;
      const y = startY + i * rowH;

      const rowBg = this.add.rectangle(x, y, rowW, rowH * 0.92, r.color, r.isPlayer ? 0.85 : 0.55)
        .setStrokeStyle(r.isPlayer ? 4 : 2, 0xffffff);

      this.add.text(x - rowW * 0.42, y, `${pos}${this.suffix(pos)}`, {
        fontFamily: 'Arial Black, sans-serif',
        fontSize: rowH * 0.5 + 'px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3
      }).setOrigin(0, 0.5);

      this.add.text(x - rowW * 0.18, y, r.emoji, {
        fontSize: rowH * 0.7 + 'px'
      }).setOrigin(0.5);

      this.add.text(x - rowW * 0.05, y, r.name + (r.isPlayer ? '  (YOU)' : ''), {
        fontFamily: 'Arial Black, sans-serif',
        fontSize: rowH * 0.42 + 'px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2
      }).setOrigin(0, 0.5);
    });

    const btnY = height * 0.88;
    const makeButton = (cx, label, color, onClick) => {
      const btnW = Math.min(width * 0.36, 220);
      const btnH = Math.min(height * 0.08, 56);
      const btn = this.add.rectangle(cx, btnY, btnW, btnH, color, 0.95)
        .setStrokeStyle(3, 0xffffff)
        .setInteractive({ useHandCursor: true });
      this.add.text(cx, btnY, label, {
        fontFamily: 'Arial Black, sans-serif',
        fontSize: btnH * 0.42 + 'px',
        color: '#ffffff'
      }).setOrigin(0.5);
      btn.on('pointerdown', () => {
        this.tweens.add({
          targets: btn, scale: 0.94, duration: 80, yoyo: true,
          onComplete: onClick
        });
      });
    };

    makeButton(width * 0.3, 'RACE AGAIN', 0x4caf50, () => {
      this.scene.start('Race', { playerAnimalId: this.playerAnimalId });
    });
    makeButton(width * 0.7, 'PICK RACER', 0xf26d3b, () => {
      this.scene.start('Menu');
    });
  }

  suffix(n) {
    if (n === 1) return 'ST';
    if (n === 2) return 'ND';
    if (n === 3) return 'RD';
    return 'TH';
  }
}
