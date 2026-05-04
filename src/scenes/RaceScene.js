import Phaser from 'phaser';
import { TRACK, generateWaypoints, isOnTrack, getStartPositions } from '../track.js';
import { ANIMALS, getAnimal } from '../config/animals.js';
import Racer from '../entities/Racer.js';

export default class RaceScene extends Phaser.Scene {
  constructor() {
    super('Race');
  }

  init(data) {
    this.playerAnimalId = data.playerAnimalId || 'lion';
  }

  create() {
    this.physics.world.setBounds(0, 0, TRACK.worldW, TRACK.worldH);
    this.cameras.main.setBounds(0, 0, TRACK.worldW, TRACK.worldH);
    this.cameras.main.setZoom(this.computeZoom());

    this.waypoints = generateWaypoints();
    this.drawTrack();

    this.createRacers();
    this.hazards = this.add.group();
    this.powerUpBoxes = [];

    this.controls = { left: false, right: false };
    this.createHUD();
    this.createControls();

    this.raceActive = false;
    this.finishOrder = [];

    this.startCountdown();
  }

  computeZoom() {
    const { width, height } = this.scale;
    const zoomX = width / (TRACK.rx * 2.4);
    const zoomY = height / (TRACK.ry * 2.6);
    return Math.min(zoomX, zoomY, 1.0);
  }

  drawTrack() {
    const g = this.add.graphics();
    g.setDepth(0);

    g.fillStyle(0x3b7a2a, 1);
    g.fillRect(0, 0, TRACK.worldW, TRACK.worldH);

    g.fillStyle(0x4a4a4a, 1);
    g.fillEllipse(TRACK.cx, TRACK.cy, TRACK.rx * 2, TRACK.ry * 2);

    g.fillStyle(0x3b7a2a, 1);
    g.fillEllipse(TRACK.cx, TRACK.cy, (TRACK.rx - TRACK.width) * 2, (TRACK.ry - TRACK.width) * 2);

    g.lineStyle(4, 0x222222, 0.6);
    g.strokeEllipse(TRACK.cx, TRACK.cy, TRACK.rx * 2, TRACK.ry * 2);
    g.strokeEllipse(TRACK.cx, TRACK.cy, (TRACK.rx - TRACK.width) * 2, (TRACK.ry - TRACK.width) * 2);

    g.lineStyle(3, 0xffd54f, 0.5);
    const segs = 60;
    const midRX = TRACK.rx - TRACK.width / 2;
    const midRY = TRACK.ry - TRACK.width / 2;
    for (let i = 0; i < segs; i += 2) {
      const a1 = (i / segs) * Math.PI * 2;
      const a2 = ((i + 1) / segs) * Math.PI * 2;
      g.beginPath();
      g.moveTo(TRACK.cx + Math.cos(a1) * midRX, TRACK.cy + Math.sin(a1) * midRY);
      g.lineTo(TRACK.cx + Math.cos(a2) * midRX, TRACK.cy + Math.sin(a2) * midRY);
      g.strokePath();
    }

    const sx1 = TRACK.cx + TRACK.rx - TRACK.width;
    const sx2 = TRACK.cx + TRACK.rx;
    const sy = TRACK.cy;
    const numChecks = 9;
    const checkW = (sx2 - sx1) / numChecks;
    const checkH = 12;
    for (let i = 0; i < numChecks; i++) {
      for (let row = 0; row < 2; row++) {
        const isWhite = (i + row) % 2 === 0;
        g.fillStyle(isWhite ? 0xffffff : 0x222222, 1);
        g.fillRect(sx1 + i * checkW, sy - checkH + row * checkH, checkW, checkH);
      }
    }
  }

  createRacers() {
    const playerAnimal = getAnimal(this.playerAnimalId);
    const aiPool = ANIMALS.filter(a => a.id !== this.playerAnimalId);
    Phaser.Utils.Array.Shuffle(aiPool);
    const order = [playerAnimal, ...aiPool];
    const positions = getStartPositions(order.length);

    this.racers = [];
    this.racerGroup = this.physics.add.group();

    order.forEach((animal, i) => {
      const pos = positions[i];
      const isPlayer = animal.id === this.playerAnimalId;
      const racer = new Racer(this, animal, pos.x, pos.y, pos.heading, isPlayer);
      this.racers.push(racer);
      this.racerGroup.add(racer.sprite);
      if (isPlayer) {
        this.player = racer;
        this.cameras.main.startFollow(racer.sprite, true, 0.1, 0.1);
      }
    });

    this.physics.add.collider(this.racerGroup, this.racerGroup, (s1, s2) => {
      this.handleRacerCollision(s1, s2);
    });
  }

