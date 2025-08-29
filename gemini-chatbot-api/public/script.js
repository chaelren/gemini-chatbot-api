const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

/**
 * Renders a markdown-like text to HTML.
 * Handles:
 * - Bold: **text** -> <strong>text</strong>
 * - Unordered lists: * item -> <ul><li>item</li></ul>
 * - Ordered lists: 1. item -> <ol><li>item</li></ol>
 * - Paragraphs from newlines.
 * @param {string} text The text to format.
 * @returns {string} The formatted HTML.
 */
function renderMarkdown(text) {
  let html = text.trim();

  // Bold
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  const lines = html.split('\n');
  const result = [];
  let listType = null; // 'ul' or 'ol'

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const olMatch = line.match(/^\s*(\d+)\.\s+(.*)/);
    const ulMatch = line.match(/^\s*\*\s+(.*)/);

    if (olMatch) {
      if (listType !== 'ol') {
        if (listType) result.push(`</${listType}>`); // close previous list
        result.push('<ol>');
        listType = 'ol';
      }
      result.push(`<li>${olMatch[2]}</li>`);
    } else if (ulMatch) {
      if (listType !== 'ul') {
        if (listType) result.push(`</${listType}>`); // close previous list
        result.push('<ul>');
        listType = 'ul';
      }
      result.push(`<li>${ulMatch[1]}</li>`);
    } else {
      if (listType) {
        result.push(`</${listType}>`);
        listType = null;
      }
      // Treat non-list lines as paragraphs
      if (line.trim()) {
        result.push(`<p>${line}</p>`);
      }
    }
  }

  if (listType) {
    result.push(`</${listType}>`);
  }

  return result.join('');
}


/**
 * Appends a new message to the chat box.
 * @param {string} sender - The sender of the message ('user' or 'bot').
 * @param {string} text - The content of the message.
 * @param {boolean} isHtml - Whether the text is HTML.
 * @returns {HTMLElement} The created message element.
 */
function appendMessage(sender, text, isHtml = false) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  if (isHtml) {
    msg.innerHTML = text;
  } else {
    msg.textContent = text;
  }
  chatBox.appendChild(msg);
  // Scroll to the bottom of the chat box to show the latest message
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) {
    return;
  }

  // 1. Add the user's message to the chat box.
  appendMessage('user', userMessage);
  input.value = '';

  // 2. Show a temporary loading animation.
  const thinkingMsg = appendMessage('bot', '', true); // Pass true for isHtml
  thinkingMsg.classList.add('thinking');
  thinkingMsg.innerHTML = `
    <span class="thinking-dot"></span>
    <span class="thinking-dot"></span>
    <span class="thinking-dot"></span>
  `;

  try {
    // 3. Send the user's message as a POST request to /api/chat.
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();

    // 4. When the response arrives, remove loading and show the message.
    thinkingMsg.classList.remove('thinking');
    if (data && data.result) {
      thinkingMsg.innerHTML = renderMarkdown(data.result);
    } else {
      // Handle cases where the response is successful but contains no result.
      thinkingMsg.innerHTML = 'Sorry, no response received.';
    }
  } catch (error) {
    console.error('Failed to fetch chat response:', error);
    // 5. If an error occurs, show an error message.
    thinkingMsg.textContent = 'Failed to get response from server.';
  }
});