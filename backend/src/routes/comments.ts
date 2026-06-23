import { Router } from 'express';
import { createComment, getComments, deleteComment } from '../controllers/commentController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, createComment);
router.get('/task/:task_id', authenticate, getComments);
router.delete('/:id', authenticate, deleteComment);

export default router;
