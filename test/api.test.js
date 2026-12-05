import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import app from '../app.js';
import Task from '../src/models/task.js';
import { validateCategoryInput, validateTaskInput } from '../src/utils/validation.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

describe('validación de datos', () => {
  it('valida campos requeridos, completado y fecha de tarea', () => {
    assert.deepEqual(validateTaskInput({ title: 'Revisar API', dueDate: '2026-11-09' }).errors, []);
    assert.ok(validateTaskInput({ title: 'A', status: 'listo' }).errors.length > 0);
    assert.ok(validateTaskInput({ title: 'Tarea válida', dueDate: '2026-02-31' }).errors.length > 0);
    assert.deepEqual(validateTaskInput({ description: 'Cambio' }, { partial: true }).errors, []);
  });

  it('guarda el estado de tarea como pendiente o listo', () => {
    const status = Task.schema.path('status');
    assert.equal(status.defaultValue, 'pendiente');
    assert.deepEqual(status.enumValues, ['pendiente', 'listo']);
  });

  it('valida los datos de las categorías', () => {
    assert.ok(validateCategoryInput({ name: 'A' }).errors.length > 0);
    assert.deepEqual(validateCategoryInput({ name: 'Trabajo', description: 'Diario' }).errors, []);
    assert.deepEqual(validateCategoryInput({ name: 'Personal' }, { partial: true }).errors, []);
    assert.deepEqual(validateCategoryInput({ description: 'Actualizada' }, { partial: true }).errors, []);
    assert.ok(validateCategoryInput({}, { partial: true }).errors.length > 0);
  });
});

describe('rutas HTTP', () => {
  it('sirve la interfaz React y la hoja de Tailwind compilada', async () => {
    const response = await fetch(baseUrl);
    assert.equal(response.status, 200);
    const html = await response.text();
    const cssPath = html.match(/href="([^"]+\.css)"/)?.[1];
    const faviconPath = html.match(/<link rel="icon"[^>]+href="([^"]+)"/)?.[1];
    assert.ok(cssPath, 'La interfaz debe enlazar el CSS de producción.');
    assert.equal(faviconPath, '/favicon.svg');
    const cssResponse = await fetch(new URL(cssPath, baseUrl));
    assert.equal(cssResponse.status, 200);
    assert.match(await cssResponse.text(), /--color-paper/);
    const faviconResponse = await fetch(new URL(faviconPath, baseUrl));
    assert.equal(faviconResponse.status, 200);
    assert.match(await faviconResponse.text(), /<svg/);
    assert.equal((await fetch(`${baseUrl}/tasks/pending`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/tasks/completed`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/tasks`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/tasks/all`)).status, 200);
    assert.equal((await fetch(`${baseUrl}/legacy`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/js/gestortareas.js`)).status, 404);
  });

  it('rechaza filtros, identificadores y JSON incorrectos', async () => {
    assert.equal((await fetch(`${baseUrl}/api/tasks?status=other`)).status, 400);
    assert.equal((await fetch(`${baseUrl}/api/tasks/not-an-id/complete`, { method: 'POST' })).status, 400);
    assert.equal((await fetch(`${baseUrl}/api/categories/not-an-id`, { method: 'DELETE' })).status, 400);
    assert.equal((await fetch(`${baseUrl}/api/categories/not-an-id`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Nuevo nombre' })
    })).status, 400);
    const malformed = await fetch(`${baseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{bad'
    });
    assert.equal(malformed.status, 400);
    assert.equal((await fetch(`${baseUrl}/api/unknown`)).status, 404);
  });
});
