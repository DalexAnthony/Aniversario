const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const TILE_SIZE = 32;

const MAZE = {
    grass: ['#8fd96a', '#89d060', '#92d86f', '#7bc24a'],
    grassDetail: '#6aa338',
    flowerWhite: '#f8fff0',
    flowerCenter: '#f5d000',
    hedgeTop: ['#5cb85a', '#52a850', '#4a9a48'],
    hedgeFace: '#3d7d3a',
    hedgeSide: '#2d5f2a',
    hedgeBottom: '#245024',
    hedgeDeep: '#1a3d18',
};

let COLS = Math.floor(window.innerWidth / TILE_SIZE);
let ROWS = Math.floor(window.innerHeight / TILE_SIZE);

if (COLS % 2 === 0) COLS--;
if (ROWS % 2 === 0) ROWS--;

canvas.width = COLS * TILE_SIZE;
canvas.height = ROWS * TILE_SIZE;

function generateMaze(rows, cols) {
    let maze = Array.from({ length: rows }, () => Array(cols).fill(1));

    function carve(r, c) {
        maze[r][c] = 0;
        let dirs = [[-2, 0], [2, 0], [0, -2], [0, 2]];

        dirs.sort(() => Math.random() - 0.5);

        for (let [dr, dc] of dirs) {
            let nr = r + dr, nc = c + dc;
            if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && maze[nr][nc] === 1) {
                maze[r + dr / 2][c + dc / 2] = 0;
                carve(nr, nc);
            }
        }
    }

    carve(1, 1);

    for (let i = 0; i < (rows * cols) / 90; i++) {
        let rr = Math.floor(Math.random() * (rows - 2)) + 1;
        let rc = Math.floor(Math.random() * (cols - 2)) + 1;
        maze[rr][rc] = 0;
    }

    maze[0][1] = 3;
    maze[1][1] = 0;

    let er = rows - 2;
    let ec = cols - 2;
    maze[er][ec] = 2;
    maze[er + 1][ec] = 0;

    return maze;
}

let map = generateMaze(ROWS, COLS);

let player = {
    x: 0,
    y: 0,
    radius: 12,
    speed: 4,
    dx: 0,
    dy: 0
};

let goal = { x: 0, y: 0 };

function loadFirstImage(paths) {
    return new Promise((resolve) => {
        let index = 0;
        function tryNext() {
            if (index >= paths.length) {
                resolve(null);
                return;
            }
            const src = paths[index++];
            const img = new Image();
            img.onload = () => {
                console.log(`[sprites] cargado: ${src} (${img.width}x${img.height})`);
                resolve(img);
            };
            img.onerror = tryNext;
            img.src = src;
        }
        tryNext();
    });
}

const playerSpriteCandidates = [
    './Pink_Monster.png',
    './pink_monster.png',
    './players/Pink_Monster.png',
    './players/pink_monster.png',
    './pixels/1 Pink_Monster/Pink_Monster.png'
];
const goalMonsterCandidates = [
    './Me_waiting.png',
    './me_waiting.png',
    './players/Me_waiting.png',
    './players/me_waiting.png',
    './pixels/dude monster/me_waiting.png',
    './pixels/dude monster/Me_waiting.png',
    './pixels/dude monster/Dude_Monster_Waiting_6.png',
    './pixels/dude monster/waiting.png',
    './pixels/Dude Monster/me_waiting.png',
    './pixels/Dude Monster/Dude_Monster_Waiting_6.png',
    './pixels/me_waiting.png'
];

const sprites = {
    player: null,
    goal: null,
    gravel: null,
    hedgeRecto: null,
    hedgeArriba: null,
    bush: null
};

const bushCandidates = [
    './bush.png',
    './Bush.png',
    './players/bush.png'
];

const hedgeRectoCandidates = [
    './C_Hedge_recto.png',
    './c_hedge_recto.png',
    './players/C_Hedge_recto.png'
];

const hedgeArribaCandidates = [
    './arriba.png',
    './Arriba.png',
    './players/arriba.png'
];

