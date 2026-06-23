import { Response } from 'express';
import db from '../database/schema';
import { AuthRequest } from '../middleware/auth';

export const createProject = async (req: AuthRequest, res: Response) => {
  const { name, description } = req.body;
  const userId = req.user!.userId;

  if (!name) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  try {
    await db.read();
    
    const newProjectId = db.data.projects.length > 0 ? Math.max(...db.data.projects.map(p => p.id)) + 1 : 1;
    
    const newProject = {
      id: newProjectId,
      name,
      description: description || undefined,
      owner_id: userId,
      created_at: new Date().toISOString(),
    };

    db.data.projects.push(newProject);

    // Add owner as a member
    const newMemberId = db.data.project_members.length > 0 ? Math.max(...db.data.project_members.map(m => m.id)) + 1 : 1;
    db.data.project_members.push({
      id: newMemberId,
      project_id: newProjectId,
      user_id: userId,
      role: 'owner',
      joined_at: new Date().toISOString(),
    });

    // Create default boards
    const boards = ['To Do', 'In Progress', 'Done'];
    boards.forEach((boardName, index) => {
      const newBoardId = db.data.boards.length > 0 ? Math.max(...db.data.boards.map(b => b.id)) + 1 : 1;
      db.data.boards.push({
        id: newBoardId,
        project_id: newProjectId,
        name: boardName,
        order_index: index,
        created_at: new Date().toISOString(),
      });
    });

    await db.write();
    
    res.status(201).json(newProject);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create project' });
  }
};

export const getProjects = async (req: AuthRequest, res: Response) => {
  const userId = req.user!.userId;

  try {
    await db.read();
    
    const userProjectIds = db.data.project_members
      .filter(pm => pm.user_id === userId)
      .map(pm => pm.project_id);

    const projects = db.data.projects
      .filter(p => userProjectIds.includes(p.id))
      .map(p => ({
        ...p,
        member_count: db.data.project_members.filter(pm => pm.project_id === p.id).length,
      }))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
};

export const getProject = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.userId;
  const projectId = parseInt(id);

  try {
    await db.read();
    
    const project = db.data.projects.find(p => p.id === projectId);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if user is a member
    const member = db.data.project_members.find(pm => pm.project_id === projectId && pm.user_id === userId);
    
    if (!member) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get members with user details
    const members = db.data.project_members
      .filter(pm => pm.project_id === projectId)
      .map(pm => {
        const user = db.data.users.find(u => u.id === pm.user_id);
        return {
          ...pm,
          email: user?.email,
          name: user?.name,
          avatar: user?.avatar,
        };
      });

    // Get boards
    const boards = db.data.boards
      .filter(b => b.project_id === projectId)
      .sort((a, b) => a.order_index - b.order_index);

    res.json({
      ...project,
      members,
      boards,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch project' });
  }
};

export const updateProject = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, description } = req.body;
  const userId = req.user!.userId;
  const projectId = parseInt(id);

  try {
    await db.read();
    
    const project = db.data.projects.find(p => p.id === projectId);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if user is owner
    const member = db.data.project_members.find(pm => pm.project_id === projectId && pm.user_id === userId && pm.role === 'owner');
    
    if (!member) {
      return res.status(403).json({ error: 'Only owner can update project' });
    }

    const projectIndex = db.data.projects.findIndex(p => p.id === projectId);
    db.data.projects[projectIndex] = {
      ...project,
      name: name || project.name,
      description: description !== undefined ? description : project.description,
    };

    await db.write();
    
    res.json(db.data.projects[projectIndex]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update project' });
  }
};

export const deleteProject = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.userId;
  const projectId = parseInt(id);

  try {
    await db.read();
    
    const project = db.data.projects.find(p => p.id === projectId);
    
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Check if user is owner
    const member = db.data.project_members.find(pm => pm.project_id === projectId && pm.user_id === userId && pm.role === 'owner');
    
    if (!member) {
      return res.status(403).json({ error: 'Only owner can delete project' });
    }

    // Delete project and related data
    db.data.projects = db.data.projects.filter(p => p.id !== projectId);
    db.data.project_members = db.data.project_members.filter(pm => pm.project_id !== projectId);
    db.data.boards = db.data.boards.filter(b => b.project_id !== projectId);
    db.data.tasks = db.data.tasks.filter(t => {
      const board = db.data.boards.find(b => b.id === t.board_id);
      return board?.project_id !== projectId;
    });

    await db.write();
    
    res.json({ message: 'Project deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete project' });
  }
};

export const addMember = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { email } = req.body;
  const userId = req.user!.userId;
  const projectId = parseInt(id);

  try {
    await db.read();
    
    // Check if user is owner
    const member = db.data.project_members.find(pm => pm.project_id === projectId && pm.user_id === userId && pm.role === 'owner');
    
    if (!member) {
      return res.status(403).json({ error: 'Only owner can add members' });
    }

    // Find user by email
    const userToAdd = db.data.users.find(u => u.email === email);
    
    if (!userToAdd) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if already a member
    const existingMember = db.data.project_members.find(pm => pm.project_id === projectId && pm.user_id === userToAdd.id);
    if (existingMember) {
      return res.status(400).json({ error: 'User is already a member' });
    }

    // Add member
    const newMemberId = db.data.project_members.length > 0 ? Math.max(...db.data.project_members.map(m => m.id)) + 1 : 1;
    db.data.project_members.push({
      id: newMemberId,
      project_id: projectId,
      user_id: userToAdd.id,
      role: 'member',
      joined_at: new Date().toISOString(),
    });

    await db.write();
    
    res.json({ message: 'Member added successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add member' });
  }
};
