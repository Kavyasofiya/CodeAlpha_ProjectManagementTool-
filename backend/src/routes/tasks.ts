import { Router } from 'express';
import { createTask, getTasks, getTask, updateTask, updateTaskOrder, deleteTask } from '../controllers/taskController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, createTask);
router.get('/board/:board_id', authenticate, getTasks);
router.get('/:id', authenticate, getTask);
router.put('/:id', authenticate, updateTask);
router.put('/order', authenticate, updateTaskOrder);
router.delete('/:id', authenticate, deleteTask);

export default router;