const gravelPathCandidates = [
    './gravel_path.png',
    './Gravel_path.png',
    './players/gravel_path.png'
];

const spriteFrames = {
    goal: 1
};

function inferFrameCount(img, preferred = [8, 6, 4, 3]) {
    if (img.width === img.height) return 1;
    if (img.width < img.height * 1.5) return 1;
    for (const count of preferred) {
        if (img.width % count === 0) {
            const frameWidth = img.width / count;
            if (Math.abs(frameWidth - img.height) <= img.height * 0.35) return count;
        }
    }
    const estimated = Math.max(1, Math.round(img.width / img.height));
    return estimated;
}

Promise.all([
    loadFirstImage(playerSpriteCandidates),
    loadFirstImage(goalMonsterCandidates),
    loadFirstImage(gravelPathCandidates),
    loadFirstImage(hedgeRectoCandidates),
    loadFirstImage(hedgeArribaCandidates),
    loadFirstImage(bushCandidates)
]).then(([playerImg, goalImg, gravelImg, hedgeRectoImg, hedgeArribaImg, bushImg]) => {
    sprites.player = playerImg;
    sprites.goal = goalImg;
    sprites.gravel = gravelImg;
    sprites.hedgeRecto = hedgeRectoImg;
    sprites.hedgeArriba = hedgeArribaImg;
    sprites.bush = bushImg;

    if (sprites.goal) spriteFrames.goal = inferFrameCount(sprites.goal, [6, 4, 8, 3, 1]);

    if (!sprites.player) console.warn('[sprites] no se encontró sprite de player');
    if (!sprites.goal) console.warn('[sprites] no se encontró sprite de goal');
    if (!sprites.gravel) console.warn('[sprites] no se encontró gravel_path.png');
    if (!sprites.hedgeRecto) console.warn('[sprites] no se encontró C_Hedge_recto.png');
    if (!sprites.hedgeArriba) console.warn('[sprites] no se encontró arriba.png');
    if (!sprites.bush) console.warn('[sprites] no se encontró bush.png');
});

for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
        if (map[row][col] === 3) {
            player.x = col * TILE_SIZE + TILE_SIZE / 2;
            player.y = row * TILE_SIZE + TILE_SIZE / 2;
            map[row][col] = 0;
        } else if (map[row][col] === 2) {
            goal.x = col * TILE_SIZE;
            goal.y = row * TILE_SIZE;
        }
    }
}

const keys = { w: false, a: false, s: false, d: false };

window.addEventListener('keydown', (e) => {
    if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true;
});
window.addEventListener('keyup', (e) => {
    if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false;
});

function getTile(x, y) {
    const col = Math.floor(x / TILE_SIZE);
    const row = Math.floor(y / TILE_SIZE);

    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return 1;
    return map[row][col];
}

function checkCollision(x, y) {
    const left = x - player.radius;
    const right = x + player.radius;
    const top = y - player.radius;
    const bottom = y + player.radius;

    if (getTile(left, top) === 1 || getTile(right, top) === 1 ||
        getTile(left, bottom) === 1 || getTile(right, bottom) === 1) {
        return true;
    }
    return false;
}

function updatePlayer() {
    player.dx = 0;
    player.dy = 0;

    if (keys.w) player.dy = -player.speed;
    if (keys.s) player.dy = player.speed;
    if (keys.a) player.dx = -player.speed;
    if (keys.d) player.dx = player.speed;

    if (player.dx !== 0 && player.dy !== 0) {
        player.dx *= 0.707;
        player.dy *= 0.707;
    }

    if (!checkCollision(player.x + player.dx, player.y)) {
        player.x += player.dx;
    }
    if (!checkCollision(player.x, player.y + player.dy)) {
        player.y += player.dy;
    }

    if (player.x < player.radius) player.x = player.radius;
    if (player.x > canvas.width - player.radius) player.x = canvas.width - player.radius;
    if (player.y < player.radius) player.y = player.radius;
    if (player.y > canvas.height - player.radius) player.y = canvas.height - player.radius;
}

