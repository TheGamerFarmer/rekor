const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { ObjectId } = require('mongodb');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const db = require('../db/db');
const Association = require('../db/models/association');
const { STORAGE_TYPE, upload } = require('../middlewares/storageMiddleware');

function createUploadApp(storageType, auth, hasEventId = true) {
  const app = express();
  app.use((req, res, next) => {
    req.auth = auth;
    next();
  });
  app.post(
    hasEventId ? '/upload/:event_id' : '/upload',
    upload(storageType).single('file'),
    (req, res) => res.status(201).json({ uploaded: Boolean(req.file), path: req.file?.path }),
  );
  // eslint-disable-next-line no-unused-vars
  app.use((error, req, res, next) => res.status(400).json({ message: String(error) }));
  return app;
}

describe('storageMiddleware', () => {
  let mongod;
  let documentsDir;
  let associationId;
  const associationName = 'Association test';
  const userId = new ObjectId().toString();
  const eventId = new ObjectId().toString();
  const previousDocumentsDir = process.env.DOCUMENTS_DIR;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await db.connect({ uri: mongod.getUri(), dbName: 'storage-middleware-test' });
    documentsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rekor-storage-test-'));
    process.env.DOCUMENTS_DIR = documentsDir;
    const association = await Association.create({
      name: associationName,
      address: '1 rue du test',
    });
    associationId = association._id.toString();
  });

  after(async () => {
    await db.close();
    await mongod.stop();
    await fs.rm(documentsDir, { recursive: true, force: true });
    if (previousDocumentsDir === undefined) delete process.env.DOCUMENTS_DIR;
    else process.env.DOCUMENTS_DIR = previousDocumentsDir;
  });

  it('stocke les fichiers utilisateurs dans le dossier du compte et normalise leur extension', async () => {
    const app = createUploadApp(STORAGE_TYPE.USER_FILE, {
      association: associationName,
      sub: userId,
    });
    const response = await request(app)
      .post('/upload/unused-event')
      .attach('file', Buffer.from('file contents'), {
        filename: 'CERTIFICAT.PDF',
        contentType: 'application/pdf',
      });

    assert.strictEqual(response.status, 201);
    assert.strictEqual(response.body.uploaded, true);
    assert.ok(
      response.body.path.startsWith(path.join(documentsDir, associationId, 'users', userId)),
    );
    assert.match(response.body.path, /\.pdf$/);
    await fs.access(response.body.path);
  });

  it('stocke les fichiers d’événement dans le dossier de l’événement', async () => {
    const app = createUploadApp(STORAGE_TYPE.EVENT_FILE, {
      association: associationName,
      sub: userId,
    });
    const response = await request(app)
      .post(`/upload/${eventId}`)
      .attach('file', Buffer.from('file contents'), {
        filename: 'photo.png',
        contentType: 'image/png',
      });

    assert.strictEqual(response.status, 201);
    assert.ok(
      response.body.path.startsWith(path.join(documentsDir, associationId, 'events', eventId)),
    );
    await fs.access(response.body.path);
  });

  it('refuse une requête sans identifiant utilisateur', async () => {
    const app = createUploadApp(STORAGE_TYPE.USER_FILE, { association: associationName });
    const response = await request(app)
      .post('/upload/unused-event')
      .attach('file', Buffer.from('file contents'), {
        filename: 'document.pdf',
        contentType: 'application/pdf',
      });

    assert.strictEqual(response.status, 400);
    assert.deepStrictEqual(response.body, { message: 'AUTH_REQUIRED' });
  });

  it('refuse le stockage événement sans identifiant événement', async () => {
    const app = createUploadApp(
      STORAGE_TYPE.EVENT_FILE,
      {
        association: associationName,
        sub: userId,
      },
      false,
    );
    const response = await request(app)
      .post('/upload')
      .attach('file', Buffer.from('file contents'), {
        filename: 'document.pdf',
        contentType: 'application/pdf',
      });

    assert.strictEqual(response.status, 400);
    assert.deepStrictEqual(response.body, { message: 'NO_EVENT_ID' });
  });

  it('utilise le dossier par défaut quand DOCUMENTS_DIR est absent', async () => {
    const configuredDir = process.env.DOCUMENTS_DIR;
    delete process.env.DOCUMENTS_DIR;

    try {
      const app = createUploadApp(
        STORAGE_TYPE.EVENT_FILE,
        { association: associationName, sub: userId },
        false,
      );
      const response = await request(app)
        .post('/upload')
        .attach('file', Buffer.from('file contents'), {
          filename: 'document.pdf',
          contentType: 'application/pdf',
        });

      assert.strictEqual(response.status, 400);
      assert.deepStrictEqual(response.body, { message: 'NO_EVENT_ID' });
    } finally {
      process.env.DOCUMENTS_DIR = configuredDir;
    }
  });

  it('ignore les types de fichiers non autorisés', async () => {
    const app = createUploadApp(STORAGE_TYPE.USER_FILE, {
      association: associationName,
      sub: userId,
    });
    const response = await request(app)
      .post('/upload/unused-event')
      .attach('file', Buffer.from('not a document'), {
        filename: 'script.exe',
        contentType: 'application/octet-stream',
      });

    assert.strictEqual(response.status, 201);
    assert.deepStrictEqual(response.body, { uploaded: false });
  });
});
