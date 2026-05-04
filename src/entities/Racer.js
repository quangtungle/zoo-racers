import Phaser from 'phaser';

export default class Racer {
  constructor(scene, animal, x, y, heading, isPlayer) {
    this.scene = scene;
    this.animal = animal;
    this.isPlayer = isPlayer;

    const texKey = `kart_${animal.id}`;
    if (!scene.textures.exists(texKey)) {
      const g = scene.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(0x000000, 0.25);
      g.fillCircle(26, 28, 22);
      g.fillStyle(animal.color, 1);
      g.fillCircle(26, 26, 22);
      g.lineStyle(3, 0xffffff, 1);
      g.strokeCircle(26, 26, 22);
      g.fillStyle(0xffffff, 1);
      g.fillTriangle(46, 26, 34, 18, 34, 34);
      g.generateTexture(texKey, 52, 52);
      g.destroy();
    }

    this.sprite = scene.physics.add.image(x, y, texKey);
    this.sprite.setCircle(22, 4, 4);
    this.sprite.setDamping(true);
    this.sprite.setDrag(0.0001);
    this.sprite.setBounce(0.4);
    this.sprite.setMass(animal.id === 'elephant' ? 2.2 : 1);
    this.sprite.setData('racer', this);
    this.sprite.setDepth(2);

    this.emoji = scene.add.text(x, y, animal.emoji, {
      fontSize: '24px'
    }).setOrigin(0.5).setDepth(3);

    this.heading = heading;
    this.speed = 0;
    this.lap = 0;
    this.lastWP = 0;
    this.progress = 0;
    this.finishedAt = null;
    this.finishPosition = null;

    this.hasPower = false;
    this.aiUseAt = 0;
    this.aiTargetOffset = isPlayer ? 0 : Phaser.Math.Between(-35, 35);
    this.aiSkill = isPlayer ? 1 : Phaser.Math.FloatBetween(0.85, 1.05);

    this.slowUntil = 0;
    this.stunUntil = 0;
    this.boostUntil = 0;
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }

  applySlow(ms) {
    this.slowUntil = Math.max(this.slowUntil, this.scene.time.now + ms);
  }
  applyStun(ms) {
    this.stunUntil = Math.max(this.stunUntil, this.scene.time.now + ms);
  }
  applyBoost(ms) {
    this.boostUntil = Math.max(this.boostUntil, this.scene.time.now + ms);
  }

  steer(dir, dt) {
    const handling = this.animal.stats.handling * this.aiSkill;
    this.heading += dir * 0.0042 * dt * handling;
  }

  update(dt, raceActive, onTrack) {
    const now = this.scene.time.now;
    const stunned = now < this.stunUntil;
    const slowed = now < this.slowUntil;
    const boosted = now < this.boostUntil;

    let topSpeed = this.animal.stats.topSpeed;
    let accel = this.animal.stats.accel;

    if (boosted) topSpeed *= 1.6;
    if (slowed) topSpeed *= 0.45;
    if (!onTrack) topSpeed *= 0.55;

    if (stunned) {
      this.speed = Math.max(0, this.speed - accel * 4 * dt / 1000);
    } else if (this.finishedAt) {
      this.speed = Math.max(0, this.speed - accel * 1.5 * dt / 1000);
    } else if (raceActive) {
      if (this.speed > topSpeed) {
        this.speed = Math.max(topSpeed, this.speed - accel * 1.8 * dt / 1000);
      } else {
        this.speed = Math.min(this.speed + accel * dt / 1000, topSpeed);
      }
    } else {
      this.speed = 0;
    }

    const vx = Math.cos(this.heading) * this.speed;
    const vy = Math.sin(this.heading) * this.speed;
    this.sprite.body.setVelocity(vx, vy);
    this.sprite.rotation = this.heading;

    this.emoji.x = this.sprite.x;
    this.emoji.y = this.sprite.y;

    if (stunned) this.sprite.setTint(0xff5555);
    else if (slowed) this.sprite.setTint(0xb088ff);
    else if (boosted) this.sprite.setTint(0xffee66);
    else this.sprite.clearTint();
  }

  destroy() {
    this.sprite.destroy();
    this.emoji.destroy();
  }
}
