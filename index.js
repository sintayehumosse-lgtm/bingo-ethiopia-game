const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" }
});

app.use(express.static('/public'));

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
    callback({success: true, code});
  });

  socket.on('joinRoom', ({code, name}, callback) => {
    const room = rooms[code];

    if (!room) return callback({success:false, message:'Room not found'});
    if (room.players.length >= 100)
      return callback({success:false, message:'Room is full'});

    room.players.push({id:socket.id, name});
    socket.join(code);

    io.to(code).emit('playersUpdate', room.players);
    callback({success:true, players:room.players});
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

server.listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('BINGO ETHIOPIA SERVER RUNNING ON PORT 3000');
});
