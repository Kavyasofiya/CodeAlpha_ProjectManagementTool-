import { Response } from 'express';
import db from '../database/schema';
import { AuthRequest } from '../middleware/auth';

export const createTask = async (req: AuthRequest, res: Response) => {
  const { board_id, title, description, assigned_to, priority, due_date } = req.body;
  const userId = req.user!.userId;

  if (!board_id || !title) {
    return res.status(400).json({ error: 'Board ID and title are required' });
  }

  try {
    await db.read();
    
    // Get max order_index for the board
    const boardTasks = db.data.tasks.filter(t => t.board_id === board_id);
    const maxOrder = boardTasks.length > 0 ? Math.max(...boardTasks.map(t => t.order_index)) : 0;
    const orderIndex = maxOrder + 1;

    const newTaskId = db.data.tasks.length > 0 ? Math.max(...db.data.tasks.map(t => t.id)) + 1 : 1;
    
    const newTask = {
      id: newTaskId,
      board_id,
      title,
      description: description || undefined,
      assigned_to: assigned_to || undefined,
      priority: priority || 'medium',
      due_date: due_date || undefined,
      order_index: orderIndex,
      created_by: userId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    db.data.tasks.push(newTask);

    // Create notification for assigned user
    if (assigned_to && assigned_to !== userId) {
      const board = db.data.boards.find(b => b.id === board_id);
      const newNotificationId = db.data.notifications.length > 0 ? Math.max(...db.data.notifications.map(n => n.id)) + 1 : 1;
      db.data.notifications.push({
        id: newNotificationId,
        user_id: assigned_to,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `You have been assigned to task: ${title}`,
        task_id: newTaskId,
        project_id: board?.project_id,
        read: false,
        created_at: new Date().toISOString(),
      });
    }

    await db.write();

    // Add user details to response
    const assignedUser = db.data.users.find(u => u.id === newTask.assigned_to);
    const createdByUser = db.data.users.find(u => u.id === newTask.created_by);

    res.status(201).json({
      ...newTask,
      assigned_to_name: assignedUser?.name,
      assigned_to_email: assignedUser?.email,
      created_by_name: createdByUser?.name,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create task' });
  }
};

export const getTasks = async (req: AuthRequest, res: Response) => {
  const { board_id } = req.params;
  const boardId = parseInt(board_id);

  try {
    await db.read();
    
    const tasks = db.data.tasks
      .filter(t => t.board_id === boardId)
      .sort((a, b) => a.order_index - b.order_index)
      .map(t => {
        const assignedUser = db.data.users.find(u => u.id === t.assigned_to);
        const createdByUser = db.data.users.find(u => u.id === t.created_by);
        return {
          ...t,
          assigned_to_name: assignedUser?.name,
          assigned_to_email: assignedUser?.email,
          created_by_name: createdByUser?.name,
        };
      });

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};

export const getTask = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const taskId = parseInt(id);

  try {
    await db.read();
    
    const task = db.data.tasks.find(t => t.id === taskId);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const assignedUser = db.data.users.find(u => u.id === task.assigned_to);
    const createdByUser = db.data.users.find(u => u.id === task.created_by);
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

    res.json({
      ...task,
      assigned_to_name: assignedUser?.name,
      assigned_to_email: assignedUser?.email,
      created_by_name: createdByUser?.name,
      comments,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch task' });
  }
};

export const updateTask = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, description, assigned_to, status, priority, due_date, board_id } = req.body;
  const taskId = parseInt(id);

  try {
    await db.read();
    
    const taskIndex = db.data.tasks.findIndex(t => t.id === taskId);
    
    if (taskIndex === -1) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = db.data.tasks[taskIndex];
    db.data.tasks[taskIndex] = {
      ...task,
      title: title || task.title,
      description: description !== undefined ? description : task.description,
      assigned_to: assigned_to !== undefined ? assigned_to : task.assigned_to,
      status: status || task.status,
      priority: priority || task.priority,
      due_date: due_date !== undefined ? due_date : task.due_date,
      board_id: board_id || task.board_id,
      updated_at: new Date().toISOString(),
    };

    await db.write();

    const assignedUser = db.data.users.find(u => u.id === db.data.tasks[taskIndex].assigned_to);
    const createdByUser = db.data.users.find(u => u.id === db.data.tasks[taskIndex].created_by);

    res.json({
      ...db.data.tasks[taskIndex],
      assigned_to_name: assignedUser?.name,
      created_by_name: createdByUser?.name,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update task' });
  }
};

export const updateTaskOrder = async (req: AuthRequest, res: Response) => {
  const { tasks } = req.body;

  if (!Array.isArray(tasks)) {
    return res.status(400).json({ error: 'Tasks must be an array' });
  }

  try {
    await db.read();
    
    tasks.forEach((taskUpdate: any) => {
      const taskIndex = db.data.tasks.findIndex(t => t.id === taskUpdate.id);
      if (taskIndex !== -1) {
        db.data.tasks[taskIndex].order_index = taskUpdate.order_index;
        db.data.tasks[taskIndex].board_id = taskUpdate.board_id;
      }
    });

    await db.write();
    
    res.json({ message: 'Task order updated' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update task order' });
  }
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const taskId = parseInt(id);

  try {
    await db.read();
    
    db.data.tasks = db.data.tasks.filter(t => t.id !== taskId);
    db.data.comments = db.data.comments.filter(c => c.task_id !== taskId);

    await db.write();
    
    res.json({ message: 'Task deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
};
