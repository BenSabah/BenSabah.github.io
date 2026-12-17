(function () {
    var form = document.querySelector(".js-contact-form");
    var statusEl = document.querySelector(".js-form-status");

    if (!form || !statusEl) {
        return;
    }

    var MAX_NAME_LEN = 120;
    var MAX_EMAIL_LEN = 254;
    var MAX_MESSAGE_LEN = 3000;
    var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    var submitBtn = form.querySelector('button[type="submit"]');
    var defaultBtnText = submitBtn ? submitBtn.textContent : "Send Message";

    function showStatus(message, isError) {
        statusEl.textContent = message;
        statusEl.classList.add("is-visible");
        statusEl.classList.toggle("is-error", Boolean(isError));
    }

    function setSubmitting(submitting) {
        if (!submitBtn) {
            return;
        }
        submitBtn.disabled = submitting;
        submitBtn.textContent = submitting ? "Sending..." : defaultBtnText;
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();

        var action = (form.getAttribute("action") || "").trim();
        if (!action || action.indexOf("YOUR_DEPLOYMENT_ID") !== -1) {
            showStatus(
                "Form endpoint is not configured yet. Replace YOUR_DEPLOYMENT_ID in contact.html with your Google Apps Script Web App deployment ID.",
                true
            );
            return;
        }

        var honeypotInput = form.querySelector('input[name="_gotcha"]');
        if (honeypotInput && honeypotInput.value) {
            return;
        }

        var nameInput = form.querySelector("#contact-name");
        var emailInput = form.querySelector("#contact-email");
        var topicInput = form.querySelector("#contact-topic");
        var messageInput = form.querySelector("#contact-message");

        var senderName = nameInput ? nameInput.value.trim() : "";
        var senderEmail = emailInput ? emailInput.value.trim() : "";
        var topic = topicInput ? topicInput.value : "General Inquiry";
        var messageText = messageInput ? messageInput.value.trim() : "";

        if (!senderName || senderName.length > MAX_NAME_LEN) {
            showStatus("Please enter a valid name (up to " + MAX_NAME_LEN + " characters).", true);
            return;
        }

        if (!EMAIL_PATTERN.test(senderEmail) || senderEmail.length > MAX_EMAIL_LEN) {
            showStatus("Please enter a valid email address.", true);
            return;
        }

        if (!messageText || messageText.length > MAX_MESSAGE_LEN) {
            showStatus("Please enter a message (up to " + MAX_MESSAGE_LEN + " characters).", true);
            return;
        }

        setSubmitting(true);

        fetch(action, {
            method: "POST",
            body: JSON.stringify({
                name: senderName,
                email: senderEmail,
                topic: topic,
                message: messageText,
                _gotcha: ""
            }),
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            }
        })
            .then(function (response) {
                return response.text().then(function (raw) {
                    var data = null;
                    try {
                        data = JSON.parse(raw);
                    } catch (err) {
                        data = null;
                    }

                    if (response.ok && data && data.ok) {
                        showStatus(
                            "Thanks, " + senderName + "! Your message about \"" + topic + "\" has been sent.",
                            false
                        );
                        form.reset();
                        return;
                    }

                    showStatus(
                        (data && data.error) || "Unable to send your message right now. Please try again later.",
                        true
                    );
                });
            })
            .catch(function () {
                showStatus("Network error while sending your message. Please check your connection and try again.", true);
            })
            .then(function () {
                setSubmitting(false);
            });
    });
})();
