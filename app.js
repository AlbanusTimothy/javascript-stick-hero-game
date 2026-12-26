
// Extend the base functionality of JavaScript
Array.prototype.last = function () {
    return this[this.length - 1];
};

// A sine function that accepts degrees instead of radians
Math.sinus = function (degrees) {
    return Math.sin((degrees / 180) * Math.PI);
};

// Game data
let phase = "waiting";
let lastTimestamp;

let heroX;
let heroY;
let sceneOffset;

let platforms = [];
let sticks = [];
let trees = [];

let score = 0;

// Configuration
const canvasWidth = 375;
const canvasHeight = 375;
const platformHeight = 100;
const heroDistanceFromEdge = 10;
const paddingX = 100;
const perfectAreaSize = 10;

const backgroundSpeedMultiplier = 0.2;

const hill1BaseHeight = 100;
const hill1Amplitude = 10;
const hill1Stretch = 1;

const hill2BaseHeight = 70;
const hill2Amplitude = 20;
const hill2Stretch = 0.5;

const stretchingSpeed = 4;
const turningSpeed = 4;
const walkingSpeed = 4;
const transitionSpeed = 2;
const fallingSpeed = 2;

const heroWidth = 17;
const heroHeight = 30;

// Canvas
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// HTML elements
const introductionElement = document.getElementById("introduction");
const perfectElement = document.getElementById("perfect");
const restartButton = document.getElementById("restart");
const scoreElement = document.getElementById("score");

// Set canvas size
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    draw();
}

// Reset the game
function resetGame() {
    phase = "waiting";
    lastTimestamp = undefined;
    sceneOffset = 0;
    score = 0;

    introductionElement.style.opacity = 1;
    perfectElement.style.opacity = 0;
    restartButton.style.display = "none";
    scoreElement.innerText = score;

    platforms = [{ x: 50, w: 50 }];

    generatePlatform();
    generatePlatform();
    generatePlatform();
    generatePlatform();

    sticks = [{
        x: platforms[0].x + platforms[0].w,
        length: 0,
        rotation: 0
    }];

    trees = [];

    for (let i = 0; i < 5; i++) {
        generateTree();
    }

    heroX = platforms[0].x + platforms[0].w - heroDistanceFromEdge;
    heroY = 0;

    draw();
}

// Generate trees
function generateTree() {
    const minimumGap = 30;
    const maximumGap = 150;

    const lastTree = trees.last();
    const furthestX = lastTree ? lastTree.x : 0;

    const x =
        furthestX +
        minimumGap +
        Math.floor(Math.random() * (maximumGap - minimumGap));

    const treeColors = ["#6d8821", "#8fac34", "#98b333"];
    const color = treeColors[Math.floor(Math.random() * treeColors.length)];

    trees.push({ x, color });
}

// Generate platforms
function generatePlatform() {
    const minimumGap = 40;
    const maximumGap = 200;
    const minimumWidth = 20;
    const maximumWidth = 100;

    const lastPlatform = platforms.last();
    const furthestX = lastPlatform.x + lastPlatform.w;

    const x =
        furthestX +
        minimumGap +
        Math.floor(Math.random() * (maximumGap - minimumGap));

    const w =
        minimumWidth +
        Math.floor(Math.random() * (maximumWidth - minimumWidth));

    platforms.push({ x, w });
}

// Start the game
function startGame() {
    if (phase !== "waiting") return;

    lastTimestamp = undefined;
    introductionElement.style.opacity = 0;
    phase = "stretching";

    window.requestAnimationFrame(animate);
}

// Pointer controls
window.addEventListener("pointerdown", function (event) {
    if (event.target === restartButton) return;

    if (phase === "waiting") {
        event.preventDefault();
        startGame();
    }
});

window.addEventListener("pointerup", function () {
    if (phase === "stretching") {
        phase = "turning";
    }
});

// Keyboard controls
window.addEventListener("keydown", function (event) {
    if (event.code === "Space") {
        event.preventDefault();

        if (phase === "gameover") {
            resetGame();
        } else if (phase === "waiting") {
            startGame();
        }
    }
});

// Resize canvas
window.addEventListener("resize", resizeCanvas);

