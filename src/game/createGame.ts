import Phaser from 'phaser';
import { VIEW_W, VIEW_H } from './config';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { UIScene } from './scenes/UIScene';
import { input, net, pose } from './services';
import { bus } from './bus';
import { run } from './state';

export function createGame(parent: HTMLElement) {
  const initW = Math.max(320, parent.clientWidth || window.innerWidth || VIEW_W);
  const initH = Math.max(300, parent.clientHeight || window.innerHeight || VIEW_H);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: initW,
    height: initH,
    backgroundColor: '#020608',
    audio: { noAudio: true },
    input: { activePointers: 4 },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
      width: '100%',
      height: '100%',
    },
    render: { antialias: true, powerPreference: 'high-performance' },
    disableContextMenu: true,
    scene: [BootScene, GameScene, UIScene],
  });
  // la entrada se muestrea una vez por fotograma, antes de actualizar las escenas
  game.events.on(Phaser.Core.Events.PRE_STEP, () => input.update(performance.now()));
  game.events.on(Phaser.Core.Events.POST_STEP, () => input.endFrame());
  // utilidades de depuración / pruebas
  Object.assign(window, { __game: game, __input: input, __net: net, __pose: pose, __bus: bus, __run: run });
  return game;
}