  handleRacerCollision(s1, s2) {
    const r1 = s1.getData('racer');
    const r2 = s2.getData('racer');
    if (!r1 || !r2) return;

    const dx = r1.x - r2.x;
    const dy = r1.y - r2.y;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const nx = dx / len;
    const ny = dy / len;

    const h1x = Math.cos(r1.heading);
    const h1y = Math.sin(r1.heading);
    const dot1 = h1x * (-nx) + h1y * (-ny);
    if (dot1 > 0) {
      const refX = h1x - 1.4 * dot1 * (-nx);
      const refY = h1y - 1.4 * dot1 * (-ny);
      r1.heading = Math.atan2(refY, refX);
      r1.speed *= (1 - 0.3 * dot1);
    }

    const h2x = Math.cos(r2.heading);
    const h2y = Math.sin(r2.heading);
    const dot2 = h2x * nx + h2y * ny;
    if (dot2 > 0) {
      const refX = h2x - 1.4 * dot2 * nx;
      const refY = h2y - 1.4 * dot2 * ny;
      r2.heading = Math.atan2(refY, refX);
      r2.speed *= (1 - 0.3 * dot2);
    }
  }

  checkWalls(r) {
    const dx = r.x - TRACK.cx;
    const dy = r.y - TRACK.cy;

    const outerDistSq = (dx / TRACK.rx) ** 2 + (dy / TRACK.ry) ** 2;
    if (outerDistSq > 1) {
      const f = 1 / Math.sqrt(outerDistSq);
      r.sprite.x = TRACK.cx + dx * f;
      r.sprite.y = TRACK.cy + dy * f;

      const nrx = dx / (TRACK.rx * TRACK.rx);
      const nry = dy / (TRACK.ry * TRACK.ry);
      const nl = Math.sqrt(nrx * nrx + nry * nry) || 1;
      const nx = nrx / nl;
      const ny = nry / nl;

      const hdx = Math.cos(r.heading);
      const hdy = Math.sin(r.heading);
      const dot = hdx * nx + hdy * ny;
      if (dot > 0) {
        const refDx = hdx - 1.6 * dot * nx;
        const refDy = hdy - 1.6 * dot * ny;
        r.heading = Math.atan2(refDy, refDx);
        r.speed *= 0.65;
      }
    }

    const innerRX = TRACK.rx - TRACK.width;
    const innerRY = TRACK.ry - TRACK.width;
    const innerDistSq = (dx / innerRX) ** 2 + (dy / innerRY) ** 2;
    if (innerDistSq < 1) {
      const f = 1 / Math.sqrt(innerDistSq);
      r.sprite.x = TRACK.cx + dx * f;
      r.sprite.y = TRACK.cy + dy * f;

      const nrx = dx / (innerRX * innerRX);
      const nry = dy / (innerRY * innerRY);
      const nl = Math.sqrt(nrx * nrx + nry * nry) || 1;
      const nx = nrx / nl;
      const ny = nry / nl;

      const hdx = Math.cos(r.heading);
      const hdy = Math.sin(r.heading);
      const dot = hdx * nx + hdy * ny;
      if (dot < 0) {
        const refDx = hdx - 1.6 * dot * nx;
        const refDy = hdy - 1.6 * dot * ny;
        r.heading = Math.atan2(refDy, refDx);
        r.speed *= 0.65;
      }
    }
  }

  createPowerUpBoxes() {
    this.powerUpBoxes = [];
    const numBoxes = 6;
    const ringRX = TRACK.rx - TRACK.width / 2;
    const ringRY = TRACK.ry - TRACK.width / 2;
    for (let i = 0; i < numBoxes; i++) {
      const theta = (i / numBoxes) * Math.PI * 2 + Math.PI / numBoxes;
      const x = TRACK.cx + Math.cos(theta) * ringRX;
      const y = TRACK.cy + Math.sin(theta) * ringRY;
      this.spawnPowerUpBox(x, y);
    }
  }

