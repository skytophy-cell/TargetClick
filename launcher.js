document.getElementById("startBtn").onclick = function() {
  let name = document.getElementById("playerName").value;

  if(name === "") {
    name = prompt("Enter your name:");
  }

  const difficulty = document.getElementById("difficulty").value;

  sessionStorage.setItem("player", name);
  sessionStorage.setItem("difficulty", difficulty);

  document.cookie = "player=" + name;

  window.open("game.html", "_blank");
};

// Save
document.getElementById("saveBtn").onclick = function() {
  const name = document.getElementById("playerName").value;
  document.cookie = "player=" + name;
  alert("Saved!");
};

// Load
document.getElementById("loadBtn").onclick = function() {
  let cookies = document.cookie.split("=");
  document.getElementById("playerName").value = cookies[1];
};

document.getElementById("openGameBtn").addEventListener("click", function () {
  window.location.href = "game.html";
});