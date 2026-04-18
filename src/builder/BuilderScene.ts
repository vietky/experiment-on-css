import * as Phaser from 'phaser';
import { TileType, MapManager } from '../game/MapManager';

export class BuilderScene extends Phaser.Scene {
    private gridMap: number[][] = [];
    private tileSprites: Phaser.GameObjects.Image[][] = [];
    private selectedTileType: TileType = TileType.Wall;
    private isPointerDown: boolean = false;

    constructor() {
        super({ key: 'BuilderScene' });
    }

    create() {
        this.gridMap = JSON.parse(JSON.stringify(MapManager.getMap())); // Deep copy
        this.drawMap();

        this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            this.isPointerDown = true;
            this.paintTile(pointer);
        });

        this.input.on('pointerup', () => {
            this.isPointerDown = false;
        });

        this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
            if (this.isPointerDown) {
                this.paintTile(pointer);
            }
        });

        // Setup event listener for UI to change selected tile type
        window.addEventListener('select-tile', (e: any) => {
            this.selectedTileType = e.detail.tileType;
        });

        window.addEventListener('save-map', () => {
            MapManager.saveMap(this.gridMap);
            const status = document.getElementById('status-message');
            if(status) {
                status.innerText = "Map Saved!";
                setTimeout(() => status.innerText = "", 2000);
            }
        });

        window.addEventListener('load-map', () => {
            this.gridMap = JSON.parse(JSON.stringify(MapManager.loadMap()));
            this.drawMap();
            const status = document.getElementById('status-message');
            if(status) {
                status.innerText = "Map Loaded!";
                setTimeout(() => status.innerText = "", 2000);
            }
        });
    }

    private paintTile(pointer: Phaser.Input.Pointer) {
        const gridX = Math.floor(pointer.x / MapManager.TILE_SIZE);
        const gridY = Math.floor(pointer.y / MapManager.TILE_SIZE);

        if (gridX >= 0 && gridX < MapManager.GRID_SIZE && gridY >= 0 && gridY < MapManager.GRID_SIZE) {
            // Enforce constraints: only one player spawn, one exit, etc. could be done here,
            // but for simplicity, we just paint. Validation handles rules.

            // If dragging, we might want to avoid re-painting the same tile
            if (this.gridMap[gridY][gridX] !== this.selectedTileType) {
                this.gridMap[gridY][gridX] = this.selectedTileType;
                this.updateTileSprite(gridX, gridY);
            }
        }
    }

    private drawMap() {
        // Clear existing sprites
        for (let y = 0; y < this.tileSprites.length; y++) {
            for (let x = 0; x < this.tileSprites[y].length; x++) {
                if (this.tileSprites[y][x]) {
                    this.tileSprites[y][x].destroy();
                }
            }
        }

        this.tileSprites = Array(MapManager.GRID_SIZE).fill(null).map(() => Array(MapManager.GRID_SIZE).fill(null));

        for (let y = 0; y < MapManager.GRID_SIZE; y++) {
            for (let x = 0; x < MapManager.GRID_SIZE; x++) {
                this.updateTileSprite(x, y);
            }
        }

        // Draw grid lines
        const graphics = this.add.graphics();
        graphics.lineStyle(1, 0x555555, 0.5);
        for (let i = 0; i <= MapManager.GRID_SIZE; i++) {
            graphics.moveTo(i * MapManager.TILE_SIZE, 0);
            graphics.lineTo(i * MapManager.TILE_SIZE, MapManager.GRID_SIZE * MapManager.TILE_SIZE);
            graphics.moveTo(0, i * MapManager.TILE_SIZE);
            graphics.lineTo(MapManager.GRID_SIZE * MapManager.TILE_SIZE, i * MapManager.TILE_SIZE);
        }
        graphics.strokePath();
    }

    private updateTileSprite(x: number, y: number) {
        if (this.tileSprites[y][x]) {
            this.tileSprites[y][x].destroy();
        }

        const tileType = this.gridMap[y][x];
        const screenX = x * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2;
        const screenY = y * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2;

        let texture = 'floor';

        // Base layer is always floor, unless it's a wall
        if (tileType !== TileType.Wall) {
             this.add.image(screenX, screenY, 'floor').setDepth(0);
        }

        switch (tileType) {
            case TileType.Wall: texture = 'wall'; break;
            case TileType.Floor: texture = 'floor'; break;
            case TileType.PlayerSpawn: texture = 'player'; break;
            case TileType.Exit: texture = 'exit'; break;
            case TileType.Key: texture = 'key'; break;
            case TileType.Door: texture = 'door'; break;
            case TileType.Enemy: texture = 'enemy'; break;
            case TileType.StunGadget: texture = 'stun'; break;
        }

        if (texture !== 'floor') {
             this.tileSprites[y][x] = this.add.image(screenX, screenY, texture).setDepth(1);
        } else {
             this.tileSprites[y][x] = this.add.image(screenX, screenY, texture).setDepth(0);
        }
    }
}