  spawnPowerUpBox(x, y) {
    const box = this.add.container(x, y);
    const bg = this.add.rectangle(0, 0, 38, 38, 0xffd54f, 1).setStrokeStyle(3, 0xffffff);
    const q = this.add.text(0, 0, '?', {
      fontSize: '26px',
      fontStyle: 'bold',
      color: '#7a4f00'
    }).setOrigin(0.5);
    box.add([bg, q]);
    this.physics.add.existing(box);
    box.body.setCircle(20, -20, -20);
    box.body.setImmovable(true);
    box.setDepth(1);
    box.setData('active', true);

    this.tweens.add({
      targets: bg,
      angle: 360,
      duration: 3000,
      repeat: -1,
      ease: 'Linear'
    });

    this.powerUpBoxes.push(box);

    this.physics.add.overlap(this.racerGroup, box, (racerSprite) => {
      if (!box.getData('active')) return;
      const racer = racerSprite.getData('racer');
      if (racer.hasPower || racer.finishedAt) return;
      racer.hasPower = true;
      if (!racer.isPlayer) {
        racer.aiUseAt = this.time.now + Phaser.Math.Between(800, 2400);
      }
      box.setData('active', false);
      box.setVisible(false);
      this.time.delayedCall(4000, () => {
        box.setVisible(true);
        box.setData('active', true);
      });
    });
  }

