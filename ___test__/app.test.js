const request = require('supertest');
const { app, resetContacts } = require('../src/app');

describe('API REST de Contactos', () => {
  
  beforeEach(() => {
    resetContacts();
  });

  describe('POST /api/contacts - Validación de formato', () => {
    const invalidEmails = [
      { email: '@' },
      { email: 'usuario@' },
      { email: '@dominio.com' },
      { email: 'sin-arroba' }
    ];

    invalidEmails.forEach((item) => {
      it(`Devuelve 400 cuando el email es "${item.email}"`, async () => {
        const res = await request(app)
          .post('/api/contacts')
          .send({ name: 'Test', email: item.email });
        
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/email/i);
      });
    });

    it('Devuelve 201 cuando el email tiene formato válido', async () => {
      const res = await request(app)
        .post('/api/contacts')
        .send({ name: 'Test Valido', email: 'usuario@dominio.com' });
      
      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('id');
    });
  });

  describe('GET /api/contacts - Filtros y Búsqueda', () => {
    it('Devuelve contactos que coinciden con el término de búsqueda', async () => {
      const res = await request(app).get('/api/contacts?search=ana');
      expect(res.status).toBe(200);
      expect(res.body.every(c => c.name.toLowerCase().includes('ana') || c.email.toLowerCase().includes('ana'))).toBe(true);
    });

    it('La búsqueda es insensible a mayúsculas y minúsculas', async () => {
      const resVal1 = await request(app).get('/api/contacts?search=ana');
      const resVal2 = await request(app).get('/api/contacts?search=ANA');
      expect(resVal1.body.length).toEqual(resVal2.body.length);
    });

    it('Filtra correctamente por dominio de email', async () => {
      const res = await request(app).get('/api/contacts?search=example');
      expect(res.body.length).toBe(2);
    });

    it('Devuelve un array vacío si no hay coincidencias', async () => {
      const res = await request(app).get('/api/contacts?search=xyznoexiste');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(0);
    });

    it('Filtra únicamente los elementos marcados como favoritos', async () => {
      const res = await request(app).get('/api/contacts?favorite=true');
      expect(res.body.every(c => c.favorite === true)).toBe(true);
    });

    it('Devuelve array vacío si no hay ningún favorito activo', async () => {
      await request(app).patch('/api/contacts/2/favorite');
      const res = await request(app).get('/api/contacts?favorite=true');
      expect(res.body.length).toBe(0);
    });

    it('Devuelve la lista completa si no se envían parámetros', async () => {
      const res = await request(app).get('/api/contacts');
      expect(res.body.length).toBe(2);
    });
  });

  describe('PATCH /api/contacts/:id/favorite', () => {
    it('Cambia el estado de favorito a true si inicialmente era false', async () => {
      const res = await request(app).patch('/api/contacts/1/favorite');
      expect(res.status).toBe(200);
      expect(res.body.favorite).toBe(true);
    });

    it('Alterna el estado consecutivamente de manera correcta', async () => {
      await request(app).patch('/api/contacts/1/favorite');
      const res = await request(app).patch('/api/contacts/1/favorite');
      expect(res.body.favorite).toBe(false);
    });

    it('Cambia el estado de favorito a false si inicialmente era true', async () => {
      const res = await request(app).patch('/api/contacts/2/favorite');
      expect(res.body.favorite).toBe(false);
    });

    it('Devuelve status 404 si el ID no existe', async () => {
      const res = await request(app).patch('/api/contacts/999/favorite');
      expect(res.status).toBe(404);
    });

    it('Mantiene los cambios de estado en las peticiones posteriores', async () => {
      await request(app).patch('/api/contacts/1/favorite');
      const resGet = await request(app).get('/api/contacts/1');
      expect(resGet.body.favorite).toBe(true);
    });
  });

  describe('PUT /api/contacts/:id', () => {
    it('Modifica exitosamente solo el campo name', async () => {
      const res = await request(app).put('/api/contacts/1').send({ name: 'Ana Editada' });
      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Ana Editada');
    });

    it('Rechaza actualizaciones con emails con un formato inválido', async () => {
      const res = await request(app).put('/api/contacts/1').send({ email: 'invalido' });
      expect(res.status).toBe(400);
    });

    it('Rechaza la edición si el nuevo email ya pertenece a otro contacto', async () => {
      const res = await request(app).put('/api/contacts/1').send({ email: 'luis@example.com' });
      expect(res.status).toBe(409);
    });

    it('Permite procesar la petición si el email enviado coincide con el del propio contacto', async () => {
      const res = await request(app).put('/api/contacts/1').send({ email: 'ana@example.com' });
      expect(res.status).toBe(200);
    });

    it('Retorna 404 si se intenta editar un registro inexistente', async () => {
      const res = await request(app).put('/api/contacts/999').send({ name: 'Nadie' });
      expect(res.status).toBe(404);
    });
  });

  describe('Manejador de Errores y Formatos Uniformes', () => {
    it('Responde con Content-Type JSON ante rutas inexistentes', async () => {
      const res = await request(app)
        .get('/api/ruta-que-no-existe')
        .expect('Content-Type', /json/);
      
      expect(res.status).toBe(404);
    });

    it('El cuerpo de la respuesta de error genérica contiene la propiedad error', async () => {
      const res = await request(app).get('/api/ruta-que-no-existe');
      expect(res.body).toHaveProperty('error');
      expect(res.body.error).toBe('Ruta no encontrada.');
    });

    it('Estructura de manera uniforme las respuestas de error de negocio con su código HTTP', async () => {
      const res404 = await request(app).get('/api/ruta-que-no-existe');
      expect(res404.body.status).toBe(404);

      const res400 = await request(app).post('/api/contacts').send({ name: 'Error', email: 'malo' });
      expect(res400.body.status).toBe(400);

      const res409 = await request(app).post('/api/contacts').send({ name: 'Luis', email: 'luis@example.com' });
      expect(res409.body.status).toBe(409);
    });
  });

});