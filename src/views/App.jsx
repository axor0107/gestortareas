import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const taskDateFormatter = new Intl.DateTimeFormat('es', { dateStyle: 'medium' });
const headerDateFormatter = new Intl.DateTimeFormat('es', {
  weekday: 'long',
  day: 'numeric',
  month: 'long'
});

const statusForPath = () => {
  if (window.location.pathname === '/tasks/completed') return 'listo';
  if (
    window.location.pathname === '/tasks' ||
    window.location.pathname === '/tasks/all' ||
    new URLSearchParams(window.location.search).get('status') === 'all'
  ) return 'all';
  return 'pendiente';
};

const listUrl = (status, category) => {
  const params = new URLSearchParams();
  if (category) params.set('category', category);

  if (status === 'pendiente') return `/api/tasks/pending${params.size ? `?${params}` : ''}`;
  if (status === 'listo') return `/api/tasks/completed${params.size ? `?${params}` : ''}`;
  params.set('status', 'all');
  return `/api/tasks?${params}`;
};

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: options.body
      ? { 'Content-Type': 'application/json', ...options.headers }
      : options.headers
  });
  const result = await response.json();

  if (!response.ok) {
    const details = Array.isArray(result.details) ? result.details.join(' ') : '';
    throw new Error([result.error, details].filter(Boolean).join(' ') || 'No se pudo completar la operación.');
  }

  return result;
}

function formatDate(value) {
  if (!value) return '';
  return taskDateFormatter.format(new Date(value));
}