// Main game loop
function animate(timestamp) {
    if (phase === "waiting" || phase === "gameover") return;

    if (!lastTimestamp) {
        lastTimestamp = timestamp;
        window.requestAnimationFrame(animate);
        return;
    }

    const deltaTime = timestamp - lastTimestamp;

    switch (phase) {
        case "stretching": {
            sticks.last().length += deltaTime / stretchingSpeed;
            break;
        }

        case "turning": {
            sticks.last().rotation += deltaTime / turningSpeed;

            if (sticks.last().rotation >= 90) {
                sticks.last().rotation = 90;

                const [nextPlatform, perfectHit] =
                    thePlatformTheStickHits();

                if (nextPlatform) {
                    score += perfectHit ? 2 : 1;
                    scoreElement.innerText = score;

                    if (perfectHit) {
                        perfectElement.style.opacity = 1;

                        setTimeout(() => {
                            perfectElement.style.opacity = 0;
                        }, 1000);
                    }

                    generatePlatform();
                    generateTree();
                    generateTree();
                }

                phase = "walking";
            }

            break;
        }

        case "walking": {
            heroX += deltaTime / walkingSpeed;

            const [nextPlatform] = thePlatformTheStickHits();

            if (nextPlatform) {
                const maxHeroX =
                    nextPlatform.x +
                    nextPlatform.w -
                    heroDistanceFromEdge;

                if (heroX >= maxHeroX) {
                    heroX = maxHeroX;
                    phase = "transitioning";
                }
            } else {
                const maxHeroX =
                    sticks.last().x +
                    sticks.last().length +
                    heroWidth;

                if (heroX >= maxHeroX) {
                    heroX = maxHeroX;
                    phase = "falling";
                }
            }

            break;
        }

        case "transitioning": {
            sceneOffset += deltaTime / transitionSpeed;

            const [nextPlatform] = thePlatformTheStickHits();

            if (
                nextPlatform &&
                sceneOffset >
                    nextPlatform.x + nextPlatform.w - paddingX
            ) {
                sticks.push({
                    x: nextPlatform.x + nextPlatform.w,
                    length: 0,
                    rotation: 0
                });

                phase = "waiting";
            }

            break;
        }

        case "falling": {
            if (sticks.last().rotation < 180) {
                sticks.last().rotation += deltaTime / turningSpeed;
            }

            heroY += deltaTime / fallingSpeed;

            const maxHeroY =
                platformHeight +
                100 +
                (window.innerHeight - canvasHeight) / 2;

            if (heroY > maxHeroY) {
                phase = "gameover";
                restartButton.style.display = "block";
                return;
            }

            break;
        }

        default:
            throw new Error("Wrong game phase: " + phase);
    }

    draw();

    lastTimestamp = timestamp;
    window.requestAnimationFrame(animate);
}

// Find the platform hit by the stick
function thePlatformTheStickHits() {
    if (sticks.last().rotation !== 90) {
        throw new Error(
            `Stick is ${sticks.last().rotation} degrees`
        );
    }

    const stickFarX =
        sticks.last().x + sticks.last().length;

    const platform = platforms.find(
        (item) =>
            item.x < stickFarX &&
            stickFarX < item.x + item.w
    );

    if (!platform) {
        return [undefined, false];
    }

    const perfectHit =
        platform.x +
            platform.w / 2 -
            perfectAreaSize / 2 <
            stickFarX &&
        stickFarX <
            platform.x +
                platform.w / 2 +
                perfectAreaSize / 2;

    return [platform, perfectHit];
}

// Draw the complete game
function draw() {
    ctx.save();

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();

    ctx.translate(
        (canvas.width - canvasWidth) / 2 - sceneOffset,
        (canvas.height - canvasHeight) / 2
    );

    drawPlatforms();
    drawHero();
    drawSticks();

    ctx.restore();
}

// Restart button
restartButton.addEventListener("click", function (event) {
    event.preventDefault();
    resetGame();
});

// Draw platforms
function drawPlatforms() {
    platforms.forEach(({ x, w }) => {
        ctx.fillStyle = "#222";

        ctx.fillRect(
            x,
            canvasHeight - platformHeight,
            w,
            platformHeight + (canvas.height - canvasHeight) / 2
        );

        // Draw the perfect landing area on upcoming platforms
        if (x > sticks.last().x) {
            ctx.fillStyle = "#e74c3c";

            ctx.fillRect(
                x + w / 2 - perfectAreaSize / 2,
                canvasHeight - platformHeight,
                perfectAreaSize,
                perfectAreaSize
            );
        }
    });
}

