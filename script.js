class Ship {
    constructor(length, name) {
        this.length = length;
        this.name = name;
        this.hits = 0;
        this.coordinates = [];
    }

    hit() {
        if (this.hits < this.length) {
            this.hits++;
        }
    }

    isSunk() {
        return this.hits >= this.length;
    }
}

// Gameboard Class
class Gameboard {
    constructor() {
        this.ships = [];
        this.missedAttacks = [];
        this.hitAttacks = [];
        this.boardSize = 10;
    }

    placeShip(ship, startCoord, isVertical) {
        const [row, col] = startCoord;
        const coordinates = [];

        for (let i = 0; i < ship.length; i++) {
            const coord = isVertical ? [row + i, col] : [row, col + i];
            
            if (coord[0] >= this.boardSize || coord[1] >= this.boardSize) {
                return false;
            }

            if (this.isOccupied(coord)) {
                return false;
            }

            coordinates.push(coord);
        }

        ship.coordinates = coordinates;
        this.ships.push(ship);
        return true;
    }

    isOccupied(coord) {
        return this.ships.some(ship =>
            ship.coordinates.some(([r, c]) => r === coord[0] && c === coord[1])
        );
    }

    receiveAttack(coord) {
        const [row, col] = coord;

        const alreadyAttacked = 
            this.missedAttacks.some(([r, c]) => r === row && c === col) ||
            this.hitAttacks.some(([r, c]) => r === row && c === col);

        if (alreadyAttacked) {
            return 'already-attacked';
        }

        for (let ship of this.ships) {
            const hitIndex = ship.coordinates.findIndex(([r, c]) => r === row && c === col);
            if (hitIndex !== -1) {
                ship.hit();
                this.hitAttacks.push(coord);
                return ship.isSunk() ? 'sunk' : 'hit';
            }
        }

        this.missedAttacks.push(coord);
        return 'miss';
    }

    allShipsSunk() {
        return this.ships.length > 0 && this.ships.every(ship => ship.isSunk());
    }

    getCell(row, col) {
        if (this.hitAttacks.some(([r, c]) => r === row && c === col)) {
            return 'hit';
        }
        if (this.missedAttacks.some(([r, c]) => r === row && c === col)) {
            return 'miss';
        }
        if (this.isOccupied([row, col])) {
            return 'ship';
        }
        return 'empty';
    }
}

// Player Class
class Player {
    constructor(name, isComputer = false) {
        this.name = name;
        this.isComputer = isComputer;
        this.gameboard = new Gameboard();
        this.targetQueue = [];
    }

    makeRandomMove(enemyBoard) {
        const availableMoves = [];
        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                const coord = [row, col];
                const alreadyAttacked =
                    enemyBoard.missedAttacks.some(([r, c]) => r === row && c === col) ||
                    enemyBoard.hitAttacks.some(([r, c]) => r === row && c === col);
                if (!alreadyAttacked) {
                    availableMoves.push(coord);
                }
            }
        }

        if (availableMoves.length === 0) return null;

        if (this.targetQueue.length > 0) {
            const target = this.targetQueue.shift();
            const alreadyAttacked =
                enemyBoard.missedAttacks.some(([r, c]) => r === target[0] && c === target[1]) ||
                enemyBoard.hitAttacks.some(([r, c]) => r === target[0] && c === target[1]);
            
            if (!alreadyAttacked) {
                return target;
            }
            return this.makeRandomMove(enemyBoard);
        }

        const randomIndex = Math.floor(Math.random() * availableMoves.length);
        return availableMoves[randomIndex];
    }

    processHit(coord, result) {
        if (result === 'hit' && this.isComputer) {
            const [row, col] = coord;
            const adjacents = [
                [row - 1, col],
                [row + 1, col],
                [row, col - 1],
                [row, col + 1]
            ].filter(([r, c]) => r >= 0 && r < 10 && c >= 0 && c < 10);
            
            this.targetQueue.push(...adjacents);
        }
    }
}

