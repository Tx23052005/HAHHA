let socket;
let secretKey = '';
let nickname = '';

const loginScreen = document.getElementById('login-screen');
const chatScreen = document.getElementById('chat-screen');
const nicknameInput = document.getElementById('nickname-input');
const secretKeyInput = document.getElementById('secret-key-input');
const joinBtn = document.getElementById('join-btn');
const logoutBtn = document.getElementById('logout-btn');
const messagesContainer = document.getElementById('messages-container');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const currentUserDisplay = document.getElementById('current-user');

function encryptMessage(message, key) {
  try {
    const encrypted = CryptoJS.AES.encrypt(message, key).toString();
    return encrypted;
  } catch (error) {
    console.error('Encryption error:', error);
    return null;
  }
}

function decryptMessage(ciphertext, key) {
  try {
    const decrypted = CryptoJS.AES.decrypt(ciphertext, key);
    const plaintext = decrypted.toString(CryptoJS.enc.Utf8);

    if (!plaintext) {
      throw new Error('Decryption failed - invalid key or corrupted data');
    }

    return plaintext;
  } catch (error) {
    console.error('Decryption error:', error);
    return null;
  }
}

function formatTimestamp(isoString) {
  const date = new Date(isoString);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

function displayMessage(sender, plaintext, ciphertext, timestamp, isOwn = false) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${isOwn ? 'own' : 'other'}`;

  const messageBubble = document.createElement('div');
  messageBubble.className = 'message-bubble';

  const messageHeader = document.createElement('div');
  messageHeader.className = 'message-header';

  const senderName = document.createElement('span');
  senderName.className = 'sender-name';
  senderName.textContent = sender;

  const timestampSpan = document.createElement('span');
  timestampSpan.className = 'timestamp';
  timestampSpan.textContent = formatTimestamp(timestamp);

  messageHeader.appendChild(senderName);
  messageHeader.appendChild(timestampSpan);

  const messageText = document.createElement('div');
  messageText.className = 'message-text';
  messageText.textContent = plaintext;

  const ciphertextDiv = document.createElement('div');
  ciphertextDiv.className = 'ciphertext';
  ciphertextDiv.innerHTML = `<strong>Encrypted:</strong> ${ciphertext}`;

  messageBubble.appendChild(messageHeader);
  messageBubble.appendChild(messageText);
  messageBubble.appendChild(ciphertextDiv);

  messageDiv.appendChild(messageBubble);
  messagesContainer.appendChild(messageDiv);

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function displayDecryptionError(sender, ciphertext, timestamp) {
  const messageDiv = document.createElement('div');
  messageDiv.className = 'message other';

  const messageBubble = document.createElement('div');
  messageBubble.className = 'message-bubble';

  const messageHeader = document.createElement('div');
  messageHeader.className = 'message-header';

  const senderName = document.createElement('span');
  senderName.className = 'sender-name';
  senderName.textContent = sender;

  const timestampSpan = document.createElement('span');
  timestampSpan.className = 'timestamp';
  timestampSpan.textContent = formatTimestamp(timestamp);

  messageHeader.appendChild(senderName);
  messageHeader.appendChild(timestampSpan);

  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.innerHTML = '<strong>⚠️ Decryption Failed</strong><br>Cannot decrypt this message. You may be using a different secret key.';

  const ciphertextDiv = document.createElement('div');
  ciphertextDiv.className = 'ciphertext';
  ciphertextDiv.innerHTML = `<strong>Encrypted:</strong> ${ciphertext}`;

  messageBubble.appendChild(messageHeader);
  messageBubble.appendChild(errorDiv);
  messageBubble.appendChild(ciphertextDiv);

  messageDiv.appendChild(messageBubble);
  messagesContainer.appendChild(messageDiv);

  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function displaySystemMessage(message) {
  const messageDiv = document.createElement('div');
  messageDiv.className = 'system-message';
  messageDiv.textContent = message;
  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function sendMessage() {
  const message = messageInput.value.trim();

  if (!message) {
    return;
  }

  const encryptedMessage = encryptMessage(message, secretKey);

  if (!encryptedMessage) {
    alert('Failed to encrypt message. Please try again.');
    return;
  }

  const timestamp = new Date().toISOString();

  displayMessage(nickname, message, encryptedMessage, timestamp, true);

  socket.emit('encrypted-message', {
    sender: nickname,
    encryptedText: encryptedMessage,
    timestamp: timestamp
  });

  messageInput.value = '';
}

joinBtn.addEventListener('click', () => {
  const enteredNickname = nicknameInput.value.trim();
  const enteredKey = secretKeyInput.value.trim();

  if (!enteredNickname) {
    alert('Please enter a nickname');
    return;
  }

  if (!enteredKey) {
    alert('Please enter a secret key');
    return;
  }

  nickname = enteredNickname;
  secretKey = enteredKey;

  socket = io();

  socket.on('connect', () => {
    console.log('Connected to server');
    socket.emit('user-joined', nickname);
  });

  socket.on('encrypted-message', (data) => {
    const plaintext = decryptMessage(data.encryptedText, secretKey);

    if (plaintext) {
      displayMessage(data.sender, plaintext, data.encryptedText, data.timestamp, false);
    } else {
      displayDecryptionError(data.sender, data.encryptedText, data.timestamp);
    }
  });

  socket.on('user-joined-notification', (data) => {
    displaySystemMessage(`${data.nickname} joined the chat`);
  });

  socket.on('user-left-notification', (data) => {
    displaySystemMessage(`${data.nickname} left the chat`);
  });

  currentUserDisplay.textContent = nickname;
  loginScreen.classList.add('hidden');
  chatScreen.classList.remove('hidden');
  messageInput.focus();
});

sendBtn.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendMessage();
  }
});

logoutBtn.addEventListener('click', () => {
  if (socket) {
    socket.disconnect();
  }

  secretKey = '';
  nickname = '';
  messagesContainer.innerHTML = '';
  nicknameInput.value = '';
  secretKeyInput.value = '';
  messageInput.value = '';

  chatScreen.classList.add('hidden');
  loginScreen.classList.remove('hidden');
});

nicknameInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    secretKeyInput.focus();
  }
});

secretKeyInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    joinBtn.click();
  }
});
