import mongoose from 'mongoose';
import Category from '../models/category.js';
import Task from '../models/task.js';
import { validateTaskInput } from '../utils/validation.js';

const taskResponse = (query) => query.populate('category', 'name description');

export async function listTasks(req, res) {
  const filters = { deletedAt: null };
  const status = req.statusOverride ?? req.query.status;
  const { category } = req.query;

  if (status === 'pendiente' || status === 'incomplete') filters.status = 'pendiente';
  else if (status === 'listo' || status === 'completed') filters.status = 'listo';
  else if (status && status !== 'all') {
    return res.status(400).json({ error: 'El parámetro status debe ser pendiente, listo o all.' });
  }

  if (category) {
    if (!mongoose.isValidObjectId(category)) {
      return res.status(400).json({ error: 'El identificador de categoría no es válido.' });
    }
    filters.category = category;
  }

  const tasks = await taskResponse(Task.find(filters).sort({ createdAt: -1 }));
  return res.json({ data: tasks });
}

export async function createTask(req, res) {
  const { input, errors } = validateTaskInput(req.body);
  if (errors.length) return res.status(400).json({ error: 'Datos de tarea no válidos.', details: errors });

  if (input.category && !(await Category.exists({ _id: input.category }))) {
    return res.status(400).json({ error: 'La categoría indicada no existe.' });
  }

  const task = await Task.create(input);
  await task.populate('category', 'name description');
  return res.status(201).json({ data: task });
}

export async function updateTask(req, res) {
  const { input, errors } = validateTaskInput(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: 'Datos de tarea no válidos.', details: errors });

  if (input.category && !(await Category.exists({ _id: input.category }))) {
    return res.status(400).json({ error: 'La categoría indicada no existe.' });
  }

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: input },
    { new: true, runValidators: true }
  ).populate('category', 'name description');

  if (!task) return res.status(404).json({ error: 'No se encontró la tarea.' });
  return res.json({ data: task });
}

export async function completeTask(req, res) {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: { status: 'listo' } },
    { new: true }
  ).populate('category', 'name description');

  if (!task) return res.status(404).json({ error: 'No se encontró la tarea.' });
  return res.json({ data: task });
}

export async function deleteTask(req, res) {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { new: true }
  );

  if (!task) return res.status(404).json({ error: 'No se encontró la tarea.' });
  return res.json({ message: 'Tarea eliminada correctamente.', data: { id: task.id, deletedAt: task.deletedAt } });
}
