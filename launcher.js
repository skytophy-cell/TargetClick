document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const form = document.getElementById("setupForm");

  const playerNameInput = document.getElementById("playerName");
  const difficultySelect = document.getElementById("difficulty");
  const gameLengthSelect = document.getElementById("gameLength");

  const soundEnabledCheck = document.getElementById("soundEnabled");
  const doublePointsCheck = document.getElementById("doublePoints");
  const bonusTargetsCheck = document.getElementById("bonusTargets");

  const openGameBtn = document.getElementById("openGameBtn");
  const saveSettingsBtn = document.getElementById("saveSettingsBtn");
  const loadSettingsBtn = document.getElementById("loadSettingsBtn");
  const resetSettingsBtn = document.getElementById("resetSettingsBtn");

  const previewText = document.getElementById("previewText");

  const defaultSettings = {
    playerName: "Player",
    difficulty: "medium",
    length: 30,
    theme: "classic",
    soundEnabled: true,
    doublePoints: false,
    bonusTargets: true
  };

  function getSelectedTheme() {
    const themeRadio = document.querySelector("input[name='theme']:checked");
    return themeRadio ? themeRadio.value : "classic";
  }

  function setSelectedTheme(theme) {
    const radio = document.querySelector(`input[name='theme'][value='${theme}']`);
    if (radio) radio.checked = true;
  }

  function getCurrentSettings() {
    return {
      playerName: playerNameInput.value.trim() || "Player",
      difficulty: difficultySelect.value,
      length: Number(gameLengthSelect.value),
      theme: getSelectedTheme(),
      soundEnabled: soundEnabledCheck.checked,
      doublePoints: doublePointsCheck.checked,
      bonusTargets: bonusTargetsCheck.checked
    };
  }

  function updatePreview() {
    const s = getCurrentSettings();
    previewText.textContent =
      `Player: ${s.playerName} | Difficulty: ${s.difficulty} | Length: ${s.length}s | Theme: ${s.theme} | Sound: ${s.soundEnabled ? "On" : "Off"} | Double Points: ${s.doublePoints ? "Yes" : "No"} | Bonus Targets: ${s.bonusTargets ? "On" : "Off"}`;
  }

  function saveSettings() {
    const s = getCurrentSettings();
    localStorage.setItem("launcherSettings", JSON.stringify(s));
    updatePreview();
    alert("Settings saved!");
  }

  function loadSettings() {
    const raw = localStorage.getItem("launcherSettings");
    if (!raw) {
      alert("No saved settings found.");
      return;
    }

    try {
      const s = JSON.parse(raw);

      playerNameInput.value = s.playerName ?? defaultSettings.playerName;
      difficultySelect.value = s.difficulty ?? defaultSettings.difficulty;
      gameLengthSelect.value = String(s.length ?? defaultSettings.length);

      setSelectedTheme(s.theme ?? defaultSettings.theme);

      soundEnabledCheck.checked = s.soundEnabled ?? defaultSettings.soundEnabled;
      doublePointsCheck.checked = s.doublePoints ?? defaultSettings.doublePoints;
      bonusTargetsCheck.checked = s.bonusTargets ?? defaultSettings.bonusTargets;

      updatePreview();
      alert("Settings loaded!");
    } catch (e) {
      alert("Saved settings are corrupted.");
    }
  }

  function resetSettings() {
    localStorage.removeItem("launcherSettings");

    playerNameInput.value = defaultSettings.playerName;
    difficultySelect.value = defaultSettings.difficulty;
    gameLengthSelect.value = String(defaultSettings.length);

    setSelectedTheme(defaultSettings.theme);

    soundEnabledCheck.checked = defaultSettings.soundEnabled;
    doublePointsCheck.checked = defaultSettings.doublePoints;
    bonusTargetsCheck.checked = defaultSettings.bonusTargets;

    updatePreview();
    alert("Settings reset.");
  }

  openGameBtn.addEventListener("click", () => {
    // Always save current settings before launching game
    const s = getCurrentSettings();
    localStorage.setItem("launcherSettings", JSON.stringify(s));
    window.location.href = "game.html";
  });

  saveSettingsBtn.addEventListener("click", saveSettings);
  loadSettingsBtn.addEventListener("click", loadSettings);
  resetSettingsBtn.addEventListener("click", resetSettings);

  // live preview updates
  form.addEventListener("input", updatePreview);
  form.addEventListener("change", updatePreview);

  // initial preview
  loadSettings();
  updatePreview();
});
