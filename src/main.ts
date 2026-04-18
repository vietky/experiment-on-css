import * as Phaser from 'phaser';
import { GAME_CONFIG } from './config';
import { BuilderScene } from './builder/BuilderScene';
import { AIScene } from './ai/AIScene';
import { PlayScene } from './game/PlayScene';

class BootScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BootScene' });
    }

    preload() {
        this.load.image('player', 'assets/player.png');
        this.load.image('enemy', 'assets/enemy.png');
        this.load.image('wall', 'assets/wall.png');
        this.load.image('floor', 'assets/floor.png');
        this.load.image('key', 'assets/key.png');
        this.load.image('exit', 'assets/exit.png');
        this.load.image('door', 'assets/door.png');
        this.load.image('stun', 'assets/stun.png');
    }

    create() {
        // Start in Builder mode for now
        this.scene.start('BuilderScene');
    }
}

GAME_CONFIG.scene = [BootScene, BuilderScene, AIScene, PlayScene];

const game = new Phaser.Game(GAME_CONFIG);

// Setup UI logic
document.addEventListener('DOMContentLoaded', () => {
    const btnPlay = document.getElementById('btn-play');
    const btnBuild = document.getElementById('btn-build');
    const btnSimulate = document.getElementById('btn-simulate');
    const btnSave = document.getElementById('btn-save');
    const btnLoad = document.getElementById('btn-load');
    const builderPanel = document.getElementById('builder-panel');

    const setupPalette = () => {
        if (!builderPanel) return;

        const tileTypes = [
            { type: 1, name: 'Wall', icon: 'assets/wall.png' },
            { type: 0, name: 'Floor', icon: 'assets/floor.png' },
            { type: 2, name: 'Player Spawn', icon: 'assets/player.png' },
            { type: 3, name: 'Exit', icon: 'assets/exit.png' },
            { type: 4, name: 'Key', icon: 'assets/key.png' },
            { type: 5, name: 'Door', icon: 'assets/door.png' },
            { type: 6, name: 'Enemy', icon: 'assets/enemy.png' },
            { type: 7, name: 'Stun Gadget', icon: 'assets/stun.png' },
        ];

        let selectedElement: HTMLElement | null = null;

        tileTypes.forEach(t => {
            const item = document.createElement('div');
            item.className = 'palette-item';
            if (t.type === 1) { // Default selected is Wall
                item.classList.add('selected');
                selectedElement = item;
            }
            item.innerHTML = `<img src="${t.icon}" alt="${t.name}"><span>${t.name}</span>`;

            item.addEventListener('click', () => {
                if (selectedElement) {
                    selectedElement.classList.remove('selected');
                }
                item.classList.add('selected');
                selectedElement = item;

                // Dispatch event to BuilderScene
                window.dispatchEvent(new CustomEvent('select-tile', { detail: { tileType: t.type } }));
            });

            builderPanel.appendChild(item);
        });
    };

    setupPalette();

    btnBuild?.addEventListener('click', () => {
        btnPlay?.classList.remove('active');
        btnBuild.classList.add('active');
        if (builderPanel) builderPanel.style.display = 'flex';
        if (btnSimulate) btnSimulate.style.display = 'inline-block';
        if (btnSave) btnSave.style.display = 'inline-block';
        if (btnLoad) btnLoad.style.display = 'inline-block';

        // Switch to BuilderScene
        const sceneManager = game.scene;
        sceneManager.stop('PlayScene'); // We will create this later
        sceneManager.stop('AIScene');
        sceneManager.start('BuilderScene');
    });

    btnSimulate?.addEventListener('click', () => {
        // Save current map state to MapManager before validating
        window.dispatchEvent(new Event('save-map'));

        const sceneManager = game.scene;
        sceneManager.stop('BuilderScene');
        sceneManager.start('AIScene');
    });

    btnPlay?.addEventListener('click', () => {
        btnBuild?.classList.remove('active');
        btnPlay.classList.add('active');
        if (builderPanel) builderPanel.style.display = 'none';
        if (btnSimulate) btnSimulate.style.display = 'none';
        if (btnSave) btnSave.style.display = 'none';
        if (btnLoad) btnLoad.style.display = 'none';

        // Save map
        window.dispatchEvent(new Event('save-map'));

        // Switch to PlayScene
        const sceneManager = game.scene;
        sceneManager.stop('BuilderScene');
        sceneManager.stop('AIScene');
        sceneManager.start('PlayScene');
    });

    btnSave?.addEventListener('click', () => {
        window.dispatchEvent(new Event('save-map'));
    });

    btnLoad?.addEventListener('click', () => {
        window.dispatchEvent(new Event('load-map'));
    });

    // Default to Build mode UI
    btnBuild?.click();
});

export default game;