// Draw hero
function drawHero() {
    ctx.save();

    ctx.fillStyle = "#111";

    ctx.translate(
        heroX - heroWidth / 2,
        heroY + canvasHeight - platformHeight - heroHeight / 2
    );

    // Body
    drawRoundedRect(
        -heroWidth / 2,
        -heroHeight / 2,
        heroWidth,
        heroHeight - 4,
        5
    );

    // Legs
    const legDistance = 5;

    ctx.beginPath();
    ctx.arc(legDistance, 11.5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-legDistance, 11.5, 3, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.beginPath();
    ctx.fillStyle = "white";
    ctx.arc(5, -7, 3, 0, Math.PI * 2);
    ctx.fill();

    // Headband
    ctx.fillStyle = "red";
    ctx.fillRect(-heroWidth / 2 - 1, -12, heroWidth + 2, 4.5);

    ctx.beginPath();
    ctx.moveTo(-9, 14.5);
    ctx.lineTo(-17, -18.5);
    ctx.lineTo(-14, -8.5);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-10, -10.5);
    ctx.lineTo(-15, -3.5);
    ctx.lineTo(-5, -7);
    ctx.fill();

    ctx.restore();
}

// Draw rounded rectangle
function drawRoundedRect(x, y, width, height, radius) {
    ctx.beginPath();

    ctx.moveTo(x, y + radius);
    ctx.lineTo(x, y + height - radius);

    ctx.arcTo(
        x,
        y + height,
        x + radius,
        y + height,
        radius
    );

    ctx.lineTo(x + width - radius, y + height);

    ctx.arcTo(
        x + width,
        y + height,
        x + width,
        y + height - radius,
        radius
    );

    ctx.lineTo(x + width, y + radius);

    ctx.arcTo(
        x + width,
        y,
        x + width - radius,
        y,
        radius
    );

    ctx.lineTo(x + radius, y);

    ctx.arcTo(
        x,
        y,
        x,
        y + radius,
        radius
    );

    ctx.fill();
}

// Draw sticks
function drawSticks() {
    sticks.forEach((stick) => {
        ctx.save();

        ctx.translate(
            stick.x,
            canvasHeight - platformHeight
        );

        ctx.rotate((Math.PI / 180) * stick.rotation);

        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#222";

        ctx.moveTo(0, 0);
        ctx.lineTo(0, -stick.length);
        ctx.stroke();

        ctx.restore();
    });
}

// Draw background
function drawBackground() {
    const gradient = ctx.createLinearGradient(
        0,
        0,
        0,
        canvas.height
    );

    gradient.addColorStop(0, "#bbd691");
    gradient.addColorStop(1, "#fef1e1");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawHill(
        hill1BaseHeight,
        hill1Amplitude,
        hill1Stretch,
        "#95c629"
    );

    drawHill(
        hill2BaseHeight,
        hill2Amplitude,
        hill2Stretch,
        "#659f1c"
    );

    trees.forEach((tree) => {
        drawTree(tree.x, tree.color);
    });
}

// Draw hills
function drawHill(baseHeight, amplitude, stretch, color) {
    ctx.beginPath();

    ctx.moveTo(0, canvas.height);
    ctx.lineTo(
        0,
        getHillY(0, baseHeight, amplitude, stretch)
    );

    for (let i = 0; i <= canvas.width; i++) {
        ctx.lineTo(
            i,
            getHillY(i, baseHeight, amplitude, stretch)
        );
    }

    ctx.lineTo(canvas.width, canvas.height);

    ctx.fillStyle = color;
    ctx.fill();
}

// Draw trees
function drawTree(x, color) {
    ctx.save();

    ctx.translate(
        -sceneOffset * backgroundSpeedMultiplier +
            x * hill1Stretch,
        getTreeY(x, hill1BaseHeight, hill1Amplitude)
    );

    const treeTrunkHeight = 5;
    const treeTrunkWidth = 2;
    const treeCrownHeight = 25;
    const treeCrownWidth = 10;

    // Trunk
    ctx.fillStyle = "#7d833c";

    ctx.fillRect(
        -treeTrunkWidth / 2,
        -treeTrunkHeight,
        treeTrunkWidth,
        treeTrunkHeight
    );

    // Crown
    ctx.beginPath();

    ctx.moveTo(-treeCrownWidth / 2, -treeTrunkHeight);

    ctx.lineTo(
        0,
        -(treeTrunkHeight + treeCrownHeight)
    );

    ctx.lineTo(
        treeCrownWidth / 2,
        -treeTrunkHeight
    );

    ctx.fillStyle = color;
    ctx.fill();

    ctx.restore();
}

// Calculate hill position
function getHillY(windowX, baseHeight, amplitude, stretch) {
    const sineBaseY = canvas.height - baseHeight;

    return (
        Math.sinus(
            (sceneOffset * backgroundSpeedMultiplier + windowX) *
                stretch
        ) *
            amplitude +
        sineBaseY
    );
}

// Calculate tree position
function getTreeY(x, baseHeight, amplitude) {
    const sineBaseY = canvas.height - baseHeight;

    return Math.sinus(x) * amplitude + sineBaseY;
}

// Initialize game
resizeCanvas();
resetGame();
