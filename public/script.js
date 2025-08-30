document.addEventListener('DOMContentLoaded', () => {
    const chatForm = document.getElementById('chat-form');
    const userInput = document.getElementById('user-input');
    const chatBox = document.getElementById('chat-box');
    const apiEndpoint = '/api/chat';

    /**
     * Appends a message to the chat box.
     * @param {string} sender - The sender of the message ('user' or 'bot').
     * @param {string} message - The message content.
     * @returns {HTMLElement} The created message element.
     */
    const addMessage = (sender, message) => {
        const messageDiv = document.createElement('div');
        // You can style .chat-message, .user-message, and .bot-message in your CSS
        messageDiv.classList.add('chat-message', `${sender}-message`);

        const messageParagraph = document.createElement('p');
        messageParagraph.textContent = message;
        messageDiv.appendChild(messageParagraph);

        chatBox.appendChild(messageDiv);
        
        // Scroll to the bottom of the chat box to show the latest message
        chatBox.scrollTop = chatBox.scrollHeight;
        return messageDiv;
    };

    /**
     * Formats text with simple markdown-like syntax into safe HTML.
     * - Converts paragraphs (separated by newlines) to `<p>` tags.
     * - Converts `**bold**` text to `<strong>`.
     * - Converts unordered lists (lines starting with `* `) to `<ul>` and `<li>`.
     * @param {string} text The raw text from the AI.
     * @returns {string} A formatted and safe HTML string.
     */
    const formatBotMessage = (text) => {
        // Escape basic HTML tags to prevent XSS.
        const saneText = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        const lines = saneText.split('\n');
        let html = '';
        let inList = false;

        lines.forEach(line => {
            // Convert **bold** text
            let processedLine = line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

            // Handle list items
            if (processedLine.trim().startsWith('* ')) {
                if (!inList) {
                    html += '<ul>';
                    inList = true;
                }
                html += `<li>${processedLine.trim().substring(2)}</li>`;
            } else {
                if (inList) {
                    html += '</ul>';
                    inList = false;
                }
                if (processedLine.trim()) {
                    html += `<p>${processedLine}</p>`;
                }
            }
        });

        // Close list if the text ends with it
        if (inList) {
            html += '</ul>';
        }

        return html;
    };

    // Handle form submission
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const userMessage = userInput.value.trim();
        if (!userMessage) {
            return; // Don't send empty messages
        }

        // Add user's message to the chat box
        addMessage('user', userMessage);

        // Clear the input field immediately
        userInput.value = '';

        // Show a temporary "Thinking..." message for the bot
        const thinkingMessageDiv = addMessage('bot', 'Thinking...');
        thinkingMessageDiv.querySelector('p').classList.add('thinking'); // For styling

        try {
            const response = await fetch(apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                // The backend expects a `messages` array
                body: JSON.stringify({
                    messages: [{ role: 'user', content: userMessage }]
                })
            });

            if (!response.ok) {
                // Try to get a more specific error message from the backend
                let errorMsg = 'Failed to get response from server.';
                try {
                    const errorData = await response.json();
                    // Use the error from the backend if available
                    if (errorData && errorData.error) {
                        errorMsg = errorData.error;
                    }
                } catch (jsonError) {
                    // The body might not be JSON or might be empty, use the status text
                    errorMsg = response.statusText;
                }
                throw new Error(errorMsg);
            }

            const data = await response.json();

            // Update the "Thinking..." message with the actual response
            if (data.result) {
                thinkingMessageDiv.innerHTML = formatBotMessage(data.result);
            } else {
                thinkingMessageDiv.innerHTML = '<p>Sorry, no response received.</p>';
            }
        } catch (error) {
            console.error('Error:', error);
            // Update the "Thinking..." message with the error
            thinkingMessageDiv.innerHTML = `<p>Error: ${error.message}</p>`;
            thinkingMessageDiv.classList.add('error-message'); // For styling error messages
        }
    });
});
