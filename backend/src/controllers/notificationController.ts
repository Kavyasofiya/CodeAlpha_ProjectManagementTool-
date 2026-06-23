import { Response } from 'express';
import db from '../database/schema';
import { AuthRequest } from '../middleware/auth';

export const getNotifications = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;

  try {
    await db.read();
    
    const notifications = db.data.notifications
      .filter(n => n.user_id === userId)
      .map(n => {
        const project = db.data.projects.find(p => p.id === n.project_id);
        const task = db.data.tasks.find(t => t.id === n.task_id);
        return {
          ...n,
          project_name: project?.name,
          task_title: task?.title,
        };
      })
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 50);

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

export const markAsRead = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.userId;
  const notificationId = parseInt(id);

  try {
    await db.read();
    
    const notificationIndex = db.data.notifications.findIndex(n => n.id === notificationId);
    
    if (notificationIndex === -1) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    if (db.data.notifications[notificationIndex].user_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    db.data.notifications[notificationIndex].read = true;
    await db.write();
    
    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
};

export const markAllAsRead = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;

  try {
    await db.read();
    
    db.data.notifications.forEach(n => {
      if (n.user_id === userId) {
        n.read = true;
      }
    });

    await db.write();
    
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
};
