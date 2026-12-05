import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'El título de la tarea es obligatorio.'],
      trim: true,
      minlength: [2, 'El título debe tener al menos 2 caracteres.'],
      maxlength: [120, 'El título no puede superar 120 caracteres.']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'La descripción no puede superar 1000 caracteres.'],
      default: ''
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null
    },
    status: {
      type: String,
      enum: {
        values: ['pendiente', 'listo'],
        message: 'El estado debe ser pendiente o listo.'
      },
      default: 'pendiente',
      required: true
    },
    dueDate: {
      type: Date,
      default: null
    },
    deletedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

taskSchema.index({ status: 1, deletedAt: 1, createdAt: -1 });
taskSchema.index({ category: 1, deletedAt: 1 });

export default mongoose.model('Task', taskSchema);
