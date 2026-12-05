export function notFoundHandler(_req, res) {
  return res.status(404).json({ error: 'El recurso solicitado no existe.' });
}

export function errorHandler(error, _req, res, _next) {
  if (error.code === 11000) {
    return res.status(409).json({ error: 'Ya existe una categoría con ese nombre.' });
  }

  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors).map(({ message }) => message);
    return res.status(400).json({ error: 'Los datos no son válidos.', details });
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: 'El cuerpo de la solicitud no contiene JSON válido.' });
  }

  console.error(error);
  return res.status(500).json({ error: 'Ocurrió un error interno. Intente nuevamente.' });
}