let gameFinished = false;
let letterShown = false;
let loveCelebration = false;
let loveBushTiles = [];
let staticHearts = [];
let heartParticles = [];
let lastFrameTs = 0;

function generateTeAmoMaze(rows, cols) {
    let newMap = generateMaze(rows, cols);
    
    for(let r=0; r<rows; r++){
        for(let c=0; c<cols; c++){
            if(newMap[r][c] === 2 || newMap[r][c] === 3) newMap[r][c] = 0;
        }
    }

    const textTiles = computeLoveBushTiles('TE AMO');
    
    let minR = rows, maxR = 0, minC = cols, maxC = 0;
    for(let [r, c] of textTiles) {
        if(r < minR) minR = r;
        if(r > maxR) maxR = r;
        if(c < minC) minC = c;
        if(c > maxC) maxC = c;
    }
    
    const padR = 2; 
    const padC = 3; 
    
    for(let r = Math.max(1, minR - padR); r <= Math.min(rows - 2, maxR + padR); r++) {
        for(let c = Math.max(1, minC - padC); c <= Math.min(cols - 2, maxC + padC); c++) {
            newMap[r][c] = 0; 
        }
    }
    
    for(let [r, c] of textTiles) {
        newMap[r][c] = 1; 
    }
    
    staticHearts = [
        {r: minR + 1, c: minC - 2},
        {r: maxR - 1, c: minC - 2},
        {r: minR + 1, c: maxC + 2},
        {r: maxR - 1, c: maxC + 2},
        {r: minR - 1, c: Math.floor((minC + maxC)/2)},
        {r: maxR + 1, c: Math.floor((minC + maxC)/2)}
    ];
    
    newMap[1][1] = 0; 
    return newMap;
}

function checkWin() {
    if (gameFinished) return;

    const goalCenterX = goal.x + TILE_SIZE / 2;
    const goalCenterY = goal.y + TILE_SIZE / 2;

    const dx = player.x - goalCenterX;
    const dy = player.y - goalCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);

    if (distance < player.radius + TILE_SIZE * 0.8) {
        if (!loveCelebration) {
            gameFinished = true;
            if (!letterShown) openLetterModal();
        } else {
            for(let i=0; i<3; i++) spawnHeart(true);
        }
    }
}

document.getElementById('close-modal-btn').addEventListener('click', () => {
    document.getElementById('letter-modal').classList.add('hidden');
    letterShown = true;
    loveCelebration = true;
    initLoveCelebration();
});

function cellHash(col, row) {
    return ((col * 374761393) ^ (row * 668265263)) >>> 0;
}

function isWall(r, c) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
    return map[r][c] === 1;
}

function drawGrassCell(col, row, x, y) {
    const s = TILE_SIZE;
    if (sprites.gravel) {
        const g = sprites.gravel;
        ctx.drawImage(g, 0, 0, g.width, g.height, x, y, s, s);
        return;
    }

    const h = cellHash(col, row);
    ctx.fillStyle = MAZE.grass[h % MAZE.grass.length];
    ctx.fillRect(x, y, s, s);

    if ((h % 7) === 0) {
        const px = x + 8 + (h % 10);
        const py = y + 10 + (h % 8);
        ctx.fillStyle = MAZE.flowerCenter;
        ctx.fillRect(px + 1, py + 1, 2, 2);
        ctx.fillStyle = MAZE.flowerWhite;
        ctx.fillRect(px, py, 1, 1);
        ctx.fillRect(px + 2, py, 1, 1);
        ctx.fillRect(px, py + 2, 1, 1);
        ctx.fillRect(px + 2, py + 2, 1, 1);
    } else if ((h % 11) === 3) {
        ctx.fillStyle = MAZE.grassDetail;
        ctx.fillRect(x + 12, y + 18, 1, 2);
        ctx.fillRect(x + 11, y + 20, 3, 1);
    } else if ((h % 13) === 5) {
        ctx.fillStyle = MAZE.grassDetail;
        ctx.fillRect(x + 4 + (h % 4), y + 6 + (h % 3), 1, 1);
    }
}

