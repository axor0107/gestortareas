import 'dotenv/config';
import app from './app.js';
import { connectDatabase } from './src/config/database.js';

const port = Number(process.env.PORT) || 3000;

try {
  await connectDatabase();
  app.listen(port, () => {
    console.log(`Servidor disponible en http://localhost:${port}`);
  });
} catch (error) {
  console.error('No se pudo iniciar la aplicación:', error.message);
  process.exitCode = 1;
}
