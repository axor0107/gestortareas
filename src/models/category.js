import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'El nombre de la categoría es obligatorio.'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres.'],
      maxlength: [60, 'El nombre no puede superar 60 caracteres.']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [250, 'La descripción no puede superar 250 caracteres.'],
      default: ''
    }
  },
  { timestamps: true }
);

categorySchema.index({ name: 1 }, { unique: true });

export default mongoose.model('Category', categorySchema);
