
document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    // UI Elements
    const startBtn = document.getElementById("startBtn");
    const pauseBtn = document.getElementById("pauseBtn");
    const saveBtn = document.getElementById("saveBtn");
    const loadBtn = document.getElementById("loadBtn");
    const resetBtn = document.getElementById("resetBtn");
    const backBtn = document.getElementById("backBtn");

    const displayPlayer = document.getElementById("displayPlayer");
    const displayScore = document.getElementById("displayScore");
    const displayHits = document.getElementById("displayHits");
    const displayMisses = document.getElementById("displayMisses");
    const displayTimeLeft = document.getElementById("displayTimeLeft");
    const displayDifficulty = document.getElementById("displayDifficulty");
    const displayGameLength = document.getElementById("displayGameLength");
    const displayTheme = document.getElementById("displayTheme");
    const displayBestScore = document.getElementById("displayBestScore");

    const difficultySelect = document.getElementById("difficultySelect");

    const messageArea = document.getElementById("messageArea");
    const logArea = document.getElementById("logArea");
    const targetArea = document.getElementById("targetArea");

    const defaultSettings = {
        playerName: "Player",
        difficulty: "medium",
        length: 30,
        theme: "classic",
        soundEnabled: true,
        doublePoints: false,
        bonusTargets: true
    };

    let settings = { ...defaultSettings };

    try {
        const saved = localStorage.getItem("launcherSettings");
        if (saved) {
            settings = { ...defaultSettings, ...JSON.parse(saved) };
        }
    } catch (error) {
        console.log("Settings could not load.");
    }

    const difficultyMap = {
        easy: { size: 70, visibleMs: 1500, spawnMs: 1600, points: 1 },
        medium: { size: 50, visibleMs: 1000, spawnMs: 1200, points: 2 },
        hard: { size: 35, visibleMs: 650, spawnMs: 850, points: 3 }
    };


    function applyDifficulty(newDiff) {
        if (!difficultyMap[newDiff]) return;

        settings.difficulty = newDiff;

        // Update launcher settings too (so next game keeps difficulty)
        try {
            const saved = localStorage.getItem("launcherSettings");
            const base = saved ? JSON.parse(saved) : {};
            localStorage.setItem("launcherSettings", JSON.stringify({ ...base, difficulty: newDiff }));
        } catch (e) {}

        if (difficultySelect) {
            difficultySelect.value = newDiff;
        }

        updateDisplay();
        messageArea.textContent = `Difficulty set to ${newDiff}.`;
        log(`Difficulty changed to ${newDiff}.`);

        // If game is running, restart spawn interval using new speed
        if (running) {
            clearInterval(spawnInterval);
            spawnInterval = setInterval(spawnTarget, difficultyMap[settings.difficulty].spawnMs);
            spawnTarget();
        }
    }


    let score = 0;
    let hits = 0;
    let misses = 0;
    let timeLeft = settings.length;

    let running = false;
    let paused = false;

    let spawnInterval;
    let timerInterval;
    let hideTimeout;

    const ballColours = [
        "#ff3b30",
        "#00f7ff",
        "#ffd60a",
        "#34c759",
        "#ff00ff",
        "#ffffff",
        "#ff9500"
    ];

    let currentColour = 0;

    const target = document.createElement("div");
    target.className = "target";
    target.style.display = "none";
    targetArea.appendChild(target);

    function updateTheme() {
        document.body.classList.remove("theme-classic", "theme-neon", "theme-space");
        document.body.classList.add(`theme-${settings.theme}`);

        target.classList.remove("classic", "neon", "space");
        target.classList.add(settings.theme);

        displayTheme.textContent = settings.theme;
    }

    function updateDisplay() {
        displayPlayer.textContent = settings.playerName;
        displayScore.textContent = score;
        displayHits.textContent = hits;
        displayMisses.textContent = misses;
        displayTimeLeft.textContent = `${timeLeft} s`;
        displayDifficulty.textContent = settings.difficulty;
        displayGameLength.textContent = `${settings.length} s`;
        displayBestScore.textContent = getBestScore();
    }

    function log(message) {
        const item = document.createElement("div");
        item.textContent = message;
        logArea.prepend(item);
    }

    function getBestScore() {
        return localStorage.getItem("bestScore") || 0;
    }

    function saveBestScore() {
        const best = Number(getBestScore());

        if (score > best) {
            localStorage.setItem("bestScore", score);
        }
    }

    function randomPosition(size) {
        const maxX = targetArea.clientWidth - size;
        const maxY = targetArea.clientHeight - size;

        return {
            x: Math.floor(Math.random() * maxX),
            y: Math.floor(Math.random() * maxY)
        };
    }

    function placeTarget() {
        const diff = difficultyMap[settings.difficulty];
        const pos = randomPosition(diff.size);

        target.style.width = `${diff.size}px`;
        target.style.height = `${diff.size}px`;
        target.style.left = `${pos.x}px`;
        target.style.top = `${pos.y}px`;
        target.style.display = "block";
        target.style.opacity = "1";
    }

    function spawnTarget() {
        if (!running || paused) return;

        placeTarget();

        clearTimeout(hideTimeout);

        hideTimeout = setTimeout(() => {
            target.style.opacity = "0";
        }, difficultyMap[settings.difficulty].visibleMs);
    }

    function startGame() {
        running = true;
        paused = false;

        score = 0;
        hits = 0;
        misses = 0;
        timeLeft = settings.length;

        updateDisplay();
        updateTheme();

        messageArea.textContent = "Game started!";
        log("Game started.");

        spawnTarget();

        spawnInterval = setInterval(
            spawnTarget,
            difficultyMap[settings.difficulty].spawnMs
        );

        timerInterval = setInterval(() => {
            if (paused) return;

            timeLeft--;
            updateDisplay();

            if (timeLeft <= 0) {
                endGame();
            }
        }, 1000);

        startBtn.disabled = true;
    }

    function endGame() {
        running = false;

        clearInterval(spawnInterval);
        clearInterval(timerInterval);

        target.style.display = "none";

        saveBestScore();
        updateDisplay();

        messageArea.textContent = `Game Over! Final Score: ${score}`;
        log(`Final Score: ${score}`);

        alert(`Game Over!\nYour Score: ${score}`);

        startBtn.disabled = false;
    }

    function resetGame() {
        running = false;
        paused = false;

        clearInterval(spawnInterval);
        clearInterval(timerInterval);

        score = 0;
        hits = 0;
        misses = 0;
        timeLeft = settings.length;

        target.style.display = "none";

        updateDisplay();

        messageArea.textContent = "Game reset.";
        log("Game reset.");

        startBtn.disabled = false;
    }

    function pauseGame() {
        if (!running) return;

        paused = !paused;

        pauseBtn.textContent = paused ? "Resume" : "Pause";

        messageArea.textContent = paused ? "Game paused." : "Game resumed.";
    }

    target.addEventListener("click", (event) => {
        event.stopPropagation();

        if (!running || paused) return;

        currentColour++;
        if (currentColour >= ballColours.length) {
            currentColour = 0;
        }

        target.style.background = ballColours[currentColour];

        score += settings.doublePoints ? 2 : 1;
        hits++;

        target.classList.add("hit-animation");

        setTimeout(() => {
            target.classList.remove("hit-animation");
        }, 200);

        updateDisplay();

        messageArea.textContent = "Target hit!";
        log(`Hit! Score: ${score}`);

        spawnTarget();
    });

    targetArea.addEventListener("click", (event) => {
        if (!running || paused) return;

        if (event.target === target) return;

        misses++;
        score = Math.max(0, score - 1);

        updateDisplay();

        messageArea.textContent = "Miss!";
        log("Miss!");
    });

    function saveSession() {
        const data = {
            settings,
            score,
            hits,
            misses,
            timeLeft
        };

        localStorage.setItem("targetClickSave", JSON.stringify(data));

        messageArea.textContent = "Session saved.";
    }

    function loadSession() {
        const raw = localStorage.getItem("targetClickSave");

        if (!raw) return;

        const data = JSON.parse(raw);

        settings = { ...defaultSettings, ...data.settings };

        applyDifficulty(settings.difficulty);

        score = data.score;
        hits = data.hits;
        misses = data.misses;
        timeLeft = data.timeLeft;

        updateTheme();
        updateDisplay();

        messageArea.textContent = "Session loaded.";
    }

    startBtn?.addEventListener("click", startGame);
    pauseBtn?.addEventListener("click", pauseGame);
    saveBtn?.addEventListener("click", saveSession);
    loadBtn?.addEventListener("click", loadSession);
    resetBtn?.addEventListener("click", resetGame);

    difficultySelect?.addEventListener("change", (e) => {
        applyDifficulty(e.target.value);
    });

    backBtn?.addEventListener("click", () => {
        window.location.href = "index.html";
    });

    updateTheme();
    updateDisplay();

    if (difficultySelect) {
        difficultySelect.value = settings.difficulty;
    }
});
