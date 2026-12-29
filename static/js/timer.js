/* --------------------------------------------------
   LEARNSPHERE POMODORO TIMER
-------------------------------------------------- */

(() => {
    "use strict";

    const app = document.getElementById("pomodoro-app");

    // This script is shared through layout.html, so exit on other pages.
    if (!app) {
        return;
    }

    const completeUrl = app.dataset.completeUrl;
    const focusDuration = document.getElementById("focus-duration");
    const topicInput = document.getElementById("timer-topic");
    const subjectInput = document.getElementById("timer-subject");
    const timerDisplay = document.getElementById("timer-display");
    const timerRing = document.getElementById("timer-ring");
    const modeLabel = document.getElementById("timer-mode-label");
    const timerSubtitle = document.getElementById("timer-subtitle");
    const timerStatus = document.getElementById("timer-status");
    const startButton = document.getElementById("timer-start");
    const pauseButton = document.getElementById("timer-pause");
    const resetButton = document.getElementById("timer-reset");
    const retryButton = document.getElementById("timer-retry-save");
    const focusCount = document.getElementById("focus-count");
    const modeButtons = document.querySelectorAll("[data-mode]");

    const BREAK_DURATIONS = {
        "short-break": 5,
        "long-break": 15
    };

    let completedFocusSessions = Number(app.dataset.completedFocusSessions) || 0;
    let currentMode = "focus";
    let remainingSeconds = getModeDuration("focus") * 60;
    let deadline = null;
    let intervalId = null;
    let isRunning = false;
    let pendingCompletion = null;

    function getModeDuration(mode) {
        if (mode === "focus") {
            return Number(focusDuration.value) || 25;
        }

        return BREAK_DURATIONS[mode];
    }

    function formatTime(totalSeconds) {
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    function updateDisplay() {
        const fullDuration = getModeDuration(currentMode) * 60;
        const progress = fullDuration > 0 ? remainingSeconds / fullDuration : 0;
        const angle = Math.max(0, Math.min(360, progress * 360));

        timerDisplay.textContent = formatTime(remainingSeconds);
        timerRing.style.setProperty("--progress-angle", `${angle}deg`);
        document.title = `${formatTime(remainingSeconds)} | LearnSphere`;

        modeLabel.textContent = currentMode === "focus"
            ? "FOCUS TIME"
            : currentMode === "short-break"
                ? "SHORT BREAK"
                : "LONG BREAK";

        timerSubtitle.textContent = currentMode === "focus"
            ? "Stay focused on one task."
            : "Step away and recharge.";
    }

    function setStatus(message, type = "") {
        timerStatus.textContent = message;
        timerStatus.className = "timer-status mt-3 mb-0";

        if (type) {
            timerStatus.classList.add(`status-${type}`);
        }
    }

    function setSettingsDisabled(disabled) {
        focusDuration.disabled = disabled;
        topicInput.disabled = disabled;
        subjectInput.disabled = disabled;
        modeButtons.forEach((button) => {
            button.disabled = disabled;
        });
    }

    function updateControls() {
        startButton.disabled = isRunning || Boolean(pendingCompletion);
        pauseButton.disabled = !isRunning;
        resetButton.disabled = Boolean(pendingCompletion);
        startButton.innerHTML = isRunning
            ? '<i class="bi bi-play-fill me-1"></i> Running'
            : remainingSeconds < getModeDuration(currentMode) * 60
                ? '<i class="bi bi-play-fill me-1"></i> Resume'
                : '<i class="bi bi-play-fill me-1"></i> Start';

        setSettingsDisabled(isRunning || Boolean(pendingCompletion));
    }

    function stopInterval() {
        if (intervalId !== null) {
            window.clearInterval(intervalId);
            intervalId = null;
        }
    }

    function switchMode(mode) {
        if (isRunning || pendingCompletion) {
            return;
        }

        currentMode = mode;
        remainingSeconds = getModeDuration(currentMode) * 60;

        modeButtons.forEach((button) => {
            const active = button.dataset.mode === currentMode;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });

        setStatus(currentMode === "focus"
            ? "Ready when you are. Select a task and press Start."
            : "Take a moment to recharge. Press Start when you're ready.");

        updateDisplay();
        updateControls();
    }

    async function saveCompletedFocusSession() {
        if (!pendingCompletion) {
            return;
        }

        retryButton.disabled = true;
        retryButton.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Saving';

        try {
            const response = await fetch(completeUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify(pendingCompletion)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "The study session could not be saved.");
            }

            pendingCompletion = null;
            completedFocusSessions += 1;
            focusCount.textContent = String(completedFocusSessions);

            // Notify the shared notification module after the server confirms the save.
            window.dispatchEvent(new CustomEvent("learnsphere:focus-completed", {
                detail: {
                    topic: result.topic,
                    durationMinutes: result.duration_minutes,
                    goalReached: result.goal_reached,
                    todayStudyMinutes: result.today_study_minutes,
                    dailyGoalMinutes: result.daily_goal_minutes
                }
            }));

            retryButton.classList.add("d-none");
            retryButton.disabled = false;
            retryButton.innerHTML = '<i class="bi bi-arrow-repeat me-1"></i> Retry saving completed session';

            const nextMode = completedFocusSessions % 4 === 0
                ? "long-break"
                : "short-break";

            switchMode(nextMode);
            setStatus(
                `Focus session saved! ${result.duration_minutes} minute${result.duration_minutes === 1 ? "" : "s"} added to your study history. Start your ${nextMode === "long-break" ? "15-minute long" : "5-minute short"} break when ready.`,
                "success"
            );
        } catch (error) {
            setStatus(`${error.message} Check your connection and retry saving.`, "error");
            retryButton.classList.remove("d-none");
        } finally {
            retryButton.disabled = false;
            if (retryButton.classList.contains("d-none")) {
                retryButton.innerHTML = '<i class="bi bi-arrow-repeat me-1"></i> Retry saving completed session';
            }
            updateControls();
        }
    }

    async function completeCurrentTimer() {
        stopInterval();
        isRunning = false;
        remainingSeconds = 0;
        updateDisplay();
        updateControls();

        if (currentMode === "focus") {
            pendingCompletion = {
                topic: topicInput.value.trim() || "Pomodoro Focus Session",
                subject_id: subjectInput.value,
                duration_minutes: getModeDuration("focus")
            };

            await saveCompletedFocusSession();
            return;
        }

        switchMode("focus");
        setStatus("Break complete! You're refreshed and ready for another focus session.", "success");
    }

    function tick() {
        if (!isRunning || deadline === null) {
            return;
        }

        remainingSeconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        updateDisplay();

        if (remainingSeconds <= 0) {
            isRunning = false;
            deadline = null;
            completeCurrentTimer();
        }
    }

    function startTimer() {
        if (isRunning || pendingCompletion) {
            return;
        }

        if (remainingSeconds <= 0) {
            remainingSeconds = getModeDuration(currentMode) * 60;
        }

        isRunning = true;
        deadline = Date.now() + remainingSeconds * 1000;
        setStatus(currentMode === "focus" ? "Focus session in progress. You've got this!" : "Break time. Relax and recharge.");
        updateControls();
        tick();
        intervalId = window.setInterval(tick, 250);
    }

    function pauseTimer() {
        if (!isRunning || deadline === null) {
            return;
        }

        remainingSeconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
        isRunning = false;
        deadline = null;
        stopInterval();
        updateDisplay();
        updateControls();
        setStatus("Timer paused. Resume whenever you're ready.");
    }

    function resetTimer() {
        if (isRunning) {
            isRunning = false;
            deadline = null;
            stopInterval();
        }

        remainingSeconds = getModeDuration(currentMode) * 60;
        retryButton.classList.add("d-none");
        setStatus("Timer reset. Ready for a fresh interval.");
        updateDisplay();
        updateControls();
    }

    modeButtons.forEach((button) => {
        button.addEventListener("click", () => switchMode(button.dataset.mode));
    });

    focusDuration.addEventListener("change", () => {
        if (currentMode === "focus" && !isRunning && !pendingCompletion) {
            remainingSeconds = getModeDuration("focus") * 60;
            updateDisplay();
            updateControls();
        }
    });

    startButton.addEventListener("click", startTimer);
    pauseButton.addEventListener("click", pauseTimer);
    resetButton.addEventListener("click", resetTimer);
    retryButton.addEventListener("click", saveCompletedFocusSession);

    updateDisplay();
    updateControls();
})();
