document.addEventListener("DOMContentLoaded", function () {

    // Find the answer reveal button
    const revealButton = document.querySelector("#reveal-button");

    // Find the hidden answer section
    const answerPanel = document.querySelector("#answer-panel");

    // Check whether the current page contains a study card
    if (!revealButton || !answerPanel) {
        return;
    }

    // Reveal the answer when the user clicks the button
    revealButton.addEventListener("click", function () {

        // Display the answer
        answerPanel.hidden = false;

        // Hide the reveal button after use
        revealButton.hidden = true;

    });

});
