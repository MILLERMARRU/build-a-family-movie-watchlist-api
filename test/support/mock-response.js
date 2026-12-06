// ══ Respuesta simulada para probar middlewares ──────────
// Solo implementa status() y json(), igual que la que usan las pruebas
// del curso: un middleware que use otra cosa fallaría allí.

export function createMockResponse() {
  return {
    statusCode: 200,
    body: undefined,
    headersSent: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      this.headersSent = true;
      return this;
    },
  };
}

/** Devuelve una función next que registra si se llamó y con qué */
export function createNextSpy() {
  const next = (error) => {
    next.called = true;
    next.error = error;
  };
  next.called = false;
  next.error = undefined;
  return next;
}