function drawHedgeBumpyTop(x, y, s) {
    for (let i = 0; i < 4; i++) {
        const w = 6 + (i & 1);
        const h = 3 + ((i + 1) & 1);
        ctx.fillStyle = MAZE.hedgeTop[i % MAZE.hedgeTop.length];
        ctx.fillRect(x + i * 8, y, w, h);
    }
    ctx.fillStyle = MAZE.hedgeTop[1];
    ctx.fillRect(x + 30, y, 4, 3);
}

function mapWall(r, c) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
    return map[r][c] === 1;
}

function isHorizontalHedgeRun(row, col) {
    return mapWall(row, col - 1) && mapWall(row, col + 1);
}

function isVerticalHedgeRun(row, col) {
    return mapWall(row - 1, col) && mapWall(row + 1, col);
}

function drawSpritePreservingAspect(img, tileX, tileY, tileW, tileH) {
    if (!img || !img.width || !img.height) return;
    const iw = img.width;
    const ih = img.height;
    const scale = Math.min(tileW / iw, tileH / ih);
    const dw = Math.max(1, Math.round(iw * scale));
    const dh = Math.max(1, Math.round(ih * scale));
    const ox = tileX + Math.floor((tileW - dw) / 2);
    const oy = tileY + Math.floor((tileH - dh) / 2);
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, iw, ih, ox, oy, dw, dh);
    ctx.imageSmoothingEnabled = prevSmooth;
}

const LOVE_GLYPHS_5X7 = {
    'A': ['01110','10001','10001','11111','10001','10001','10001'],
    'E': ['11111','10000','10000','11110','10000','10000','11111'],
    'M': ['10001','11011','10101','10101','10001','10001','10001'],
    'O': ['01110','10001','10001','10001','10001','10001','01110'],
    'T': ['11111','00100','00100','00100','00100','00100','00100'],
    ' ': ['00000','00000','00000','00000','00000','00000','00000']
};

function computeLoveBushTiles(text) {
    const chars = text.toUpperCase().split('');
    const glyphs = chars.map((ch) => LOVE_GLYPHS_5X7[ch] || LOVE_GLYPHS_5X7[' ']);
    const glyphCols = glyphs.reduce((sum, g) => sum + g[0].length, 0) + Math.max(0, glyphs.length - 1);
    const glyphRows = 7;

    const margin = 2;
    const startCol = Math.max(margin, Math.floor((COLS - glyphCols) / 2));
    const startRow = Math.max(margin, Math.floor((ROWS - glyphRows) / 2));

    const tiles = [];
    let cursor = startCol;
    for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        for (let r = 0; r < g.length; r++) {
            const line = g[r];
            for (let c = 0; c < line.length; c++) {
                if (line[c] !== '1') continue;
                const rr = startRow + r;
                const cc = cursor + c;
                if (rr <= 0 || rr >= ROWS - 1 || cc <= 0 || cc >= COLS - 1) continue;
                tiles.push([rr, cc]);
            }
        }
        cursor += g[0].length + 1;
    }
    return tiles;
}

function initLoveCelebration() {
    map = generateTeAmoMaze(ROWS, COLS);
    
    player.x = 1 * TILE_SIZE + TILE_SIZE / 2;
    player.y = 1 * TILE_SIZE + TILE_SIZE / 2;
    
    goal.x = Math.floor(COLS / 2) * TILE_SIZE;
    goal.y = Math.floor(ROWS / 2) * TILE_SIZE;
    map[Math.floor(ROWS / 2)][Math.floor(COLS / 2)] = 0;
    
    gameFinished = false;
    
    heartParticles = [];
    for (let i = 0; i < 18; i++) spawnHeart(true);
}

