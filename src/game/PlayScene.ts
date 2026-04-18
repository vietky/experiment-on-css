import * as Phaser from 'phaser';
import { TileType, MapManager } from '../game/MapManager';

export class PlayScene extends Phaser.Scene {
    private player!: Phaser.Physics.Arcade.Sprite;
    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    private gridMap: number[][] = [];

    private walls!: Phaser.Physics.Arcade.StaticGroup;
    private doors!: Phaser.Physics.Arcade.StaticGroup;
    private keys!: Phaser.Physics.Arcade.StaticGroup;
    private exits!: Phaser.Physics.Arcade.StaticGroup;
    private enemies!: Phaser.Physics.Arcade.Group;
    private stunGadgets!: Phaser.Physics.Arcade.StaticGroup;

    private hasKey: boolean = false;
    private hasStun: boolean = false;
    private isStunned: boolean = false;
    private speed: number = 150;

    constructor() {
        super({ key: 'PlayScene' });
    }

    create() {
        this.gridMap = JSON.parse(JSON.stringify(MapManager.getMap())); // Deep copy

        this.walls = this.physics.add.staticGroup();
        this.doors = this.physics.add.staticGroup();
        this.keys = this.physics.add.staticGroup();
        this.exits = this.physics.add.staticGroup();
        this.enemies = this.physics.add.group();
        this.stunGadgets = this.physics.add.staticGroup();

        this.hasKey = false;
        this.hasStun = false;
        this.isStunned = false;
        let spawnPos = { x: 1, y: 1 };

        // Build Map and Physics bodies
        for (let y = 0; y < MapManager.GRID_SIZE; y++) {
            for (let x = 0; x < MapManager.GRID_SIZE; x++) {
                const tileType = this.gridMap[y][x];
                const screenX = x * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2;
                const screenY = y * MapManager.TILE_SIZE + MapManager.TILE_SIZE / 2;

                // Base floor
                if (tileType !== TileType.Wall) {
                    this.add.image(screenX, screenY, 'floor').setDepth(0);
                }

                if (tileType === TileType.Wall) {
                    this.walls.create(screenX, screenY, 'wall').setDepth(1);
                } else if (tileType === TileType.Door) {
                    this.doors.create(screenX, screenY, 'door').setDepth(1);
                } else if (tileType === TileType.Key) {
                    const key = this.keys.create(screenX, screenY, 'key').setDepth(1);
                    // Add slight floating animation to key
                    this.tweens.add({
                        targets: key,
                        y: screenY - 5,
                        yoyo: true,
                        repeat: -1,
                        duration: 800
                    });
                } else if (tileType === TileType.Exit) {
                    this.exits.create(screenX, screenY, 'exit').setDepth(1);
                } else if (tileType === TileType.PlayerSpawn) {
                    spawnPos = { x: screenX, y: screenY };
                } else if (tileType === TileType.Enemy) {
                    const enemy = this.enemies.create(screenX, screenY, 'enemy').setDepth(5);
                    enemy.setCollideWorldBounds(true);
                    enemy.setBounce(1);
                    // Simple random start direction
                    const angle = Phaser.Math.Between(0, 359);
                    this.physics.velocityFromAngle(angle, 50, enemy.body.velocity);
                } else if (tileType === TileType.StunGadget) {
                    this.stunGadgets.create(screenX, screenY, 'stun').setDepth(1);
                }
            }
        }

        // Setup Player
        this.player = this.physics.add.sprite(spawnPos.x, spawnPos.y, 'player').setDepth(5);
        this.player.setCollideWorldBounds(true);

        // Collisions
        this.physics.add.collider(this.player, this.walls);
        this.physics.add.collider(this.player, this.doors, this.handleDoorCollision, undefined, this);
        this.physics.add.overlap(this.player, this.keys, this.collectKey, undefined, this);
        this.physics.add.overlap(this.player, this.exits, this.reachExit, undefined, this);

        // Enemy collisions
        this.physics.add.collider(this.enemies, this.walls);
        this.physics.add.collider(this.enemies, this.doors);
        this.physics.add.overlap(this.player, this.enemies, this.hitEnemy, undefined, this);
        this.physics.add.overlap(this.player, this.stunGadgets, this.collectStun, undefined, this);

        // Input
        if (this.input.keyboard) {
            this.cursors = this.input.keyboard.createCursorKeys();
            // Stun activation key (Space)
            this.input.keyboard.on('keydown-SPACE', this.useStunGadget, this);
        }

        // UI
        this.add.text(10, 10, 'Find Key and Exit!', { color: '#ffffff', backgroundColor: '#000000', padding: { x: 5, y: 5 } }).setDepth(10);
    }

