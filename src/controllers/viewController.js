import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const appFile = path.resolve(currentDirectory, '../../public/build/index.html');

export function renderReactApp(_req, res, next) {
  res.sendFile(appFile, (error) => {
    if (error) next(error);
  });
}
