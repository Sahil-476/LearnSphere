(() => {
    "use strict";

    const endpoints = document.getElementById("ai-endpoints");
    if (!endpoints) return;

    const chatWindow = document.getElementById("ai-chat-window");
    const chatForm = document.getElementById("ai-chat-form");
    const chatInput = document.getElementById("ai-chat-input");
    const chatNote = document.getElementById("ai-chat-note");
    const sendButton = document.getElementById("ai-chat-send");
    const clearButton = document.getElementById("ai-chat-clear");
    const toolNote = document.getElementById("ai-tool-note");
    const summarizeButton = document.getElementById("ai-summarize-button");
    const flashcardsButton = document.getElementById("ai-flashcards-button");
    const quizButton = document.getElementById("ai-quiz-button");
    const loading = document.getElementById("ai-loading");
    const loadingText = document.getElementById("ai-loading-text");
    const resultPanel = document.getElementById("ai-result-panel");
    const resultTitle = document.getElementById("ai-result-title");
    const resultContent = document.getElementById("ai-result-content");
    const copyButton = document.getElementById("ai-result-copy");

    let history = [];
    let latestResultText = "";

    function setLoading(active, message = "LearnSphere AI is thinking...") {
        loading.classList.toggle("d-none", !active);
        loadingText.textContent = message;
        [sendButton, summarizeButton, flashcardsButton, quizButton].forEach((button) => {
            if (button) button.disabled = active;
        });
    }

    function appendMessage(role, content) {
        const wrapper = document.createElement("div");
        wrapper.className = `ai-message ${role === "user" ? "ai-message-user" : "ai-message-assistant"}`;

        const avatar = document.createElement("div");
        avatar.className = "ai-message-avatar";
        const icon = document.createElement("i");
        icon.className = role === "user" ? "bi bi-person-fill" : "bi bi-stars";
        avatar.appendChild(icon);

        const body = document.createElement("div");
        body.className = "ai-message-content";
        const label = document.createElement("strong");
        label.textContent = role === "user" ? "You" : "LearnSphere AI";
        const text = document.createElement("p");
        text.className = "mb-0";
        text.textContent = content;
        body.append(label, text);
        wrapper.append(avatar, body);
        chatWindow.appendChild(wrapper);
        chatWindow.scrollTop = chatWindow.scrollHeight;
    }

    async function postJson(url, data) {
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify(data)
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok || !payload.success) {
            throw new Error(payload.message || "The request could not be completed.");
        }
        return payload;
    }

    function showResult(title, text, linkUrl = "", linkLabel = "") {
        resultTitle.textContent = title;
        resultContent.replaceChildren();
        const paragraph = document.createElement("div");
        paragraph.textContent = text;
        resultContent.appendChild(paragraph);
        if (linkUrl && linkLabel) {
            const link = document.createElement("a");
            link.href = linkUrl;
            link.className = "btn btn-primary btn-sm mt-3";
            link.textContent = linkLabel;
            resultContent.appendChild(link);
        }
        latestResultText = text;
        resultPanel.classList.remove("d-none");
        resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    chatForm?.addEventListener("submit", async (event) => {
        event.preventDefault();
        const message = chatInput.value.trim();
        if (!message) return;

        appendMessage("user", message);
        const previousHistory = history.slice(-10);
        history.push({ role: "user", content: message });
        chatInput.value = "";
        setLoading(true, "Preparing your explanation...");

        try {
            const payload = await postJson(endpoints.dataset.chatUrl, {
                message,
                note_id: chatNote.value,
                history: previousHistory
            });
            appendMessage("assistant", payload.answer);
            history.push({ role: "assistant", content: payload.answer });
            history = history.slice(-12);
        } catch (error) {
            appendMessage("assistant", `I couldn't complete that request: ${error.message}`);
        } finally {
            setLoading(false);
            chatInput.focus();
        }
    });

    clearButton?.addEventListener("click", () => {
        history = [];
        chatWindow.replaceChildren();
        appendMessage("assistant", "Conversation cleared. What would you like to study?");
    });

    summarizeButton?.addEventListener("click", async () => {
        if (!toolNote.value) {
            showResult("Choose a note", "Select one of your saved notes before requesting a summary.");
            return;
        }
        setLoading(true, "Summarizing your note...");
        try {
            const payload = await postJson(endpoints.dataset.summarizeUrl, { note_id: toolNote.value });
            showResult(`Summary: ${payload.title}`, payload.summary);
        } catch (error) {
            showResult("Could not summarize note", error.message);
        } finally {
            setLoading(false);
        }
    });

    flashcardsButton?.addEventListener("click", async () => {
        if (!toolNote.value) {
            showResult("Choose a note", "Select one of your saved notes before generating flashcards.");
            return;
        }
        const count = Number(document.getElementById("ai-flashcard-count").value);
        setLoading(true, "Creating and saving your flashcards...");
        try {
            const payload = await postJson(endpoints.dataset.flashcardsUrl, { note_id: toolNote.value, count });
            showResult("Flashcards created", payload.message, payload.flashcards_url, "Open Flashcards");
        } catch (error) {
            showResult("Could not generate flashcards", error.message);
        } finally {
            setLoading(false);
        }
    });

    quizButton?.addEventListener("click", async () => {
        if (!toolNote.value) {
            showResult("Choose a note", "Select one of your saved notes before generating a quiz.");
            return;
        }
        const count = Number(document.getElementById("ai-quiz-count").value);
        setLoading(true, "Building your quiz and answer explanations...");
        try {
            const payload = await postJson(endpoints.dataset.quizUrl, { note_id: toolNote.value, count });
            showResult("Quiz created", payload.message, payload.quiz_url, "Review generated quiz");
        } catch (error) {
            showResult("Could not generate quiz", error.message);
        } finally {
            setLoading(false);
        }
    });

    copyButton?.addEventListener("click", async () => {
        if (!latestResultText) return;
        try {
            await navigator.clipboard.writeText(latestResultText);
            copyButton.innerHTML = '<i class="bi bi-check2 me-1"></i> Copied';
            window.setTimeout(() => {
                copyButton.innerHTML = '<i class="bi bi-clipboard me-1"></i> Copy result';
            }, 1500);
        } catch (error) {
            copyButton.textContent = "Copy unavailable";
        }
    });
})();