// Game Controller
const game = {
    player: null,
    computer: null,
    currentTurn: 'player',
    gamePhase: 'setup',
    setupShipIndex: 0,
    isVertical: false,
    shipTypes: [
        { name: 'Carrier', length: 5 },
        { name: 'Battleship', length: 4 },
        { name: 'Cruiser', length: 3 },
        { name: 'Submarine', length: 3 },
        { name: 'Destroyer', length: 2 }
    ],

    init() {
        this.player = new Player('Player', false);
        this.computer = new Player('Computer', true);
        this.currentTurn = 'player';
        this.gamePhase = 'setup';
        this.setupShipIndex = 0;
        this.isVertical = false;

        this.placeComputerShips();
        this.setupEventListeners();
        this.render();
        this.updateMessage(`Place your ${this.shipTypes[0].name} (${this.shipTypes[0].length} cells)`);
    },

    placeComputerShips() {
        this.shipTypes.forEach(shipType => {
            const ship = new Ship(shipType.length, shipType.name);
            let placed = false;
            while (!placed) {
                const row = Math.floor(Math.random() * 10);
                const col = Math.floor(Math.random() * 10);
                const vertical = Math.random() > 0.5;
                placed = this.computer.gameboard.placeShip(ship, [row, col], vertical);
            }
        });
    },

    setupEventListeners() {
        document.getElementById('rotateBtn').addEventListener('click', () => this.toggleRotation());
        document.getElementById('randomBtn').addEventListener('click', () => this.randomPlacement());
        document.getElementById('resetBtn').addEventListener('click', () => location.reload());
    },

    toggleRotation() {
        this.isVertical = !this.isVertical;
        document.getElementById('rotateBtn').textContent = 
            `Rotate Ship (${this.isVertical ? 'Vertical' : 'Horizontal'})`;
    },

    randomPlacement() {
        if (this.gamePhase !== 'setup') return;

        this.player.gameboard.ships = [];
        this.setupShipIndex = 0;

        this.shipTypes.forEach(shipType => {
            const ship = new Ship(shipType.length, shipType.name);
            let placed = false;
            while (!placed) {
                const row = Math.floor(Math.random() * 10);
                const col = Math.floor(Math.random() * 10);
                const vertical = Math.random() > 0.5;
                placed = this.player.gameboard.placeShip(ship, [row, col], vertical);
            }
        });

        this.gamePhase = 'playing';
        this.updateMessage('Battle begins! Attack the enemy board!');
        document.getElementById('rotateBtn').disabled = true;
        document.getElementById('randomBtn').disabled = true;
        this.render();
    },

    handleCellClick(row, col, isPlayerBoard) {
        if (this.gamePhase === 'setup' && isPlayerBoard) {
            this.handleShipPlacement(row, col);
        } else if (this.gamePhase === 'playing' && !isPlayerBoard && this.currentTurn === 'player') {
            this.handlePlayerAttack(row, col);
        }
    },

    handleShipPlacement(row, col) {
        const shipType = this.shipTypes[this.setupShipIndex];
        const ship = new Ship(shipType.length, shipType.name);
        const placed = this.player.gameboard.placeShip(ship, [row, col], this.isVertical);

        if (placed) {
            this.setupShipIndex++;
            if (this.setupShipIndex >= this.shipTypes.length) {
                this.gamePhase = 'playing';
                this.updateMessage('Battle begins! Attack the enemy board!');
                document.getElementById('rotateBtn').disabled = true;
                document.getElementById('randomBtn').disabled = true;
            } else {
                this.updateMessage(`Place your ${this.shipTypes[this.setupShipIndex].name} (${this.shipTypes[this.setupShipIndex].length} cells)`);
            }
            this.render();
        } else {
            this.updateMessage('Cannot place ship there! Try another location.');
            setTimeout(() => {
                this.updateMessage(`Place your ${shipType.name} (${shipType.length} cells)`);
            }, 1500);
        }
    },

    handlePlayerAttack(row, col) {
        const result = this.computer.gameboard.receiveAttack([row, col]);

        if (result === 'already-attacked') {
            this.updateMessage('Already attacked this position!');
            return;
        }

        let msg = '';
        if (result === 'hit') msg = '💥 Direct hit!';
        else if (result === 'sunk') msg = '🔥 You sank a ship!';
        else msg = '💨 Miss!';

        this.updateMessage(msg);
        this.render();

        if (this.computer.gameboard.allShipsSunk()) {
            this.endGame('player');
            return;
        }

        if (result !== 'already-attacked') {
            this.currentTurn = 'computer';
            setTimeout(() => this.computerTurn(), 1000);
        }
    },

    computerTurn() {
        const move = this.computer.makeRandomMove(this.player.gameboard);
        if (!move) return;

        const result = this.player.gameboard.receiveAttack(move);
        this.computer.processHit(move, result);

        let msg = '';
        if (result === 'hit') msg = '💥 Computer scored a hit!';
        else if (result === 'sunk') msg = '🔥 Computer sank your ship!';
        else msg = '💨 Computer missed!';

        this.updateMessage(msg);
        this.render();

        if (this.player.gameboard.allShipsSunk()) {
            this.endGame('computer');
            return;
        }

        this.currentTurn = 'player';
        setTimeout(() => {
            this.updateMessage('Your turn! Attack the enemy board!');
        }, 1500);
    },

    endGame(winner) {
        this.gamePhase = 'gameOver';
        const gameOverDiv = document.getElementById('gameOver');
        const winnerText = document.getElementById('winnerText');
        const winnerMessage = document.getElementById('winnerMessage');

        if (winner === 'player') {
            winnerText.textContent = '🎉 Victory! 🎉';
            winnerMessage.textContent = 'You defeated the enemy fleet!';
        } else {
            winnerText.textContent = '💀 Defeat 💀';
            winnerMessage.textContent = 'Your fleet has been destroyed!';
        }

        gameOverDiv.classList.add('show');
    },

    updateMessage(text) {
        document.getElementById('message').textContent = text;
    },

    render() {
        this.renderBoard('playerBoard', this.player.gameboard, true);
        this.renderBoard('computerBoard', this.computer.gameboard, false);
        this.renderShipList('playerShips', this.player.gameboard);
        this.renderShipList('computerShips', this.computer.gameboard);
    },

    renderBoard(boardId, gameboard, isPlayerBoard) {
        const boardElement = document.getElementById(boardId);
        boardElement.innerHTML = '';

        for (let row = 0; row < 10; row++) {
            for (let col = 0; col < 10; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;

                const cellState = gameboard.getCell(row, col);
                
                if (cellState === 'hit') {
                    cell.classList.add('hit');
                } else if (cellState === 'miss') {
                    cell.classList.add('miss');
                } else if (cellState === 'ship' && isPlayerBoard) {
                    cell.classList.add('ship');
                }

                if (this.gamePhase === 'playing' && !isPlayerBoard) {
                    cell.addEventListener('click', () => {
                        this.handleCellClick(row, col, false);
                    });
                } else if (this.gamePhase === 'setup' && isPlayerBoard) {
                    cell.addEventListener('click', () => {
                        this.handleCellClick(row, col, true);
                    });
                } else {
                    cell.classList.add('disabled');
                }

                boardElement.appendChild(cell);
            }
        }
    },

    renderShipList(listId, gameboard) {
        const listElement = document.getElementById(listId);
        listElement.innerHTML = '<strong>Ships:</strong><br>';

        gameboard.ships.forEach(ship => {
            const shipItem = document.createElement('div');
            shipItem.className = 'ship-item';
            if (ship.isSunk()) {
                shipItem.classList.add('sunk');
            }
            shipItem.textContent = `${ship.name} (${ship.hits}/${ship.length})`;
            listElement.appendChild(shipItem);
        });
    }
};

// Initialize game when page loads
window.addEventListener('load', () => {
    game.init();
});