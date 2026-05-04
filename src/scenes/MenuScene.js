import Phaser from 'phaser';
import { ANIMALS } from '../config/animals.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    const { width, height } = this.scale;

    this.add.rectangle(width / 2, height / 2, width, height, 0x1a1a2e);

    const title = this.add.text(width / 2, height * 0.12, 'ZOO RACERS', {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: Math.min(width * 0.13, 72) + 'px',
      color: '#ffd54f',
      stroke: '#7a4f00',
      strokeThickness: 6
    }).setOrigin(0.5);

    this.tweens.add({
      targets: title,
      scale: { from: 1, to: 1.04 },
      yoyo: true,
      repeat: -1,
      duration: 800,
      ease: 'Sine.easeInOut'
    });

    this.add.text(width / 2, height * 0.22, 'Pick your racer', {
      fontFamily: 'Arial, sans-serif',
      fontSize: Math.min(width * 0.045, 22) + 'px',
      color: '#ffffff'
    }).setOrigin(0.5);

    const isLandscape = width > height;
    const cardW = isLandscape
      ? Math.min(width / 6.2, 130)
      : Math.min(width / 3.4, 130);
    const cardH = cardW * 1.45;

    const cols = isLandscape ? 5 : 3;
    const rows = Math.ceil(ANIMALS.length / cols);
    const spacingX = cardW * 1.15;
    const spacingY = cardH * 1.2;
    const startX = width / 2 - (spacingX * (cols - 1)) / 2;
    const startY = height * 0.5 - (spacingY * (rows - 1)) / 2;

    const infoText = this.add.text(width / 2, height * 0.82, '', {
      fontFamily: 'Arial, sans-serif',
      fontSize: Math.min(width * 0.038, 18) + 'px',
      color: '#ffd54f',
      align: 'center',
      wordWrap: { width: width * 0.9 }
    }).setOrigin(0.5);

    ANIMALS.forEach((animal, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = startX + col * spacingX;
      const y = startY + row * spacingY;

      const card = this.add.rectangle(x, y, cardW, cardH, animal.color, 0.9)
        .setStrokeStyle(3, 0xffffff)
        .setInteractive({ useHandCursor: true });

      const emoji = this.add.text(x, y - cardH * 0.18, animal.emoji, {
        fontSize: cardW * 0.55 + 'px'
      }).setOrigin(0.5);

      this.add.text(x, y + cardH * 0.32, animal.name, {
        fontFamily: 'Arial Black, sans-serif',
        fontSize: cardW * 0.16 + 'px',
        color: '#ffffff'
      }).setOrigin(0.5);

      card.on('pointerover', () => {
        card.setScale(1.06);
        infoText.setText(animal.powerLabel);
      });
      card.on('pointerout', () => {
        card.setScale(1);
      });
      card.on('pointerdown', () => {
        infoText.setText(animal.powerLabel);
        this.tweens.add({
          targets: [card, emoji],
          scale: 1.15,
          duration: 120,
          yoyo: true,
          onComplete: () => {
            this.scene.start('Race', { playerAnimalId: animal.id });
          }
        });
      });
    });

    this.add.text(width / 2, height * 0.92, 'Hold left / right to steer · Tap power to use', {
      fontFamily: 'Arial, sans-serif',
      fontSize: Math.min(width * 0.032, 14) + 'px',
      color: '#888899'
    }).setOrigin(0.5);

    this.scale.on('resize', () => {
      this.scene.restart();
    });
  }
}
