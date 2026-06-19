let clickSound;
let lastClickTime = 0;
const CLICK_COOLDOWN = 120;
let utClickSound;
let lastUTClickTime = 0;
const CLICK_SOUND_SRC = "/assets/audio/button-11.wav";

function playSound(sound) {
    if (!sound) return;
    try {
        sound.currentTime = 0;
        const playPromise = sound.play();
        if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch(() => {
                // Browsers may block or reject audio playback until user interaction.
            });
        }
    } catch (error) {
        // Keep optional UI audio from interrupting constellation loading.
    }
}

export function setupClickSound() {
    clickSound = new Audio(CLICK_SOUND_SRC);
    clickSound.volume = 0.25;

    utClickSound = new Audio(CLICK_SOUND_SRC);
    utClickSound.volume = 0.35;
    utClickSound.playbackRate = 0.85;
}

export function playClickSound() {
    const now = Date.now();
    if (now - lastClickTime > CLICK_COOLDOWN) {
        lastClickTime = now;
        playSound(clickSound);
    }
}

export function playUTClickSound() {
    const now = Date.now();
    if (now - lastUTClickTime > CLICK_COOLDOWN) {
        lastUTClickTime = now;
        playSound(utClickSound);
    }
}