function dateInputValue(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

function readThemePreference() {
  try {
    return {
      theme: window.localStorage.getItem('gestortareas-theme') === 'dark' ? 'dark' : 'light',
      error: ''
    };
  } catch {
    return { theme: 'light', error: 'No se pudo leer el tema guardado en este navegador.' };
  }
}

export default function App() {
  const [themePreference] = useState(readThemePreference);
  const [theme, setTheme] = useState(themePreference.theme);
  const [themeError, setThemeError] = useState(themePreference.error);
  const [status] = useState(statusForPath);
  const [tasks, setTasks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(() => new URLSearchParams(window.location.search).get('notice') ?? '');
  const [error, setError] = useState('');
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', category: '', dueDate: '' });
  const [categoryFilter, setCategoryFilter] = useState(() => new URLSearchParams(window.location.search).get('category') ?? '');
  const [editingCategory, setEditingCategory] = useState(null);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const taskListRef = useRef(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem('gestortareas-theme', theme);
      setThemeError('');
    } catch {
      setThemeError('No se pudo guardar el tema en este navegador.');
    }
  }, [theme]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await request(listUrl(status, categoryFilter));
      setTasks(data);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [status, categoryFilter]);

  const loadCategories = useCallback(async () => {
    try {
      const { data } = await request('/api/categories');
      setCategories(data);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, []);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useLayoutEffect(() => {
    const taskList = taskListRef.current;
    if (!taskList || loading || tasks.length === 0) return undefined;

    const styles = window.getComputedStyle(taskList);
    const rowHeight = Number.parseFloat(styles.gridAutoRows);
    const rowGap = Number.parseFloat(styles.rowGap);
    const resizeObserver = new ResizeObserver((entries) => {
      entries.forEach(({ target }) => {
        const rowSpan = Math.ceil((target.getBoundingClientRect().height + rowGap) / (rowHeight + rowGap));
        target.style.gridRowEnd = `span ${rowSpan}`;
      });
    });

    taskList.querySelectorAll('.task-card').forEach((card) => resizeObserver.observe(card));
    return () => {
      resizeObserver.disconnect();
      taskList.querySelectorAll('.task-card').forEach((card) => {
        card.style.gridRowEnd = '';
      });
    };
  }, [loading, tasks]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function updateCategoryField(event) {
    setCategoryForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  function resetForm() {
    setEditingTask(null);
    setForm({ title: '', description: '', category: '', dueDate: '' });
  }

  function resetCategoryForm() {
    setEditingCategory(null);
    setCategoryForm({ name: '', description: '' });
  }

  function beginEdit(task) {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description ?? '',
      category: task.category?._id ?? '',
      dueDate: dateInputValue(task.dueDate)
    });
    document.querySelector('#task-title')?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submitTask(event) {
    event.preventDefault();
    setNotice('');
    setError('');
    const payload = {
      title: form.title,
      description: form.description,
      category: form.category || null,
      dueDate: form.dueDate || null
    };

    try {
      if (editingTask) {
        await request(`/api/tasks/${editingTask._id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload)
        });
        setNotice('Tarea actualizada correctamente.');
        resetForm();
        await loadTasks();
      } else {
        await request('/api/tasks', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        resetForm();
        if (status !== 'pendiente') {
          window.location.assign('/tasks/pending?notice=Tarea%20creada%20correctamente.');
          return;
        }
        setNotice('Tarea creada correctamente.');
        await loadTasks();
      }
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function submitCategory(event) {
    event.preventDefault();
    setNotice('');
    setError('');
    try {
      const id = editingCategory?._id;
      await request(id ? `/api/categories/${id}` : '/api/categories', {
        method: id ? 'PATCH' : 'POST',
        body: JSON.stringify(categoryForm)
      });
      resetCategoryForm();
      await Promise.all([loadCategories(), loadTasks()]);
      setNotice(id ? 'Categoría actualizada.' : 'Categoría creada.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function beginEditCategory(category) {
    setEditingCategory(category);
    setCategoryForm({ name: category.name, description: category.description ?? '' });
    document.querySelector('#category-name')?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function deleteCategory(category) {
    if (!window.confirm('¿Eliminar esta categoría? Las tareas asociadas conservarán sus datos, pero quedarán sin categoría.')) return;
    setNotice('');
    setError('');
    try {
      const { message } = await request(`/api/categories/${category._id}`, { method: 'DELETE' });
      if (editingCategory?._id === category._id) resetCategoryForm();
      const filterWasDeleted = categoryFilter === category._id;
      await loadCategories();
      if (filterWasDeleted) {
        setCategoryFilter('');
        const url = new URL(window.location.href);
        url.searchParams.delete('category');
        window.history.replaceState({}, '', `${url.pathname}${url.search}`);
      } else {
        await loadTasks();
      }
      setNotice(message);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function completeTask(taskId) {
    setNotice('');
    setError('');
    try {
      await request(`/api/tasks/${taskId}/complete`, { method: 'POST' });
      setNotice('Tarea completada correctamente.');
      await loadTasks();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteTask(task) {
    if (!window.confirm('¿Eliminar esta tarea?')) return;
    setNotice('');
    setError('');
    try {
      await request(`/api/tasks/${task._id}`, { method: 'DELETE' });
      if (editingTask?._id === task._id) resetForm();
      setNotice('Tarea eliminada correctamente.');
      await loadTasks();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const pendingCount = status === 'pendiente'
    ? tasks.length
    : tasks.filter((task) => task.status === 'pendiente').length;
  const categoryQuery = categoryFilter ? `?category=${encodeURIComponent(categoryFilter)}` : '';
  const currentDate = new Date();
  const formattedCurrentDate = headerDateFormatter.format(currentDate);
  const currentDateValue = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
  const minimumDueDate = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-01`;
  const pageTitle = status === 'listo' ? 'Tareas completadas' : status === 'all' ? 'Todas las tareas' : 'Tareas pendientes';

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">ORGANIZA TU DÍA</p>
          <h1>Gestión de tareas</h1>
          <p className="subtitle">Anota lo importante y avanza a tu ritmo.</p>
        </div>
        <div className="header-actions">
          <div className="header-controls">
            <div className="summary" aria-live="polite">
              <span>{pendingCount} tareas pendientes</span>
            </div>
            <button
              className="theme-toggle"
              type="button"
              onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-pressed={theme === 'dark'}
            >
              <span className="theme-icon" aria-hidden="true">{theme === 'dark' ? '☼' : '☾'}</span>
              <span>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
            </button>
          </div>
          <time className="current-date" dateTime={currentDateValue}>{formattedCurrentDate}</time>
        </div>
      </header>

      <section className="layout" aria-label="Administración de tareas">
        <aside className="sidebar">
          <section className="panel">
            <h2>{editingTask ? 'Editar tarea' : 'Nueva tarea'}</h2>
            <form onSubmit={submitTask}>
              <label htmlFor="task-title">Título</label>
              <input
                id="task-title"
                name="title"
                type="text"
                minLength="2"
                maxLength="120"
                required
                value={form.title}
                onChange={updateField}
                placeholder="¿Qué necesitas hacer?"
              />
              <label htmlFor="task-description">Descripción</label>
              <textarea
                id="task-description"
                name="description"
                rows="3"
                maxLength="1000"
                value={form.description}
                onChange={updateField}
                placeholder="Agrega algunos detalles (opcional)"
              />
              <label htmlFor="task-category">Categoría</label>
              <select
                id="task-category"
                name="category"
                value={form.category}
                onChange={updateField}
              >
                <option value="">Sin categoría</option>
                {categories.map((category) => (
                  <option value={category._id} key={category._id}>{category.name}</option>
                ))}
              </select>
              <label htmlFor="task-due-date">Fecha límite</label>
              <input
                id="task-due-date"
                name="dueDate"
                type="date"
                min={minimumDueDate}
                value={form.dueDate}
                onChange={updateField}
              />
              <div className="form-actions">
                <button className="button button-primary" type="submit">
                  {editingTask ? 'Guardar cambios' : 'Agregar tarea'}
                </button>
                {editingTask && (
                  <button className="button button-quiet" type="button" onClick={resetForm}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="panel">
            <h2>{editingCategory ? 'Editar categoría' : 'Nueva categoría'}</h2>
            <form onSubmit={submitCategory}>
              <label htmlFor="category-name">Nombre</label>
              <input
                id="category-name"
                name="name"
                type="text"
                minLength="2"
                maxLength="60"
                required
                value={categoryForm.name}
                onChange={updateCategoryField}
                placeholder="Ej. Trabajo"
              />
              <label htmlFor="category-description">Descripción</label>
              <textarea
                id="category-description"
                name="description"
                rows="2"
                maxLength="250"
                value={categoryForm.description}
                onChange={updateCategoryField}
                placeholder="Descripción opcional"
              />
              <div className="form-actions">
                <button className="button button-secondary" type="submit">
                  {editingCategory ? 'Guardar cambios' : 'Crear categoría'}
                </button>
                {editingCategory && (
                  <button className="button button-quiet" type="button" onClick={resetCategoryForm}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
            <h3 className="category-list-heading">Categorías existentes</h3>
            <ul className="category-list">
              {categories.length ? categories.map((category) => (
                <li className="category-item" key={category._id}>
                  <span>{category.name}</span>
                  <button
                    className="icon-button"
                    type="button"
                    onClick={() => beginEditCategory(category)}
                    aria-label={`Editar categoría ${category.name}`}
                    title="Editar categoría"
                  >
                    ✎
                  </button>
                  <button
                    className="icon-button danger"
                    type="button"
                    onClick={() => deleteCategory(category)}
                    aria-label={`Eliminar categoría ${category.name}`}
                    title="Eliminar categoría"
                  >
                    ×
                  </button>
                </li>
              )) : <li className="category-empty">Aún no hay categorías.</li>}
            </ul>
          </section>
        </aside>

        <section className="tasks-section">
          <div className="toolbar">
            <nav className="tabs" aria-label="Filtrar tareas">
              <a className={`tab ${status === 'pendiente' ? 'is-active' : ''}`} href={`/tasks/pending${categoryQuery}`} aria-current={status === 'pendiente' ? 'page' : undefined}>
                Pendientes
              </a>
              <a className={`tab ${status === 'listo' ? 'is-active' : ''}`} href={`/tasks/completed${categoryQuery}`} aria-current={status === 'listo' ? 'page' : undefined}>
                Listas
              </a>
              <a className={`tab ${status === 'all' ? 'is-active' : ''}`} href={`/tasks${categoryQuery}`} aria-current={status === 'all' ? 'page' : undefined}>
                Todas
              </a>
            </nav>
            <label className="category-filter">
              <span className="visually-hidden">Filtrar por categoría</span>
              <select
                value={categoryFilter}
                onChange={(event) => {
                  const value = event.target.value;
                  setCategoryFilter(value);
                  const url = new URL(window.location.href);
                  if (value) url.searchParams.set('category', value);
                  else url.searchParams.delete('category');
                  window.history.replaceState({}, '', `${url.pathname}${url.search}`);
                }}
              >
                <option value="">Todas las categorías</option>
                {categories.map((category) => (
                  <option value={category._id} key={category._id}>{category.name}</option>
                ))}
              </select>
            </label>
        </div>
          <h2 className="visually-hidden">{pageTitle}</h2>
          {themeError && <p className="notice is-error" role="status">{themeError}</p>}
          {notice && <p className="notice" role="status">{notice}</p>}
          {error && <p className="notice is-error" role="alert">{error}</p>}
          <div ref={taskListRef} className={`task-list${!loading && tasks.length ? ' is-masonry' : ''}`} aria-live="polite">
            {loading ? (
              <div className="empty-state">Cargando tareas…</div>
            ) : tasks.length === 0 ? (
              <div className="empty-state">
                <strong>No hay tareas aquí todavía</strong>
                Agrega una tarea o cambia el filtro.
              </div>
            ) : tasks.map((task) => (
              <article className={`task-card ${task.status === 'listo' ? 'is-completed' : ''}`} key={task._id}>
                <div className="task-topline">
                  <div>
                    <h3 className="task-title">{task.title}</h3>
                    {task.description && <p className="task-description">{task.description}</p>}
                  </div>
                  <div className="task-actions">
                    {task.status !== 'listo' && (
                      <button className="icon-button" type="button" onClick={() => completeTask(task._id)} aria-label="Completar tarea" title="Completar">
                        ✓
                      </button>
                    )}
                    <button className="icon-button" type="button" onClick={() => beginEdit(task)} aria-label="Editar tarea" title="Editar">
                      ✎
                    </button>
                    <button className="icon-button danger" type="button" onClick={() => deleteTask(task)} aria-label="Eliminar tarea" title="Eliminar">
                      ×
                    </button>
                  </div>
                </div>
                <div className="task-meta">
                  {task.category?.name && <span className="badge">{task.category.name}</span>}
                  {task.dueDate && <span>Fecha límite: {formatDate(task.dueDate)}</span>}
                  <span>Creada: {formatDate(task.createdAt)}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>
    </main>
  );
}