function spawnHeart(initial = false) {
    const size = 2;
    const x = Math.floor(Math.random() * (canvas.width - 32));
    const y = initial ? Math.floor(Math.random() * canvas.height) : -20 - Math.floor(Math.random() * 80);
    const speed = 40 + Math.random() * 80;
    const drift = (Math.random() - 0.5) * 16;
    heartParticles.push({ x, y, speed, drift, size, t: Math.random() * 10 });
}

function drawPixelHeart(x, y, p) {
    const pattern = [
        '01100110',
        '11111111',
        '11111111',
        '01111110',
        '00111100',
        '00011000'
    ];
    ctx.fillStyle = '#ff4d6d';
    for (let r = 0; r < pattern.length; r++) {
        for (let c = 0; c < pattern[r].length; c++) {
            if (pattern[r][c] === '1') ctx.fillRect(x + c * p, y + r * p, p, p);
        }
    }
}

function updateHearts(dt) {
    if (!loveCelebration) return;
    const sec = dt / 1000;
    for (const h of heartParticles) {
        h.t += sec;
        h.y += h.speed * sec;
        h.x += Math.sin(h.t * 2) * (h.drift * sec);
    }
    heartParticles = heartParticles.filter((h) => h.y < canvas.height + 40);
    while (heartParticles.length < 26) spawnHeart(false);
}

function drawLoveOverlay() {
    if (!loveCelebration) return;
    
    for (const h of staticHearts) {
        let p = 3; 
        let heartWidth = 8 * p;
        let heartHeight = 6 * p;
        let x = h.c * TILE_SIZE + (TILE_SIZE - heartWidth) / 2;
        let y = h.r * TILE_SIZE + (TILE_SIZE - heartHeight) / 2;
        drawPixelHeart(x, y, p);
    }

    for (const h of heartParticles) {
        drawPixelHeart(Math.floor(h.x), Math.floor(h.y), h.size);
    }
}

function drawHedgeCell(col, row, x, y) {
    const s = TILE_SIZE;
    if (sprites.bush) {
        ctx.fillStyle = MAZE.hedgeFace;
        ctx.fillRect(x, y, s, s);
        drawSpritePreservingAspect(sprites.bush, x, y, s, s);
        return;
    }

    ctx.fillStyle = MAZE.hedgeFace;
    ctx.fillRect(x, y, s, s);

    const n = isWall(row - 1, col);
    const sDown = isWall(row + 1, col);
    const e = isWall(row, col + 1);
    const wN = isWall(row, col - 1);

    if (!n) {
        drawHedgeBumpyTop(x, y, s);
    } else {
        ctx.fillStyle = MAZE.hedgeTop[2];
        ctx.fillRect(x, y, s, 3);
    }

    if (!e) {
        ctx.fillStyle = MAZE.hedgeSide;
        ctx.fillRect(x + s - 3, y + 1, 3, s - 1);
    } else {
        ctx.fillStyle = MAZE.hedgeDeep;
        ctx.fillRect(x + s - 2, y + 2, 2, s - 3);
    }

    if (!sDown) {
        ctx.fillStyle = MAZE.hedgeBottom;
        ctx.fillRect(x + 1, y + s - 3, s - 2, 2);
    }

    if (!wN) {
        ctx.fillStyle = MAZE.hedgeSide;
        ctx.fillRect(x, y + 1, 2, s - 2);
    }

    const m = (col * 7 + row * 11) & 3;
    if (m === 0) {
        ctx.fillStyle = MAZE.hedgeTop[0];
        ctx.fillRect(x + 10, y + 12, 2, 2);
        ctx.fillRect(x + 20, y + 18, 2, 2);
    }
}

function drawMap() {
    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const x = col * TILE_SIZE;
            const y = row * TILE_SIZE;
            if (isWall(row, col)) {
                drawHedgeCell(col, row, x, y);
            } else {
                drawGrassCell(col, row, x, y);
            }
        }
    }
}

