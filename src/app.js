const express = require('express');
const app = express();

app.use(express.json());

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContact({ name, email }) {
  if (!name || name.trim() === '') {
    return { valid: false, error: 'El campo name es requerido.' };
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return { valid: false, error: 'El formato del email es inválido.' };
  }
  return { valid: true };
}

let contacts = [];
let nextId = 1;

function resetContacts() {
  contacts = [
    {
      id: 1,
      name: 'Ana',
      email: 'ana@example.com',
      phone: '1111',
      favorite: false,
      createdAt: new Date().toISOString()
    },
    {
      id: 2,
      name: 'Luis',
      email: 'luis@example.com',
      phone: '2222',
      favorite: true,
      createdAt: new Date().toISOString()
    }
  ];
  nextId = 3;
}

app.get('/api/contacts', (req, res) => {
  const { search, favorite } = req.query;
  let result = [...contacts];

  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    result = result.filter(
      c => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
    );
  }

  if (favorite === 'true') {
    result = result.filter(c => c.favorite === true);
  }

  res.json(result);
});

app.get('/api/contacts/:id', (req, res) => {
  const contact = contacts.find(c => c.id === Number(req.params.id));
  if (!contact) {
    return res.status(404).json({ status: 404, error: 'Contacto no encontrado.' });
  }
  res.json(contact);
});

app.post('/api/contacts', (req, res) => {
  const { name, email, phone } = req.body;

  const validation = validateContact({ name, email });
  if (!validation.valid) {
    return res.status(400).json({ status: 400, error: validation.error });
  }

  const duplicate = contacts.find(
    c => c.email.toLowerCase() === email.toLowerCase()
  );
  if (duplicate) {
    return res.status(409).json({ status: 409, error: 'Ya existe un contacto con ese email.' });
  }

  const newContact = {
    id: nextId++,
    name: name.trim(),
    email: email.toLowerCase(),
    phone: phone?.trim() || null,
    favorite: false,
    createdAt: new Date().toISOString()
  };

  contacts.push(newContact);
  res.status(201).json(newContact);
});

app.put('/api/contacts/:id', (req, res) => {
  const contact = contacts.find(c => c.id === Number(req.params.id));
  if (!contact) {
    return res.status(404).json({ status: 404, error: 'Contacto no encontrado.' });
  }

  const updatedName = req.body.name !== undefined ? req.body.name : contact.name;
  const updatedEmail = req.body.email !== undefined ? req.body.email : contact.email;

  if (req.body.email !== undefined) {
    if (!EMAIL_REGEX.test(updatedEmail)) {
      return res.status(400).json({ status: 400, error: 'El formato del email es inválido.' });
    }

    const duplicate = contacts.find(
      c => c.id !== contact.id && c.email.toLowerCase() === updatedEmail.toLowerCase()
    );
    if (duplicate) {
      return res.status(409).json({ status: 409, error: 'El email ya está usado por otro contacto.' });
    }
  }

  Object.assign(contact, {
    name: typeof updatedName === 'string' ? updatedName.trim() : updatedName,
    email: updatedEmail.toLowerCase(),
    phone: req.body.phone !== undefined ? (req.body.phone?.trim() || null) : contact.phone
  });

  res.status(200).json(contact);
});

app.patch('/api/contacts/:id/favorite', (req, res) => {
  const contact = contacts.find(c => c.id === Number(req.params.id));
  if (!contact) {
    return res.status(404).json({ status: 404, error: 'Contacto no encontrado.' });
  }

  contact.favorite = !contact.favorite;
  res.json(contact);
});

app.delete('/api/contacts/:id', (req, res) => {
  const index = contacts.findIndex(c => c.id === Number(req.params.id));
  if (index === -1) {
    return res.status(404).json({ status: 404, error: 'Contacto no encontrado.' });
  }

  contacts.splice(index, 1);
  res.status(200).json({ status: 200, message: 'Contacto eliminado correctamente.' });
});

app.use((req, res) => {
  res.status(404).json({ status: 404, error: 'Ruta no encontrada.' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ status: 500, error: 'Error interno del servidor.' });
});

module.exports = { app, resetContacts };