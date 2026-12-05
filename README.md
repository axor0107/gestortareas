# Gestión de tareas

Aplicación web y API REST desarrolladas con Node.js, Express y MongoDB.

## Requisitos

- Node.js 20 o posterior
- MongoDB local o una instancia accesible por red

## Configuración y ejecución

Define `MONGODB_URI` en un archivo `.env` en la raíz del proyecto. Opcionalmente, define `PORT` (por defecto `3000`).

```env
MONGODB_URI=mongodb://127.0.0.1:27017/gestortareas
PORT=3000
```

Instala dependencias con `npm install` e inicia la aplicación con `npm start` o usa `npm run dev` durante el desarrollo. Ambos comandos generan primero la versión React con Vite. La interfaz queda disponible en `http://localhost:3000`.

La interfaz está desarrollada con React y Tailwind CSS, compilados mediante Vite. Sus vistas son `/tasks/pending`, `/tasks/completed` y `/tasks` (todas las tareas). Desde React se pueden administrar tareas y categorías; las peticiones se realizan a la API REST bajo `/api`.

## API

Las respuestas correctas incluyen los datos en `data`; los errores incluyen `error` y, en las validaciones, pueden incluir `details`. Las tareas se eliminan de forma lógica y no aparecen en los listados posteriores.

| Método | Ruta | Acción |
| --- | --- | --- |
| `POST` | `/api/tasks` | Crear una tarea con estado `pendiente` |
| `GET` | `/api/tasks` | Listar tareas; admite `?status=pendiente`, `?status=listo` o `?status=all` |
| `GET` | `/api/tasks/pending` | Listar tareas incompletas |
| `GET` | `/api/tasks/completed` | Listar tareas completadas |
| `PATCH` | `/api/tasks/:id` | Actualizar título, descripción, categoría o fecha límite |
| `POST` o `PATCH` | `/api/tasks/:id/complete` | Marcar una tarea con estado `listo` |
| `DELETE` | `/api/tasks/:id` | Eliminar una tarea |
| `POST` | `/api/categories` | Crear una categoría |
| `GET` | `/api/categories` | Listar categorías |
| `PATCH` | `/api/categories/:categoryId` | Actualizar el nombre o la descripción de una categoría |
| `DELETE` | `/api/categories/:categoryId` | Eliminar una categoría y dejar sin categoría sus tareas asociadas |
| `GET` | `/api/categories/:categoryId/tasks` | Listar tareas de una categoría; admite los mismos estados |

Las tareas guardan `status` como `pendiente` o `listo`; al crearlas, el estado inicial es `pendiente`. Aceptan `title` (obligatorio, de 2 a 120 caracteres), `description` (opcional, hasta 1000 caracteres), `category` (ID opcional) y `dueDate` (fecha ISO opcional). La categoría debe existir. Los filtros antiguos `incomplete` y `completed` se aceptan como alias. Las categorías aceptan `name` (obligatorio, de 2 a 60 caracteres) y `description` (opcional, hasta 250 caracteres); el nombre no se puede repetir.
