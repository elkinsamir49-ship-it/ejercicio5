const request = require('supertest');
const { app, resetContacts } = require('../src/app');

describe('API REST de contactos', () => {
  beforeEach(() => {
    resetContacts();
  });
  describe('GET /api/contacts', () => {
    it('devuelve status 200 y un array', async () => {
      const res = await request(app).get('/api/contacts');
      
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(2); 
    });
  });
  describe('GET /api/contacts/:id', () => {
    it('devuelve el contacto correcto', async () => {
      const res = await request(app).get('/api/contacts/1');
      
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: 1, name: 'Juan Perez', email: 'juan@example.com' });
    });

    it('devuelve 404 para un ID inexistente', async () => {
      const res = await request(app).get('/api/contacts/999');
      
      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('error');
    });
  });
  describe('POST /api/contacts', () => {
    it('crea el contacto y devuelve 201 con el objeto creado', async () => {
      const nuevoContacto = { name: 'Lucas Silva', email: 'lucas@test.com', phone: '555555' };
      const res = await request(app)
        .post('/api/contacts')
        .send(nuevoContacto);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: 3,
        name: 'Lucas Silva',
        email: 'lucas@test.com',
        phone: '555555'
      });
    });

    it('devuelve 400 si falta el name', async () => {
      const res = await request(app)
        .post('/api/contacts')
        .send({ email: 'sin-nombre@test.com' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/name/i);
    });

    it('devuelve 400 si el email no tiene @', async () => {
      const res = await request(app)
        .post('/api/contacts')
        .send({ name: 'Carlos', email: 'email-invalido.com' });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/email/i);
    });
  });

  describe('PUT /api/contacts/:id', () => {
    it('actualiza correctamente los campos enviados', async () => {
      const camposAActualizar = { phone: '999999999' };
      const res = await request(app)
        .put('/api/contacts/2')
        .send(camposAActualizar);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: 2,
        name: 'Maria Lopez',
        email: 'maria@example.com',
        phone: '999999999'
      });
    });
  });
  describe('DELETE /api/contacts/:id', () => {
    it('elimina el contacto y devuelve confirmación', async () => {
      const res = await request(app).delete('/api/contacts/1');

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ message: 'Contacto eliminado.' });
      const resGet = await request(app).get('/api/contacts/1');
      expect(resGet.status).toBe(404);
    });

    it('devuelve 404 para un ID inexistente', async () => {
      const res = await request(app).delete('/api/contacts/999');

      expect(res.status).toBe(404);
      expect(res.body).toHaveProperty('error');
    });
  });

});