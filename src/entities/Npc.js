/**
 * Nicht-Spieler-Figur mit Kollision, kleinem Leerlauf-Wippen und Dialogverknüpfung.
 */
export class Npc {
  constructor(scene, data, staticGroup) {
    this.scene = scene;
    this.data = data;
    this.id = data.id;
    this.name = data.name;
    this.x = data.x;
    this.y = data.y;

    this.shadow = scene.add.image(this.x, this.y - 2, 'soft-shadow').setDisplaySize(76, 22).setDepth(this.y - 1);
    this.sprite = scene.add.image(this.x, this.y, data.texture).setOrigin(0.5, 1).setDepth(this.y);
    this.facing = data.facing || 'left';
    this.displayHeight = this.sprite.displayHeight;

    const zone = scene.add.zone(this.x, this.y - 10, 40, 20);
    staticGroup.add(zone);

    this.sprite.setInteractive({ useHandCursor: true, pixelPerfect: false });

    scene.tweens.add({
      targets: this.sprite,
      scaleY: { from: 1, to: 1.015 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
  }

  /** Dreht die Figur zur Spielfigur (Grafik schaut von Natur aus nach links) */
  lookAt(x) {
    const wantLeft = x < this.x;
    this.sprite.setFlipX(this.facing === 'left' ? !wantLeft : wantLeft);
  }

  getDialogueId(SaveManager) {
    const fin = this.data.dialogueFinal;
    if (fin && SaveManager.getFlag(fin.flag)) return fin.dialogue;
    const done = this.data.dialogueDone;
    if (done && SaveManager.stationState(done.station) === 'done') return done.dialogue;
    const locked = this.data.dialogueLocked;
    if (locked && SaveManager.stationState(locked.station) === 'locked') return locked.dialogue;
    const after = this.data.dialogueAfter;
    if (after && SaveManager.getFlag(after.flag)) return after.dialogue;
    return this.data.dialogue;
  }
}
