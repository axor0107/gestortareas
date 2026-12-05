import { Router } from 'express';
import { renderReactApp } from '../controllers/viewController.js';

const router = Router();

router.get(['/', '/tasks', '/tasks/all', '/tasks/pending', '/tasks/completed'], renderReactApp);

export default router;
