const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIO(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

io.on('connection', (socket) => {
  console.log('New user connected:', socket.id);

  socket.on('user-joined', (nickname) => {
    socket.nickname = nickname;
    console.log(`${nickname} joined the chat`);

    socket.broadcast.emit('user-joined-notification', {
      nickname: nickname,
      timestamp: new Date().toISOString()
    });
  });

  socket.on('encrypted-message', (data) => {
    console.log('\n=== SERVER LOG (Third Party) ===');
    console.log('Received ENCRYPTED message from:', data.sender);
    console.log('Ciphertext (unreadable):', data.encryptedText);
    console.log('Server CANNOT read the plaintext!');
    console.log('================================\n');

    socket.broadcast.emit('encrypted-message', {
      sender: data.sender,
      encryptedText: data.encryptedText,
      timestamp: data.timestamp
    });
  });

  socket.on('disconnect', () => {
    if (socket.nickname) {
      console.log(`${socket.nickname} disconnected`);
      socket.broadcast.emit('user-left-notification', {
        nickname: socket.nickname,
        timestamp: new Date().toISOString()
      });
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('===========================================');
  console.log('🔒 E2E Encrypted Chat Server Running');
  console.log('===========================================');
  console.log(`Local: http://localhost:${PORT}`);
  console.log(`Network: http://<YOUR_IP_ADDRESS>:${PORT}`);
  console.log('===========================================');
  console.log('Tip: Use "ipconfig" (Windows) or "ifconfig" (Mac/Linux)');
  console.log('to find your local IP address for LAN access.');
  console.log('===========================================\n');
});
