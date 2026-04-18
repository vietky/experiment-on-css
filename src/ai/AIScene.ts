import * as Phaser from 'phaser';
import { TileType, MapManager } from '../game/MapManager';

interface Point {
    x: number;
    y: number;
}

interface Node {
    pos: Point;
    g: number;
    h: number;
    f: number;
    parent: Node | null;
}

export class AIScene extends Phaser.Scene {
    private gridMap: number[][] = [];
    private tileSprites: Phaser.GameObjects.Image[][] = [];
    private agentSprite: Phaser.GameObjects.Image | null = null;

    private currentPath: Point[] = [];
    private hasKey: boolean = false;

    private spawnPos: Point | null = null;
    private exitPos: Point | null = null;
    private keyPos: Point | null = null;
    private doorPos: Point | null = null;

    constructor() {
        super({ key: 'AIScene' });
    }

    create() {
        this.gridMap = JSON.parse(JSON.stringify(MapManager.getMap())); // Deep copy
        this.drawMap();
        this.findImportantPositions();

        this.add.text(10, 10, 'AI Validating Map...', { color: '#ffffff', backgroundColor: '#000000', padding: { x: 5, y: 5 } }).setDepth(10);

        this.startSimulation();
    }

    private drawMap() {
        // Create map visuals based on gridMap
        this.tileSprites = Array(MapManager.GRID_SIZE).fill(null).map(() => Array(MapManager.GRID_SIZE).fill(null));

        for (let y = 0; y < MapManager.GRID_SIZE; y++) {
            for (let x = 0; x < MapManager.GRID_SIZE; x++) {
                const tileType = this.gridMap[y][x];
                const screenX = x * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2;
                const screenY = y * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2;

                let texture = 'floor';
                if (tileType !== TileType.Wall) {
                     this.add.image(screenX, screenY, 'floor').setDepth(0);
                }

                switch (tileType) {
                    case TileType.Wall: texture = 'wall'; break;
                    case TileType.PlayerSpawn: texture = 'floor'; break; // Draw agent separately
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
    }

    private findImportantPositions() {
        for (let y = 0; y < MapManager.GRID_SIZE; y++) {
            for (let x = 0; x < MapManager.GRID_SIZE; x++) {
                if (this.gridMap[y][x] === TileType.PlayerSpawn) this.spawnPos = { x, y };
                if (this.gridMap[y][x] === TileType.Exit) this.exitPos = { x, y };
                if (this.gridMap[y][x] === TileType.Key) this.keyPos = { x, y };
                if (this.gridMap[y][x] === TileType.Door) this.doorPos = { x, y };
            }
        }
    }

    private startSimulation() {
        if (!this.spawnPos || !this.exitPos) {
            this.simulationFailed("Missing Spawn or Exit");
            return;
        }

        // Create AI Agent Sprite
        this.agentSprite = this.add.image(
            this.spawnPos.x * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2,
            this.spawnPos.y * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2,
            'player'
        ).setDepth(5).setTint(0x00ff00); // Green tint for AI

        this.hasKey = false;

        // Find path
        // Step 1: Find Key if Door exists
        if (this.doorPos && this.keyPos) {
             const pathToKey = this.aStar(this.spawnPos, this.keyPos, false);
             if (!pathToKey) {
                 this.simulationFailed("Cannot reach Key");
                 return;
             }

             // Assume we grab key and move to exit
             const pathToExit = this.aStar(this.keyPos, this.exitPos, true);
             if (!pathToExit) {
                 this.simulationFailed("Cannot reach Exit from Key");
                 return;
             }

             this.currentPath = [...pathToKey, ...pathToExit.slice(1)];
        } else {
             // Just find path to exit directly
             const pathToExit = this.aStar(this.spawnPos, this.exitPos, false);
             if (!pathToExit) {
                 this.simulationFailed("Cannot reach Exit");
                 return;
             }
             this.currentPath = pathToExit;
        }

        this.moveAgentAlongPath();
    }

    private simulationFailed(reason: string) {
        const status = document.getElementById('status-message');
        if (status) status.innerText = `Validation Failed: ${reason}`;

        setTimeout(() => {
            if (status) status.innerText = "";
            this.scene.start('BuilderScene');
        }, 3000);
    }

    private simulationSucceeded() {
        const status = document.getElementById('status-message');
        if (status) status.innerText = `Validation Passed! Map is playable.`;

        setTimeout(() => {
            if (status) status.innerText = "";
            this.scene.start('BuilderScene');
        }, 3000);
    }

    private moveAgentAlongPath() {
        if (this.currentPath.length === 0) {
            this.simulationSucceeded();
            return;
        }

        const nextPoint = this.currentPath.shift()!;

        // Check if grabbing key
        if (this.keyPos && nextPoint.x === this.keyPos.x && nextPoint.y === this.keyPos.y) {
            this.hasKey = true;
            if (this.tileSprites[this.keyPos.y][this.keyPos.x]) {
                this.tileSprites[this.keyPos.y][this.keyPos.x].destroy(); // Remove key visually
            }
        }

        // Check if opening door
        if (this.doorPos && nextPoint.x === this.doorPos.x && nextPoint.y === this.doorPos.y && this.hasKey) {
            if (this.tileSprites[this.doorPos.y][this.doorPos.x]) {
                 this.tileSprites[this.doorPos.y][this.doorPos.x].destroy(); // Remove door visually
            }
        }

        const screenX = nextPoint.x * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2;
        const screenY = nextPoint.y * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2;

        this.tweens.add({
            targets: this.agentSprite,
            x: screenX,
            y: screenY,
            duration: 150,
            onComplete: () => {
                this.moveAgentAlongPath();
            }
        });
    }

    // Basic A* implementation
    private aStar(start: Point, goal: Point, hasKey: boolean): Point[] | null {
        const openSet: Node[] = [];
        const closedSet = new Set<string>();

        openSet.push({ pos: start, g: 0, h: this.heuristic(start, goal), f: this.heuristic(start, goal), parent: null });

        while (openSet.length > 0) {
            // Get node with lowest f score
            openSet.sort((a, b) => a.f - b.f);
            const current = openSet.shift()!;

            const currentKey = `${current.pos.x},${current.pos.y}`;

            if (current.pos.x === goal.x && current.pos.y === goal.y) {
                // Reconstruct path
                const path: Point[] = [];
                let curr: Node | null = current;
                while (curr !== null) {
                    path.unshift(curr.pos);
                    curr = curr.parent;
                }
                return path;
            }

            closedSet.add(currentKey);

            const neighbors = this.getNeighbors(current.pos, hasKey);
            for (const neighbor of neighbors) {
                const neighborKey = `${neighbor.x},${neighbor.y}`;
                if (closedSet.has(neighborKey)) continue;

                const tentativeG = current.g + 1;

                let neighborNode = openSet.find(n => n.pos.x === neighbor.x && n.pos.y === neighbor.y);

                if (!neighborNode) {
                    neighborNode = { pos: neighbor, g: tentativeG, h: this.heuristic(neighbor, goal), f: 0, parent: current };
                    neighborNode.f = neighborNode.g + neighborNode.h;
                    openSet.push(neighborNode);
                } else if (tentativeG < neighborNode.g) {
                    neighborNode.parent = current;
                    neighborNode.g = tentativeG;
                    neighborNode.f = neighborNode.g + neighborNode.h;
                }
            }
        }

        return null; // No path found
    }

    private heuristic(a: Point, b: Point): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); // Manhattan distance
    }

    private getNeighbors(p: Point, hasKey: boolean): Point[] {
        const neighbors: Point[] = [];
        const dirs = [ {x: 0, y: -1}, {x: 1, y: 0}, {x: 0, y: 1}, {x: -1, y: 0} ];

        for (const dir of dirs) {
            const nx = p.x + dir.x;
            const ny = p.y + dir.y;

            if (nx >= 0 && nx < MapManager.GRID_SIZE && ny >= 0 && ny < MapManager.GRID_SIZE) {
                const tile = this.gridMap[ny][nx];
                // AI can walk on Floor, PlayerSpawn, Exit, Key, StunGadget
                // AI cannot walk on Wall or Enemy
                // AI can walk on Door ONLY if it has the key
                if (tile !== TileType.Wall && tile !== TileType.Enemy) {
                    if (tile === TileType.Door && !hasKey) {
                        continue;
                    }
                    neighbors.push({ x: nx, y: ny });
                }
            }
        }
        return neighbors;
    }
}