function drawGoal() {
    if (sprites.goal) {
        const goalFrames = Math.max(1, spriteFrames.goal);
        const goalFrameW = Math.floor(sprites.goal.width / goalFrames);
        const goalFrameH = sprites.goal.height;

        ctx.drawImage(
            sprites.goal,
            0, 0, goalFrameW, goalFrameH,
            goal.x, goal.y, TILE_SIZE, TILE_SIZE
        );
        return;
    }

    ctx.fillStyle = "#ff4d6d";
    ctx.fillRect(goal.x + 8, goal.y + 4, 16, 20);
}

function drawPlayer() {
    if (!sprites.player) {
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#ff7ab6';
        ctx.fill();
        ctx.closePath();
        return;
    }

    const drawSize = TILE_SIZE;
    const drawX = player.x - drawSize / 2;
    const drawY = player.y - drawSize / 2;

    ctx.drawImage(
        sprites.player,
        0, 0, sprites.player.width, sprites.player.height,
        drawX, drawY, drawSize, drawSize
    );
}

function drawFogOfWar() {
    if (gameFinished || loveCelebration) return;

    const outerRadius = 118;
    const innerRadius = 32;

    ctx.globalCompositeOperation = 'source-over';
    let radGrad = ctx.createRadialGradient(player.x, player.y, innerRadius, player.x, player.y, outerRadius);
    radGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    radGrad.addColorStop(1, 'rgba(0, 0, 0, 0.99)');

    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function gameLoop() {
    const now = performance.now();
    const dt = lastFrameTs ? Math.min(50, now - lastFrameTs) : 16;
    lastFrameTs = now;

    if (!gameFinished) {
        updatePlayer();
        checkWin();
    }
    updateHearts(dt);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawMap();
    drawGoal();
    drawPlayer();
    drawLoveOverlay();
    drawFogOfWar();

    requestAnimationFrame(gameLoop);
}

gameLoop();


const letterText = `Todo lo que quiero y deseo de ti son esas cosas cotidianas contigo, hablarte, escucharte, imaginarte cerca, hasta el olor de tu cuerpo como si nunca se fuera. Te amo como no te lo puedes imaginar, de una forma que a veces duele solo de pensar en no escuchar tu voz. Te amo con todo, con lo bueno y lo malo, con tu caos, tus errores, tus dones, cuando explotas y cuando cantas, tanto es mi amor por ti que si el universo supiera cuánto te amo se quedaría pequeño.

Espero me sigas aguantando así como este año, amor, y que podamos seguir construyendo algo que nos llene el alma de ternura y amor, porque si soy sincero es algo que no quiero perder. Por eso te pido que amarres tu alma a la mía, porque solo deseo ser parte de ti, soy completamente tuyo, sin orgullo y sin ego, y quiero que seas mía, hasta desaparecer juntos con el paso de los años.

Me parece increíble poder amarte así, aunque no pueda tocarte ni besarte, porque con solo hablar contigo, escucharte, bromear y reír, me llenas de una felicidad donde las mariposas nunca desaparecen.`;

function typeWriter(text, i, fnCallback) {
    if (i === 0) {
        document.getElementById("typewriter-text").innerHTML = "";
        document.getElementById("typewriter-text").classList.add("typing-cursor");
    }

    if (i < text.length) {
        let char = text.charAt(i);
        if (char === '\n') {
            document.getElementById("typewriter-text").innerHTML += '<br>';
        } else {
            document.getElementById("typewriter-text").innerHTML += char;
        }
        setTimeout(function () {
            typeWriter(text, i + 1, fnCallback)
        }, 40);
    } else {
        document.getElementById("typewriter-text").classList.remove("typing-cursor");
        if (typeof fnCallback == 'function') {
            setTimeout(fnCallback, 500);
        }
    }
}

function openLetterModal() {
    const modal = document.getElementById('letter-modal');
    const closeBtn = document.getElementById("close-modal-btn");
    modal.classList.remove('hidden');
    closeBtn.style.display = "none";
    typeWriter(letterText, 0, () => {
        closeBtn.style.display = "inline-block";
    });
}
