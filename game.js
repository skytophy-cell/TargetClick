// ...existing code...
document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    // UI elements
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

    const messageArea = document.getElementById("messageArea");
    const logArea = document.getElementById("logArea");
    const targetArea = document.getElementById("targetArea");

    if (!targetArea) {
        console.error("Missing #targetArea element in HTML.");
        return;
    }

    // Make sure target area is positioned so absolute targets work
    if (getComputedStyle(targetArea).position === "static") {
        targetArea.style.position = "relative";
    }

    // Settings (try to read launcher settings from localStorage if available)
    const defaultSettings = {
        playerName: "Player",
        difficulty: "medium",
        length: 30,
        theme: "classic",
        soundEnabled: true,
        doublePoints: false,
        bonusTargets: true
    };

    let settings = defaultSettings;
    try {
        const ls = localStorage.getItem("launcherSettings");
        if (ls) {
            settings = Object.assign({}, defaultSettings, JSON.parse(ls));
        }
    } catch (e) {
        console.warn("Failed to read launcherSettings:", e);
    }

    // Difficulty mapping
    const difficultyMap = {
        easy:   { size: 60, visibleMs: 1200, spawnMs: 1400, points: 1 },
        medium: { size: 40, visibleMs: 800, spawnMs: 1000, points: 1 },
        hard:   { size: 28, visibleMs: 500, spawnMs: 700, points: 1 }
    };

    // Game state
    let score = 0;
    let hits = 0;
    let misses = 0;
    let timeLeft = settings.length;
    let running = false;
    let paused = false;

    let spawnIntervalId = null;
    let countdownIntervalId = null;
    let hideTimeoutId = null;

    // A single circular target element reused
    const targetEl = document.createElement("div");
    targetEl.className = "target";
    targetEl.style.position = "absolute";
    targetEl.style.display = "none";
    // explicit visual styles for a small circle target
    targetEl.style.borderRadius = "50%";
    targetEl.style.background = "#e74c3c"; // red-ish
    targetEl.style.boxShadow = "0 2px 6px rgba(0,0,0,0.35)";
    targetEl.style.cursor = "pointer";
    targetEl.style.zIndex = "10";
 targetEl.style.transition = "left 3s linear, top 3s linear, opacity 0.5s linear";
    targetArea.appendChild(targetEl);

    // Initialize UI with settings
    function refreshDisplay() {
        displayPlayer.textContent = settings.playerName || "-";
        displayDifficulty.textContent = settings.difficulty;
        displayGameLength.textContent = settings.length + " s";
        displayTheme.textContent = settings.theme;
        displayScore.textContent = String(score);
        displayHits.textContent = String(hits);
        displayMisses.textContent = String(misses);
        displayTimeLeft.textContent = String(timeLeft) + " s";
        displayBestScore.textContent = getBestScore();
    }
    refreshDisplay();

    // Helpers
    function log(msg) {
        const time = new Date().toLocaleTimeString();
        const entry = document.createElement("div");
        entry.textContent = `[${time}] ${msg}`;
        logArea.prepend(entry);
    }

    function getBestScore() {
        const cookie = document.cookie.split(";").map(s => s.trim()).find(s => s.startsWith("bestScore="));
        if (!cookie) return "0";
        return cookie.split("=")[1] || "0";
    }
    function setBestScore(val) {
        const days = 365;
        const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
        document.cookie = `bestScore=${val}; expires=${expires}; path=/`;
        displayBestScore.textContent = String(val);
    }

    function readDifficulty() {
        return difficultyMap[settings.difficulty] || difficultyMap.medium;
    }

    // Random placement inside targetArea
    function placeTarget(size) {
        const areaW = targetArea.clientWidth;
        const areaH = targetArea.clientHeight;

        const maxLeft = Math.max(0, areaW - size);
        const maxTop = Math.max(0, areaH - size);

        const left = Math.floor(Math.random() * (maxLeft + 1));
        const top = Math.floor(Math.random() * (maxTop + 1));

        targetEl.style.width = size + "px";
        targetEl.style.height = size + "px";
        targetEl.style.left = left + "px";
        targetEl.style.top = top + "px";
        targetEl.style.opacity = "1";
        targetEl.style.display = "block";
    }

    // Spawn / move target
    function spawnTarget() {
        if (!running || paused) return;
        const diff = readDifficulty();
        placeTarget(diff.size);

        clearTimeout(hideTimeoutId);
        hideTimeoutId = setTimeout(() => {
            // fade and hide after visibleMs
            targetEl.style.opacity = "0";
            setTimeout(() => {
                if (!running) return;
                targetEl.style.display = "none";
            }, 140);
        }, diff.visibleMs);
    }

    // Start, pause, reset, end
    function startGame() {
        if (running) return;
        running = true;
        paused = false;

        score = 0;
        hits = 0;
        misses = 0;
        timeLeft = settings.length;

        refreshDisplay();
        messageArea.textContent = "Game started. Click the circle targets!";
        log("Game started.");

        // spawn immediately and then on interval
        spawnTarget();
        const spawnMs = readDifficulty().spawnMs;
        clearInterval(spawnIntervalId);
        spawnIntervalId = setInterval(spawnTarget, spawnMs);

        clearInterval(countdownIntervalId);
        countdownIntervalId = setInterval(() => {
            if (paused) return;
            timeLeft--;
            displayTimeLeft.textContent = timeLeft + " s";
            if (timeLeft <= 0) endGame();
        }, 1000);

        startBtn.disabled = true;
    }

    function pauseResumeGame() {
        if (!running) return;
        paused = !paused;
        messageArea.textContent = paused ? "Paused." : "Resumed.";
        log(paused ? "Game paused." : "Game resumed.");
        pauseBtn.textContent = paused ? "Resume" : "Pause / Resume";
        if (!paused) {
            // ensure target is visible or moved
            spawnTarget();
        } else {
            // hide target while paused
            targetEl.style.display = "none";
        }
    }

    function resetGame() {
        running = false;
        paused = false;

        clearInterval(spawnIntervalId);
        clearInterval(countdownIntervalId);
        clearTimeout(hideTimeoutId);

        spawnIntervalId = null;
        countdownIntervalId = null;
        hideTimeoutId = null;

        score = 0;
        hits = 0;
        misses = 0;
        timeLeft = settings.length;

        targetEl.style.display = "none";
        messageArea.textContent = "Game reset. Click Start Game when ready.";
        log("Game reset.");
        startBtn.disabled = false;
        pauseBtn.textContent = "Pause / Resume";
        refreshDisplay();
    }

    function endGame() {
        running = false;
        paused = false;

        clearInterval(spawnIntervalId);
        clearInterval(countdownIntervalId);
        clearTimeout(hideTimeoutId);

        spawnIntervalId = null;
        countdownIntervalId = null;
        hideTimeoutId = null;

        targetEl.style.display = "none";

        messageArea.textContent = `Game over. Final score: ${score}`;
        log(`Game ended. Final score: ${score}`);

        // update best score cookie
        const best = parseInt(getBestScore() || "0", 10);
        if (score > best) {
            setBestScore(score);
            log("New best score: " + score);
        }

        startBtn.disabled = false;
        alert("Game over. Final score: " + score);
        refreshDisplay();
    }

    // Click handlers
    targetEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (!running || paused) return;

        const diff = readDifficulty();
        const points = settings.doublePoints ? diff.points * 2 : diff.points;
        score += points;
        hits++;
        displayScore.textContent = String(score);
        displayHits.textContent = String(hits);
        messageArea.textContent = "Hit! +" + points;
        log(`Hit (+${points}). Score: ${score}`);

        // move immediately to new position
        clearTimeout(hideTimeoutId);
        spawnTarget();
    });

    targetArea.addEventListener("click", (ev) => {
        // clicks on target are stopped above; anything else is a miss
        if (!running || paused) return;
        if (ev.target === targetEl || targetEl.contains(ev.target)) return;

        misses++;
        score = Math.max(0, score - 1);
        displayMisses.textContent = String(misses);
        displayScore.textContent = String(score);
        messageArea.textContent = "Miss!";
        log("Miss (-1). Score: " + score);
    });

    // Save / load session (localStorage)
    function saveSession() {
        const session = {
            settings,
            score, hits, misses, timeLeft, running, paused,
            timestamp: Date.now()
        };
        try {
            localStorage.setItem("targetClickSavedSession", JSON.stringify(session));
            messageArea.textContent = "Session saved.";
            log("Session saved.");
        } catch (e) {
            console.error("Save failed", e);
            messageArea.textContent = "Save failed.";
        }
    }

    function loadSession() {
        try {
            const raw = localStorage.getItem("targetClickSavedSession");
            if (!raw) {
                messageArea.textContent = "No saved session found.";
                return;
            }
            const session = JSON.parse(raw);
            settings = Object.assign({}, defaultSettings, session.settings || {});
            score = session.score || 0;
            hits = session.hits || 0;
            misses = session.misses || 0;
            timeLeft = session.timeLeft || settings.length;
            running = false; // loaded session does not auto-start
            paused = session.paused || false;

            targetEl.style.display = "none";

            messageArea.textContent = "Session loaded. Click Start to continue.";
            log("Session loaded.");
            refreshDisplay();
        } catch (e) {
            console.error("Load failed", e);
            messageArea.textContent = "Load failed.";
        }
    }

    // Back to settings / launcher
    function backToSettings() {
        // Try to go back to a known launcher page (index.html)
        // If that doesn't exist, fallback to history.back()
        if (location.origin && location.pathname) {
            // same folder index.html likely exists
            const base = location.pathname.replace(/[^/]*$/, "");
            location.href = base + "index.html";
        } else {
            history.back();
        }
    }

    // Button bindings
    startBtn.addEventListener("click", startGame);
    pauseBtn.addEventListener("click", pauseResumeGame);
    saveBtn.addEventListener("click", saveSession);
    loadBtn.addEventListener("click", loadSession);
    resetBtn.addEventListener("click", resetGame);
    backBtn.addEventListener("click", backToSettings);

    // Expose a small API to console for debugging
    window._targetClick = {
        startGame, resetGame, spawnTarget, getState: () => ({ score, hits, misses, timeLeft, running, paused })
    };
});