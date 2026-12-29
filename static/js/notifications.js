/* --------------------------------------------------
   LEARNSPHERE BROWSER NOTIFICATIONS
   Daily reminders are checked while the app is open.
-------------------------------------------------- */

(() => {
    "use strict";

    const page = document.body;
    const userId = page.dataset.userId;

    if (!userId) {
        return;
    }

    const permissionButton = document.getElementById("enable-browser-notifications");
    const permissionStatus = document.getElementById("notification-permission-status");
    const reminderEnabled = page.dataset.reminderEnabled === "true";
    const reminderTime = page.dataset.reminderTime || "18:00";
    const dailyGoalMinutes = Number(page.dataset.dailyGoalMinutes) || 60;
    const todayStudyMinutes = Number(page.dataset.todayStudyMinutes) || 0;

    const storageKey = (type, date) => `learnsphere-${type}-${userId}-${date}`;

    function localDateKey() {
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const day = String(now.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function getStorage(key) {
        try {
            return window.localStorage.getItem(key);
        } catch (error) {
            return null;
        }
    }

    function setStorage(key, value) {
        try {
            window.localStorage.setItem(key, value);
        } catch (error) {
            // Notifications still work for this page if storage is unavailable.
        }
    }

    function notify(title, body, tag) {
        if (!("Notification" in window) || Notification.permission !== "granted") {
            return false;
        }

        try {
            const notification = new Notification(title, { body, tag });
            notification.onclick = () => {
                window.focus();
                notification.close();
            };
            return true;
        } catch (error) {
            return false;
        }
    }

    function updatePermissionStatus() {
        if (!permissionStatus) {
            return;
        }

        if (!("Notification" in window)) {
            permissionStatus.textContent = "This browser does not support desktop notifications.";
            if (permissionButton) permissionButton.disabled = true;
            return;
        }

        const state = Notification.permission;
        if (state === "granted") {
            permissionStatus.textContent = "Browser notifications are enabled for LearnSphere.";
            if (permissionButton) {
                permissionButton.textContent = "Browser Notifications Enabled";
                permissionButton.disabled = true;
            }
        } else if (state === "denied") {
            permissionStatus.textContent = "Notifications are blocked. Allow them for this site in your browser's site settings.";
        } else {
            permissionStatus.textContent = "Allow notifications to receive reminders and completion alerts.";
        }
    }

    async function requestPermission() {
        if (!("Notification" in window)) {
            updatePermissionStatus();
            return;
        }

        try {
            await Notification.requestPermission();
        } catch (error) {
            // Some browsers expose the older callback-only permission API.
            permissionStatus.textContent = "Your browser could not request notification permission.";
        }

        updatePermissionStatus();
        checkDailyGoal();
        checkDailyReminder();
    }

    function checkDailyGoal() {
        if (todayStudyMinutes < dailyGoalMinutes) {
            return;
        }

        const key = storageKey("goal-achieved", localDateKey());
        if (getStorage(key)) {
            return;
        }

        const shown = notify(
            "Daily study goal achieved!",
            `You've logged ${todayStudyMinutes} minutes today. Great work!`,
            "learnsphere-daily-goal"
        );

        if (shown) {
            setStorage(key, "shown");
        }
    }

    function checkDailyReminder() {
        if (!reminderEnabled || !("Notification" in window) || Notification.permission !== "granted") {
            return;
        }

        const parts = reminderTime.split(":").map(Number);
        if (parts.length !== 2 || parts.some(Number.isNaN)) {
            return;
        }

        const now = new Date();
        const reminderMinutes = parts[0] * 60 + parts[1];
        const currentMinutes = now.getHours() * 60 + now.getMinutes();

        if (currentMinutes < reminderMinutes) {
            return;
        }

        const key = storageKey("daily-reminder", localDateKey());
        if (getStorage(key)) {
            return;
        }

        const shown = notify(
            "Time for your study session",
            `Your LearnSphere study reminder is here. Your daily goal is ${dailyGoalMinutes} minutes.`,
            "learnsphere-daily-reminder"
        );

        if (shown) {
            setStorage(key, "shown");
        }
    }

    if (permissionButton) {
        permissionButton.addEventListener("click", requestPermission);
    }

    window.addEventListener("learnsphere:focus-completed", (event) => {
        const detail = event.detail || {};
        const topic = detail.topic || "your study task";
        const minutes = Number(detail.durationMinutes) || 0;
        const message = detail.goalReached
            ? `${minutes} focus minutes saved for ${topic}. You've also reached today's goal!`
            : `${minutes} focus minutes saved for ${topic}. Keep going!`;

        const shown = notify("Focus session completed", message, "learnsphere-focus-complete");
        if (shown && detail.goalReached) {
            setStorage(storageKey("goal-achieved", localDateKey()), "shown");
        }
    });

    updatePermissionStatus();
    checkDailyGoal();
    checkDailyReminder();
    window.setInterval(checkDailyReminder, 30000);
})();
