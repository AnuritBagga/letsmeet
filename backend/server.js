const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "http://localhost:3000",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Store active users
const waitingUsers = [];
const activeRooms = new Map();
const userSockets = new Map();

io.on('connection', (socket) => {
    console.log('New user connected:', socket.id);

    // Random chat - join waiting pool
    socket.on('join-random', (userData) => {
        userSockets.set(socket.id, { ...userData, type: 'random' });

        if (waitingUsers.length > 0) {
            const partner = waitingUsers.shift();
            const roomId = `random-${socket.id}-${partner.id}`;

            socket.join(roomId);
            io.sockets.sockets.get(partner.id).join(roomId);

            socket.emit('matched', { partnerId: partner.id, roomId });
            io.to(partner.id).emit('matched', { partnerId: socket.id, roomId });

            console.log(`Matched ${socket.id} with ${partner.id}`);
        } else {
            waitingUsers.push({ id: socket.id, userData });
            socket.emit('waiting');
        }
    });

    // Skip to next random user
    socket.on('skip-partner', () => {
        const rooms = Array.from(socket.rooms);
        rooms.forEach(room => {
            if (room.startsWith('random-')) {
                socket.to(room).emit('partner-skipped');
                socket.leave(room);
            }
        });

        // Rejoin waiting pool
        const userData = userSockets.get(socket.id);
        if (userData) {
            socket.emit('join-random', userData);
        }
    });

    // Room-based chat
    socket.on('join-room', ({ roomId, password, userName }) => {
        if (!activeRooms.has(roomId)) {
            activeRooms.set(roomId, { password, users: [] });
        }

        const room = activeRooms.get(roomId);

        if (room.password === password) {
            socket.join(roomId);
            room.users.push({ id: socket.id, userName });
            userSockets.set(socket.id, { userName, type: 'room', roomId });

            socket.emit('room-joined', { roomId, users: room.users });
            socket.to(roomId).emit('user-joined', { userId: socket.id, userName });

            console.log(`${userName} joined room ${roomId}`);
        } else {
            socket.emit('room-error', { message: 'Invalid password' });
        }
    });

    // WebRTC signaling
    socket.on('offer', ({ offer, to, roomId }) => {
        io.to(to).emit('offer', { offer, from: socket.id });
    });

    socket.on('answer', ({ answer, to }) => {
        io.to(to).emit('answer', { answer, from: socket.id });
    });

    socket.on('ice-candidate', ({ candidate, to }) => {
        io.to(to).emit('ice-candidate', { candidate, from: socket.id });
    });

    // Chat messages
    socket.on('send-message', ({ message, roomId }) => {
        const userData = userSockets.get(socket.id);
        io.to(roomId).emit('receive-message', {
            message,
            from: userData?.userName || 'Anonymous',
            timestamp: new Date().toISOString()
        });
    });

    // Emoji reactions
    socket.on('send-reaction', ({ emoji, roomId }) => {
        socket.to(roomId).emit('receive-reaction', { emoji, from: socket.id });
    });

    // AI Assistant
    socket.on('ai-message', async ({ message }) => {
        try {
            const model = genAI.getGenerativeModel({ model: "gemini-pro" });
            const result = await model.generateContent(message);
            const response = await result.response;
            const text = response.text();

            socket.emit('ai-response', { response: text });
        } catch (error) {
            console.error('AI Error:', error);
            socket.emit('ai-error', { message: 'Sorry, I encountered an error.' });
        }
    });

    // Disconnect
    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);

        // Remove from waiting pool
        const waitingIndex = waitingUsers.findIndex(u => u.id === socket.id);
        if (waitingIndex > -1) {
            waitingUsers.splice(waitingIndex, 1);
        }

        // Notify room members
        const userData = userSockets.get(socket.id);
        if (userData?.type === 'room' && userData.roomId) {
            const room = activeRooms.get(userData.roomId);
            if (room) {
                room.users = room.users.filter(u => u.id !== socket.id);
                socket.to(userData.roomId).emit('user-left', { userId: socket.id });
            }
        }

        // Notify random chat partner
        const rooms = Array.from(socket.rooms);
        rooms.forEach(room => {
            if (room.startsWith('random-')) {
                socket.to(room).emit('partner-disconnected');
            }
        });

        userSockets.delete(socket.id);
    });
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok', users: userSockets.size });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});