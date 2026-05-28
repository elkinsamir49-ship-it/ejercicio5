const express = require('express');
const app = express();

app.use(express.json());

const initialContacts = [
  { id: 1, name: 'Juan Perez', email: 'juan@example.com', phone: '12345678900' },
  { id: 2, name: 'Maria Lopez', email: 'maria@example.com' }
];

let contacts = [];
let nextId = 1;

function resetContacts() {
  contacts = initialContacts.map(c => ({ ...c }));
  nextId = 3;
}

resetContacts();

app.get('/api/contacts', (req, res) => {
  res.json(contacts);
});

app.get('/api/contacts/:id', (req, res) => {
  const contact = contacts.find(c => c.id === Number(req.params.id));
  if (!contact) {
    return res.status(404).json({ error: 'Contacto no encontrado.' });
  }
  res.json(contact);
});

app.post('/api/contacts', (req, res) => {
  const { name, email, phone } = req.body;

  if (!name || typeof name !== 'string' || name.trim() === '') {
    return res.status(400).json({ error: 'El campo "name" es requerido.' });
  }
  if (!email || typeof email !== 'string' || !email.includes('@')) {
    return res.status(400).json({ error: 'El campo "email" es requerido y debe contener un @.' });
  }

  const newContact = {
    id: nextId++,
    name: name.trim(),
    email: email.trim(),
    ...(phone && { phone: String(phone).trim() })
  };

  contacts.push(newContact);
  res.status(201).json(newContact);
});

app.put('/api/contacts/:id', (req, res) => {
  const contactIndex = contacts.findIndex(c => c.id === Number(req.params.id));
  if (contactIndex === -1) {
    return res.status(404).json({ error: 'Contacto no encontrado.' });
  }

  const updatedContact = Object.assign({}, contacts[contactIndex], req.body);
  updatedContact.id = Number(req.params.id);
  contacts[contactIndex] = updatedContact;
  res.json(updatedContact);
});

app.delete('/api/contacts/:id', (req, res) => {
  const contactIndex = contacts.findIndex(c => c.id === Number(req.params.id));
  if (contactIndex === -1) {
    return res.status(404).json({ error: 'Contacto no encontrado.' });
  }

  contacts.splice(contactIndex, 1);
  res.status(200).json({ message: 'Contacto eliminado.' });
});

module.exports = { app, resetContacts };

if (require.main === module) {
  const PORT = 3000;
  app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
  });
}