    update() {
        if (!this.player || !this.cursors) return;

        this.player.setVelocity(0);

        if (this.cursors.left.isDown) {
            this.player.setVelocityX(-this.speed);
        } else if (this.cursors.right.isDown) {
            this.player.setVelocityX(this.speed);
        }

        if (this.cursors.up.isDown) {
            this.player.setVelocityY(-this.speed);
        } else if (this.cursors.down.isDown) {
            this.player.setVelocityY(this.speed);
        }
    }

    private handleDoorCollision(_player: any, door: any) {
        if (this.hasKey) {
            door.destroy(); // Open door
            const status = document.getElementById('status-message');
            if (status) status.innerText = `Door Opened!`;
        } else {
             const status = document.getElementById('status-message');
             if (status) status.innerText = `You need a Key!`;
        }
    }

    private collectKey(_player: any, key: any) {
        key.destroy();
        this.hasKey = true;
        const status = document.getElementById('status-message');
        if (status) status.innerText = `Key Collected!`;
    }

    private reachExit(_player: any, _exit: any) {
        // Stop movement
        this.player.setVelocity(0);
        this.physics.pause();

        const status = document.getElementById('status-message');
        if (status) status.innerText = `Level Complete!`;

        this.add.text(this.cameras.main.centerX, this.cameras.main.centerY, 'YOU WIN', { fontSize: '64px', color: '#ff0' }).setOrigin(0.5).setDepth(20);

        setTimeout(() => {
            if (status) status.innerText = "";
            this.scene.start('BuilderScene');
            // Go back to build mode visually
            document.getElementById('btn-build')?.click();
        }, 3000);
    }

    private hitEnemy(_player: any, _enemy: any) {
        if (this.isStunned) return; // Cannot be hit while enemies are stunned

        this.physics.pause();
        this.player.setTint(0xff0000);

        const status = document.getElementById('status-message');
        if (status) status.innerText = `Game Over!`;

        this.add.text(this.cameras.main.centerX, this.cameras.main.centerY, 'GAME OVER', { fontSize: '64px', color: '#ff0000' }).setOrigin(0.5).setDepth(20);

        setTimeout(() => {
            if (status) status.innerText = "";
            this.scene.start('BuilderScene');
            document.getElementById('btn-build')?.click();
        }, 3000);
    }

    private collectStun(_player: any, gadget: any) {
        gadget.destroy();
        this.hasStun = true;
        const status = document.getElementById('status-message');
        if (status) status.innerText = `Stun Gadget Collected! Press SPACE to use.`;
    }

    private useStunGadget() {
        if (!this.hasStun || this.isStunned) return;

        this.hasStun = false;
        this.isStunned = true;

        const status = document.getElementById('status-message');
        if (status) status.innerText = `Enemies Stunned!`;

        // Freeze all enemies
        this.enemies.getChildren().forEach((enemy: any) => {
            enemy.body.moves = false;
            enemy.setTint(0x0000ff); // Blue tint to show stun
        });

        // Unfreeze after 5 seconds
        this.time.delayedCall(5000, () => {
            this.isStunned = false;
            if (status) status.innerText = `Enemies Unfrozen!`;
            this.enemies.getChildren().forEach((enemy: any) => {
                enemy.body.moves = true;
                enemy.clearTint();
                // Re-apply random velocity
                const angle = Phaser.Math.Between(0, 359);
                this.physics.velocityFromAngle(angle, 50, enemy.body.velocity);
            });
        });
    }
}
