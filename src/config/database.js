import mongoose from 'mongoose';
import Category from '../models/category.js';
import Task from '../models/task.js';

async function migrateTaskStatus() {
  const collection = mongoose.connection.collection(Task.collection.name);
  await collection.updateMany(
    { status: { $exists: false } },
    [
      {
        $set: {
          status: {
            $cond: [{ $eq: ['$completed', true] }, 'listo', 'pendiente']
          }
        }
      }
    ]
  );
  await collection.updateMany(
    { completed: { $exists: true } },
    { $unset: { completed: '' } }
  );
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error('La variable de entorno MONGODB_URI es obligatoria.');
  }

  await mongoose.connect(uri);
  await migrateTaskStatus();
  await Promise.all([Task.init(), Category.init()]);
  console.log('Conexión con MongoDB establecida.');
}
