import mongoose from 'mongoose';
import Category from '../models/category.js';
import Task from '../models/task.js';
import { validateCategoryInput } from '../utils/validation.js';

export async function listCategories(_req, res) {
  const categories = await Category.find().sort({ name: 1 });
  return res.json({ data: categories });
}

export async function createCategory(req, res) {
  const { input, errors } = validateCategoryInput(req.body);
  if (errors.length) return res.status(400).json({ error: 'Datos de categoría no válidos.', details: errors });

  const category = await Category.create(input);
  return res.status(201).json({ data: category });
}

export async function updateCategory(req, res) {
  const { input, errors } = validateCategoryInput(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ error: 'Datos de categoría no válidos.', details: errors });

  const category = await Category.findByIdAndUpdate(
    req.params.categoryId,
    { $set: input },
    { new: true, runValidators: true }
  );

  if (!category) return res.status(404).json({ error: 'No se encontró la categoría.' });
  return res.json({ data: category });
}

export async function deleteCategory(req, res) {
  const session = await mongoose.startSession();
  let deletedCategory;
  let unassignedTasks = 0;

  try {
    await session.withTransaction(async () => {
      deletedCategory = await Category.findById(req.params.categoryId).session(session);
      if (!deletedCategory) return;

      const result = await Task.updateMany(
        { category: deletedCategory._id },
        { $set: { category: null } },
        { session }
      );
      unassignedTasks = result.modifiedCount;
      await Category.deleteOne({ _id: deletedCategory._id }, { session });
    });
  } finally {
    await session.endSession();
  }

  if (!deletedCategory) return res.status(404).json({ error: 'No se encontró la categoría.' });
  return res.json({
    message: 'Categoría eliminada correctamente.',
    data: { id: deletedCategory.id, unassignedTasks }
  });
}

export async function listTasksByCategory(req, res) {
  const { categoryId } = req.params;
  if (!mongoose.isValidObjectId(categoryId)) {
    return res.status(400).json({ error: 'El identificador de categoría no es válido.' });
  }

  if (!(await Category.exists({ _id: categoryId }))) {
    return res.status(404).json({ error: 'No se encontró la categoría.' });
  }

  const filters = { category: categoryId, deletedAt: null };
  const { status } = req.query;
  if (status === 'pendiente' || status === 'incomplete') filters.status = 'pendiente';
  else if (status === 'listo' || status === 'completed') filters.status = 'listo';
  else if (status && status !== 'all') {
    return res.status(400).json({ error: 'El parámetro status debe ser pendiente, listo o all.' });
  }

  const tasks = await Task.find(filters)
    .populate('category', 'name description')
    .sort({ createdAt: -1 });
  return res.json({ data: tasks });
}
