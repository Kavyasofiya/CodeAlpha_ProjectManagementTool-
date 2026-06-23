import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this';

export const initializeSocket = (httpServer: HTTPServer) => {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    },
  });

  // Authentication middleware for Socket.io
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error'));
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      socket.data.userId = decoded.userId;
      socket.data.email = decoded.email;
      next();
    } catch (err) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.userId;
    console.log(`User connected: ${userId}`);

    // Join user's personal room for notifications
    socket.join(`user:${userId}`);

    // Join project rooms
    socket.on('join-project', (projectId: string) => {
      socket.join(`project:${projectId}`);
      console.log(`User ${userId} joined project ${projectId}`);
    });

    // Leave project rooms
    socket.on('leave-project', (projectId: string) => {
      socket.leave(`project:${projectId}`);
      console.log(`User ${userId} left project ${projectId}`);
    });

    // Task updates
    socket.on('task-updated', (data: { projectId: string; task: any }) => {
      socket.to(`project:${data.projectId}`).emit('task-updated', data.task);
    });

    // Task created
    socket.on('task-created', (data: { projectId: string; task: any }) => {
      socket.to(`project:${data.projectId}`).emit('task-created', data.task);
    });

    // Task deleted
    socket.on('task-deleted', (data: { projectId: string; taskId: number }) => {
      socket.to(`project:${data.projectId}`).emit('task-deleted', data.taskId);
    });

    // Comment added
    socket.on('comment-added', (data: { projectId: string; taskId: number; comment: any }) => {
      socket.to(`project:${data.projectId}`).emit('comment-added', data);
    });

    // Board updates
    socket.on('board-updated', (data: { projectId: string; board: any }) => {
      socket.to(`project:${data.projectId}`).emit('board-updated', data.board);
    });

    // Member added
    socket.on('member-added', (data: { projectId: string; member: any }) => {
      socket.to(`project:${data.projectId}`).emit('member-added', data.member);
    });

    // Notification
    socket.on('notification', (data: { userId: number; notification: any }) => {
      io.to(`user:${data.userId}`).emit('notification', data.notification);
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${userId}`);
    });
  });

  return io;
};

export let io: SocketIOServer;
