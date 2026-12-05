import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import categoryRoutes from './src/routes/categoryRoutes.js';
import taskRoutes from './src/routes/taskRoutes.js';
import viewRoutes from './src/routes/viewRoutes.js';
import { errorHandler, notFoundHandler } from './src/middleware/errorHandler.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = currentDirectory;
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(projectDirectory, 'public')));
app.use('/', viewRoutes);

app.use('/api/tasks', taskRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api', notFoundHandler);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
