export enum TileType {
    Floor = 0,
    Wall = 1,
    PlayerSpawn = 2,
    Exit = 3,
    Key = 4,
    Door = 5,
    Enemy = 6,
    StunGadget = 7,
}

export class MapManager {
    static GRID_SIZE = 20;
    static TILE_SIZE = 32;
    static currentMap: number[][] = [];

    static generateDefaultMap() {
        const map = [];
        for (let y = 0; y < this.GRID_SIZE; y++) {
            const row = [];
            for (let x = 0; x < this.GRID_SIZE; x++) {
                if (x === 0 || x === this.GRID_SIZE - 1 || y === 0 || y === this.GRID_SIZE - 1) {
                    row.push(TileType.Wall);
                } else {
                    row.push(TileType.Floor);
                }
            }
            map.push(row);
        }

        // Setup some walls
        map[5][5] = TileType.Wall;
        map[5][6] = TileType.Wall;
        map[5][7] = TileType.Wall;
        map[6][5] = TileType.Wall;

        // Spawn and Exit
        map[2][2] = TileType.PlayerSpawn;
        map[17][17] = TileType.Exit;

        // Add some keys and doors
        map[8][8] = TileType.Key;
        map[8][9] = TileType.Door;

        // Enemy
        map[10][10] = TileType.Enemy;

        // Stun
        map[12][2] = TileType.StunGadget;

        this.currentMap = map;
    }

    static getMap() {
        if (this.currentMap.length === 0) {
            this.generateDefaultMap();
        }
        return this.currentMap;
    }

    static saveMap(map: number[][]) {
        this.currentMap = map;
        localStorage.setItem('customMap', JSON.stringify(map));
    }

    static loadMap() {
        const data = localStorage.getItem('customMap');
        if (data) {
            this.currentMap = JSON.parse(data);
        } else {
            this.generateDefaultMap();
        }
        return this.currentMap;
    }
}