  createHUD() {
    const w = this.scale.width;
    const h = this.scale.height;

    this.lapText = this.add.text(16, 14, 'LAP 1/3', {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '22px',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 4
    }).setScrollFactor(0).setDepth(100);

    this.posText = this.add.text(w - 16, 14, '1ST', {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '34px',
      color: '#ffd54f',
      stroke: '#000000',
      strokeThickness: 5
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

    this.countdownText = this.add.text(w / 2, h / 2, '', {
      fontFamily: 'Arial Black, sans-serif',
      fontSize: '120px',
      color: '#ffd54f',
      stroke: '#000000',
      strokeThickness: 8
    }).setOrigin(0.5).setScrollFactor(0).setDepth(150);
  }

  createControls() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({ A: 'A', D: 'D', SPACE: 'SPACE' });

    const w = this.scale.width;
    const h = this.scale.height;
    const btnSize = Math.min(w, h) * 0.13;
    const margin = btnSize * 0.6;

    const makePad = (cx, cy, label) => {
      const c = this.add.circle(cx, cy, btnSize, 0xffffff, 0.18)
        .setStrokeStyle(3, 0xffffff, 0.55)
        .setScrollFactor(0).setDepth(100).setInteractive();
      this.add.text(cx, cy, label, {
        fontSize: btnSize * 0.7 + 'px',
        color: '#ffffff'
      }).setOrigin(0.5).setScrollFactor(0).setDepth(101);
      return c;
    };

    const lx = margin + btnSize;
    const ly = h - margin - btnSize;
    const rx = w - margin - btnSize;
    const ry = h - margin - btnSize;

    const leftBtn = makePad(lx, ly, '◀');
    const rightBtn = makePad(rx, ry, '▶');

    leftBtn.on('pointerdown', () => { this.controls.left = true; });
    leftBtn.on('pointerup',   () => { this.controls.left = false; });
    leftBtn.on('pointerout',  () => { this.controls.left = false; });
    leftBtn.on('pointerupoutside', () => { this.controls.left = false; });
    rightBtn.on('pointerdown', () => { this.controls.right = true; });
    rightBtn.on('pointerup',   () => { this.controls.right = false; });
    rightBtn.on('pointerout',  () => { this.controls.right = false; });
    rightBtn.on('pointerupoutside', () => { this.controls.right = false; });

    const px = w / 2;
    const py = h - margin - btnSize * 0.7;
    this.powerBtn = this.add.circle(px, py, btnSize * 0.85, 0x666666, 0.4)
      .setStrokeStyle(3, 0xffffff, 0.7)
      .setScrollFactor(0).setDepth(100).setInteractive();
    this.powerEmoji = this.add.text(px, py, '?', {
      fontSize: btnSize * 0.75 + 'px',
      color: '#ffffff'
    }).setOrigin(0.5).setScrollFactor(0).setDepth(101);

    this.powerBtn.on('pointerdown', () => this.firePower(this.player));

    this.powerBtn.setVisible(false);
    this.powerEmoji.setVisible(false);
  }

  startCountdown() {
    let n = 3;
    const tick = () => {
      if (n > 0) {
        this.countdownText.setText(String(n));
        this.countdownText.setAlpha(1).setScale(0.5);
        this.tweens.add({
          targets: this.countdownText,
          scale: 1.6,
          alpha: 0,
          duration: 900,
          ease: 'Quad.easeOut'
        });
        n--;
        this.time.delayedCall(900, tick);
      } else {
        this.countdownText.setText('GO!').setAlpha(1).setScale(0.5);
        this.tweens.add({
          targets: this.countdownText,
          scale: 2.2,
          alpha: 0,
          duration: 700,
          ease: 'Quad.easeOut',
          onComplete: () => this.countdownText.setVisible(false)
        });
        this.raceActive = true;
      }
    };
    tick();
  }

  firePower(racer) {
    if (!racer || !racer.hasPower || racer.finishedAt) return;
    racer.hasPower = false;
    switch (racer.animal.power) {
      case 'banana':  this.dropBanana(racer); break;
      case 'venom':   this.startVenomTrail(racer); break;
      case 'stomp':   this.doStomp(racer); break;
      case 'roar':    this.doRoar(racer); break;
      case 'dash':    racer.applyBoost(1800); this.dashEffect(racer); break;
    }
  }

  dropBanana(racer) {
    const dx = -Math.cos(racer.heading) * 36;
    const dy = -Math.sin(racer.heading) * 36;
    const banana = this.add.text(racer.x + dx, racer.y + dy, '🍌', {
      fontSize: '28px'
    }).setOrigin(0.5).setDepth(1);
    this.physics.add.existing(banana);
    banana.body.setCircle(14, -14, -14);
    banana.body.setImmovable(true);
    this.hazards.add(banana);

    const overlap = this.physics.add.overlap(this.racerGroup, banana, (rs, b) => {
      if (!b.active) return;
      const r = rs.getData('racer');
      r.applySlow(1500);
      r.heading += Phaser.Math.FloatBetween(-0.5, 0.5);
      this.physics.world.removeCollider(overlap);
      b.destroy();
    });

    this.time.delayedCall(15000, () => banana.active && banana.destroy());
  }

  startVenomTrail(racer) {
    const interval = 90;
    const totalDuration = 2200;
    this.time.addEvent({
      delay: interval,
      repeat: Math.floor(totalDuration / interval),
      callback: () => {
        if (racer.finishedAt) return;
        const dx = -Math.cos(racer.heading) * 22;
        const dy = -Math.sin(racer.heading) * 22;
        const dot = this.add.circle(racer.x + dx, racer.y + dy, 14, 0x6cdc6c, 0.85).setDepth(1);
        this.physics.add.existing(dot);
        dot.body.setCircle(14, -14, -14);
        dot.body.setImmovable(true);
        this.hazards.add(dot);

        const ov = this.physics.add.overlap(this.racerGroup, dot, (rs, d) => {
          if (!d.active) return;
          const r = rs.getData('racer');
          if (r === racer) return;
          r.applySlow(1200);
          this.physics.world.removeCollider(ov);
          d.destroy();
        });

        this.time.delayedCall(7000, () => {
          if (!dot.active) return;
          this.tweens.add({
            targets: dot,
            alpha: 0,
            duration: 500,
            onComplete: () => dot.active && dot.destroy()
          });
        });
      }
    });
  }

  doStomp(racer) {
    const ring = this.add.circle(racer.x, racer.y, 30, 0xffaa66, 0.45).setDepth(2);
    this.tweens.add({
      targets: ring,
      scale: 7,
      alpha: 0,
      duration: 600,
      onComplete: () => ring.destroy()
    });
    const radius = 220;
    this.racers.forEach(r => {
      if (r === racer) return;
      const d = Phaser.Math.Distance.Between(racer.x, racer.y, r.x, r.y);
      if (d < radius) r.applySlow(1500);
    });
  }

  doRoar(racer) {
    const target = [...this.racers]
      .filter(r => r !== racer && !r.finishedAt && r.progress > racer.progress)
      .sort((a, b) => a.progress - b.progress)[0];

    const roar = this.add.text(racer.x, racer.y - 30, 'ROAR!', {
      fontFamily: 'Arial Black',
      fontSize: '22px',
      color: '#ff5555',
      stroke: '#000000',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(5);
    this.tweens.add({
      targets: roar,
      alpha: 0,
      y: roar.y - 40,
      duration: 800,
      onComplete: () => roar.destroy()
    });

    if (target) {
      target.applyStun(1100);
      const line = this.add.graphics().setDepth(4);
      line.lineStyle(3, 0xff5555, 0.7);
      line.lineBetween(racer.x, racer.y, target.x, target.y);
      this.tweens.add({
        targets: line,
        alpha: 0,
        duration: 500,
        onComplete: () => line.destroy()
      });
    }
  }

  dashEffect(racer) {
    const burst = this.add.text(racer.x, racer.y, '💨', { fontSize: '36px' })
      .setOrigin(0.5).setDepth(4);
    this.tweens.add({
      targets: burst,
      alpha: 0,
      scale: 1.6,
      duration: 600,
      onComplete: () => burst.destroy()
    });
  }

  showPlayerFinished() {
    const w = this.scale.width;
    const h = this.scale.height;
    const banner = this.add.text(w / 2, h / 2,
      `FINISHED!\n${this.player.finishPosition}${this.suffixOf(this.player.finishPosition)} place`,
      {
        fontFamily: 'Arial Black',
        fontSize: '44px',
        color: '#ffd54f',
        stroke: '#000000',
        strokeThickness: 6,
        align: 'center'
      }
    ).setOrigin(0.5).setScrollFactor(0).setDepth(150);
    this.time.delayedCall(2400, () => banner.destroy());
  }

  suffixOf(n) {
    if (n === 1) return 'ST';
    if (n === 2) return 'ND';
    if (n === 3) return 'RD';
    return 'TH';
  }

  endRace() {
    this.racers.forEach(r => {
      if (!r.finishedAt) {
        r.finishedAt = this.time.now;
        r.finishPosition = this.finishOrder.length + 1;
        this.finishOrder.push(r);
      }
    });
    this.scene.start('Result', {
      playerAnimalId: this.playerAnimalId,
      playerPosition: this.player.finishPosition,
      finishOrder: this.finishOrder.map(r => ({
        name: r.animal.name,
        emoji: r.animal.emoji,
        isPlayer: r.isPlayer,
        color: r.animal.color
      }))
    });
  }

  updateHUD() {
    if (!this.player) return;

    const displayLap = Math.min(this.player.lap + 1, TRACK.laps);
    this.lapText.setText(`LAP ${displayLap}/${TRACK.laps}`);

    const sorted = [...this.racers].sort((a, b) => {
      if (a.finishedAt && b.finishedAt) return a.finishedAt - b.finishedAt;
      if (a.finishedAt) return -1;
      if (b.finishedAt) return 1;
      return b.progress - a.progress;
    });
    const playerPos = sorted.indexOf(this.player) + 1;
    this.posText.setText(`${playerPos}${this.suffixOf(playerPos)}`);

    if (this.player.hasPower) {
      this.powerEmoji.setText(this.player.animal.emoji);
      this.powerBtn.setFillStyle(0xff6b6b, 0.85);
    } else {
      this.powerEmoji.setText('?');
      this.powerBtn.setFillStyle(0x666666, 0.35);
    }
  }

  update(time, delta) {
    if (this.player && !this.player.finishedAt && this.raceActive) {
      let dir = 0;
      if (this.controls.left || this.cursors.left.isDown || this.keys.A.isDown) dir -= 1;
      if (this.controls.right || this.cursors.right.isDown || this.keys.D.isDown) dir += 1;
      if (dir !== 0) this.player.steer(dir, delta);
      if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) {
        this.firePower(this.player);
      }
    }

    this.racers.forEach(r => {
      if (r.isPlayer || r.finishedAt) return;
      if (this.raceActive) {
        const targetIdx = (r.lastWP + 1) % this.waypoints.length;
        const wp = this.waypoints[targetIdx];
        const dxC = TRACK.cx - wp.x;
        const dyC = TRACK.cy - wp.y;
        const distC = Math.sqrt(dxC * dxC + dyC * dyC) || 1;
        const inwardX = dxC / distC;
        const inwardY = dyC / distC;
        const tx = wp.x + inwardX * r.aiTargetOffset;
        const ty = wp.y + inwardY * r.aiTargetOffset;
        const desiredAngle = Math.atan2(ty - r.y, tx - r.x);
        const diff = Phaser.Math.Angle.Wrap(desiredAngle - r.heading);
        const steerAmount = Phaser.Math.Clamp(diff * 1.6, -1, 1);
        r.steer(steerAmount, delta);

        if (r.hasPower && this.time.now >= r.aiUseAt) {
          this.firePower(r);
        }
      }
    });

    this.racers.forEach(r => this.checkWalls(r));

    this.racers.forEach(r => {
      const onTrack = isOnTrack(r.x, r.y);
      r.update(delta, this.raceActive, onTrack);
    });

    this.racers.forEach(r => {
      const nextIdx = (r.lastWP + 1) % this.waypoints.length;
      const wp = this.waypoints[nextIdx];
      const d = Phaser.Math.Distance.Between(r.x, r.y, wp.x, wp.y);
      if (!r.finishedAt && d < 100) {
        r.lastWP = nextIdx;
        if (nextIdx === 0) {
          r.lap++;
          if (r.lap >= TRACK.laps) {
            r.finishedAt = this.time.now;
            r.finishPosition = this.finishOrder.length + 1;
            this.finishOrder.push(r);
            if (r.isPlayer) {
              this.showPlayerFinished();
              this.time.delayedCall(2800, () => this.endRace());
            }
          }
        }
      }
      r.progress = r.lap * 1000 + r.lastWP * 10 + Math.max(0, 1 - d / 100);
    });

    this.updateHUD();
  }
}
