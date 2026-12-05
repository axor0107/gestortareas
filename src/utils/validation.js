import mongoose from 'mongoose';

const taskFields = new Set(['title', 'description', 'category', 'dueDate']);

export function validateTaskInput(body, { partial = false } = {}) {
  const errors = [];
  const input = {};

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { input, errors: ['El cuerpo de la solicitud debe ser un objeto JSON.'] };
  }

  for (const field of Object.keys(body)) {
    if (!taskFields.has(field)) {
      errors.push(`El campo "${field}" no está permitido.`);
    }
  }

  if (!partial || Object.hasOwn(body, 'title')) {
    if (typeof body.title !== 'string' || body.title.trim().length < 2 || body.title.trim().length > 120) {
      errors.push('El título es obligatorio y debe tener entre 2 y 120 caracteres.');
    } else {
      input.title = body.title.trim();
    }
  }

  if (Object.hasOwn(body, 'description')) {
    if (typeof body.description !== 'string' || body.description.length > 1000) {
      errors.push('La descripción debe ser texto de hasta 1000 caracteres.');
    } else {
      input.description = body.description.trim();
    }
  }

  if (Object.hasOwn(body, 'category')) {
    if (body.category === '' || body.category === null) {
      input.category = null;
    } else if (typeof body.category !== 'string' || !mongoose.isValidObjectId(body.category)) {
      errors.push('La categoría debe ser un identificador válido.');
    } else {
      input.category = body.category;
    }
  }

  if (Object.hasOwn(body, 'dueDate')) {
    if (body.dueDate === '' || body.dueDate === null) {
      input.dueDate = null;
    } else if (
      typeof body.dueDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/.test(body.dueDate) ||
      Number.isNaN(Date.parse(body.dueDate)) ||
      (body.dueDate.length === 10 && new Date(body.dueDate).toISOString().slice(0, 10) !== body.dueDate)
    ) {
      errors.push('La fecha límite debe ser una fecha válida en formato ISO.');
    } else {
      input.dueDate = new Date(body.dueDate);
    }
  }

  if (partial && Object.keys(body).length === 0) {
    errors.push('Debe indicar al menos un campo para actualizar.');
  }

  return { input, errors };
}

export function validateCategoryInput(body, { partial = false } = {}) {
  const errors = [];
  const input = {};
  const allowedFields = new Set(['name', 'description']);

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { input, errors: ['El cuerpo de la solicitud debe ser un objeto JSON.'] };
  }

  for (const field of Object.keys(body)) {
    if (!allowedFields.has(field)) {
      errors.push(`El campo "${field}" no está permitido.`);
    }
  }

  if (!partial || Object.hasOwn(body, 'name')) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 60) {
      errors.push('El nombre es obligatorio y debe tener entre 2 y 60 caracteres.');
    } else {
      input.name = body.name.trim();
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.length > 250) {
      errors.push('La descripción debe ser texto de hasta 250 caracteres.');
    } else {
      input.description = body.description.trim();
    }
  }

  if (partial && Object.keys(body).length === 0) {
    errors.push('Debe indicar al menos un campo para actualizar.');
  }

  return { input, errors };
}
