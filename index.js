const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
cors: { origin: "*" }
});

// Serve files from the repository root
app.use(express.static(__dirname));

app.get('/', (req, res) => {
res.sendFile(path.join(__dirname, 'index.html'));
});

const rooms = {};

io.on('connection', socket => {
console.log('Player connected:', socket.id);

socket.on('createRoom', ({name}, callback) => {
const code = Math.random().toString(36).substring(2, 8).toUpperCase();

rooms[code] = {
  host: socket.id,
  players: [{id: socket.id, name}],
  numbers: [],
  started: false
};

socket.join(code);
if (callback) callback({success: true, code});

});

socket.on('joinRoom', ({code, name}, callback) => {
const room = rooms[code];

if (!room) {
  if (callback) callback({success:false, message:'Room not found'});
  return;
}

if (room.players.length >= 100) {
  if (callback) callback({success:false, message:'Room is full'});
  return;
}

room.players.push({id:socket.id, name});
socket.join(code);

io.to(code).emit('playersUpdate', room.players);
if (callback) callback({success:true, players:room.players});

});

socket.on('disconnect', () => {
for (const code in rooms) {
const room = rooms[code];
room.players = room.players.filter(p => p.id !== socket.id);
io.to(code).emit('playersUpdate', room.players);
if (room.players.length === 0) delete rooms[code];
}
});
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, '0.0.0.0', () => {
console.log('BINGO ETHIOPIA SERVER RUNNING ON PORT ' + PORT);
});
