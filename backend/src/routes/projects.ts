import { Router } from 'express';
import { createProject, getProjects, getProject, updateProject, deleteProject, addMember } from '../controllers/projectController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, createProject);
router.get('/', authenticate, getProjects);
router.get('/:id', authenticate, getProject);
router.put('/:id', authenticate, updateProject);
router.delete('/:id', authenticate, deleteProject);
router.post('/:id/members', authenticate, addMember);

export default router;
