(() => {
  "use strict";
  const player = document.getElementById("morning-star-player");
  if (!player) return;
  const audio = document.getElementById("morning-star-audio");
  const button = document.getElementById("morning-star-play");
  const seek = document.getElementById("morning-star-seek");
  const elapsed = document.getElementById("morning-star-elapsed");
  const status = document.getElementById("morning-star-status");
  const playlist = new URL(player.dataset.playlist, location.href).href;
  const readyText = "ページ内で再生できます。 / Listen on this page.";
  let hls = null, initialized = false, requested = false;
  const formatTime = (value) => {
    const seconds = Math.floor(Math.max(0, Number.isFinite(value) ? value : 0));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  };
  const showButton = () => {
    button.textContent = requested ? "一時停止 / Pause" : "再生 / Play";
    button.setAttribute("aria-label", requested ? "一時停止 / Pause" : "再生 / Play");
  };
  const stopWithError = (message) => {
    requested = false;
    initialized = false;
    audio.pause();
    if (hls) { hls.destroy(); hls = null; }
    audio.removeAttribute("src");
    audio.load();
    seek.disabled = true;
    seek.value = "0";
    elapsed.textContent = "0:00";
    status.textContent = message;
    showButton();
  };
  const supported = () => !!audio.canPlayType("application/vnd.apple.mpegurl") ||
    (window.Hls && window.Hls.isSupported());
  if (!supported()) {
    status.textContent = "このブラウザでは再生できません。 / Playback is unavailable in this browser.";
    return;
  }
  button.disabled = false;
  button.addEventListener("click", async () => {
    if (requested) {
      requested = false;
      audio.pause();
      showButton();
      status.textContent = readyText;
      return;
    }
    requested = true;
    showButton();
    status.textContent = "読み込み中… / Loading…";
    if (!initialized) {
      initialized = true;
      if (audio.canPlayType("application/vnd.apple.mpegurl")) {
        audio.src = playlist;
      } else {
        hls = new window.Hls({ maxBufferLength: 35, maxMaxBufferLength: 60, backBufferLength: 30 });
        hls.on(window.Hls.Events.ERROR, (_, data) => {
          if (data.fatal) stopWithError("再生できませんでした。もう一度お試しください。 / Playback failed. Please try again.");
        });
        hls.attachMedia(audio);
        hls.loadSource(playlist);
      }
    }
    try {
      if (audio.ended) audio.currentTime = 0;
      await audio.play();
    } catch (error) {
      if (!requested || error.name === "AbortError") return;
      stopWithError("再生できませんでした。もう一度お試しください。 / Playback failed. Please try again.");
    }
  });
  audio.addEventListener("playing", () => {
    requested = true;
    status.textContent = readyText;
    showButton();
  });
  audio.addEventListener("waiting", () => {
    if (requested) status.textContent = "読み込み中… / Loading…";
  });
  audio.addEventListener("loadedmetadata", () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      seek.max = String(audio.duration);
      seek.disabled = false;
    }
  });
  audio.addEventListener("timeupdate", () => {
    seek.value = String(audio.currentTime);
    elapsed.textContent = formatTime(audio.currentTime);
    seek.setAttribute("aria-valuetext", formatTime(audio.currentTime) + " / " + formatTime(Math.round(audio.duration || 406)));
  });
  audio.addEventListener("pause", () => { requested = false; showButton(); });
  audio.addEventListener("ended", () => { requested = false; showButton(); status.textContent = readyText; });
  audio.addEventListener("error", () => {
    if (initialized && !hls) stopWithError("再生できませんでした。もう一度お試しください。 / Playback failed. Please try again.");
  });
  seek.addEventListener("input", () => {
    if (!Number.isFinite(audio.duration)) return;
    audio.currentTime = Number(seek.value);
    elapsed.textContent = formatTime(audio.currentTime);
  });
})();
