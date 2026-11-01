/**
 * Ausblenden und danach weitermachen – auch dann zuverlässig, wenn gerade noch
 * ein Einblenden läuft (sonst würde Phaser das Ausblenden ignorieren und das Spiel hinge fest).
 */
export function fadeOutThen(scene, ms, cb) {
  const cam = scene.cameras.main;
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    cb();
  };
  cam.once('camerafadeoutcomplete', go);
  cam.fade(ms, 27, 18, 11, true);
  // Sicherheitsnetz, falls das Ereignis ausbleibt
  scene.time.delayedCall(ms + 600, go);
}
