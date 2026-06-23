import { Response } from 'express';
import db from '../database/schema';
import { AuthRequest } from '../middleware/auth';

export const createComment = async (req: AuthRequest, res: Response) => {
  const { task_id, content } = req.body;
  const userId = req.user!.userId;

  if (!task_id || !content) {
    return res.status(400).json({ error: 'Task ID and content are required' });
  }

  try {
    await db.read();
    
    const newCommentId = db.data.comments.length > 0 ? Math.max(...db.data.comments.map(c => c.id)) + 1 : 1;
    
    const newComment = {
      id: newCommentId,
      task_id,
      user_id: userId,
      content,
      created_at: new Date().toISOString(),
    };

    db.data.comments.push(newComment);

    // Get task info for notification
    const task = db.data.tasks.find(t => t.id === task_id);
    
    // Notify task creator if commenter is not the creator
    if (task && task.created_by !== userId) {
      const newNotificationId = db.data.notifications.length > 0 ? Math.max(...db.data.notifications.map(n => n.id)) + 1 : 1;
      db.data.notifications.push({
        id: newNotificationId,
        user_id: task.created_by,
        type: 'comment_added',
        title: 'New Comment',
        message: `New comment on task: ${task.title}`,
        task_id,
        read: false,
        created_at: new Date().toISOString(),
      });
    }

    await db.write();

    // Add user details to response
    const user = db.data.users.find(u => u.id === userId);

    res.status(201).json({
      ...newComment,
      name: user?.name,
      avatar: user?.avatar,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create comment' });
  }
};

export const getComments = async (req: AuthRequest, res: Response) => {
  const { task_id } = req.params;
  const taskId = parseInt(task_id);

  try {
    await db.read();
    
    const comments = db.data.comments
      .filter(c => c.task_id === taskId)
      .map(c => {
        const user = db.data.users.find(u => u.id === c.user_id);
        return {
          ...c,
          name: user?.name,
          avatar: user?.avatar,
        };
      })
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
};

export const deleteComment = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.userId;
  const commentId = parseInt(id);

  try {
    await db.read();
    
    const comment = db.data.comments.find(c => c.id === commentId);
    
    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    // Only allow deletion by comment author
    if (comment.user_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.data.comments = db.data.comments.filter(c => c.id !== commentId);
    await db.write();
    
    res.json({ message: 'Comment deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
};
