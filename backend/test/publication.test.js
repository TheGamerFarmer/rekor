const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const express = require('express');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { ObjectId } = require('mongodb');
const db = require('../db/db');
const app = require('../index');
const createPublicationsRouter = require('../controllers/publication');
const { userContext } = require('../db/plugins/audit');
const { signAccessToken } = require('../controllers/services/auth-middleware');
const { clearRevokedSessions } = require('./helpers/redis');
const Publication = require('../db/models/publication');
const User = require('../db/models/user');
const Association = require('../db/models/association');

const associationData = { name: 'Gières Volley-Ball' };

/**
 * Builds a minimal Express app with the publication router and no OpenAPI validator.
 * Used to exercise code paths that the validator would intercept.
 */
function buildDirectPublicationApp() {
  const a = express();
  a.use(express.json());
  a.use((req, res, next) => userContext.run({}, next));
  a.use('/publication', createPublicationsRouter({ limit: 1000 }));
  // eslint-disable-next-line no-unused-vars
  a.use((err, req, res, ignored) => {
    res.status(err.status || 500).json({ message: err.message });
  });
  return a;
}

const UNKNOWN_ID = '000000000000000000000000';

describe('/publication (avec un vrai mongod)', () => {
  let mongod;
  let authorId;
  let otherEntraineurId;
  let adherentId;
  let publicationId;
  let associationId;
  let authorToken;
  let adherentToken;
  let directApp;
  const previousJwtSecret = process.env.JWT_SECRET;

  before(async () => {
    process.env.JWT_SECRET = 'publication-test-secret-with-at-least-32-bytes';
    mongod = await MongoMemoryServer.create();
    await db.connect({ uri: mongod.getUri(), dbName: 'publication-test' });
    await Publication.ensureIndexes();
    await User.ensureIndexes();
    await Association.ensureIndexes();
    directApp = buildDirectPublicationApp();
  });

  after(async () => {
    await db.close();
    await mongod.stop();
    if (previousJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousJwtSecret;
    }
  });

  beforeEach(async () => {
    clearRevokedSessions();
    const userCollection = db.getDb().collection('users');
    const publicationCollection = db.getDb().collection('publication');
    const associationCollection = db.getDb().collection('association');
    await userCollection.deleteMany({});
    await publicationCollection.deleteMany({});
    await associationCollection.deleteMany({});

    authorId = new ObjectId('000000000000000000000001');
    otherEntraineurId = new ObjectId('000000000000000000000002');
    adherentId = new ObjectId('000000000000000000000003');
    associationId = new ObjectId('000000000000000000000010');
    publicationId = new ObjectId('000000000000000000000020');

    await userCollection.insertMany([
      {
        _id: authorId,
        name: 'Lovelace',
        firstName: 'Ada',
        email: 'ada@exemple.fr',
        password: 'hashed',
        role: 'Entraineur',
        pronoun: 'Elle',
      },
      {
        _id: otherEntraineurId,
        name: 'Turing',
        firstName: 'Alan',
        email: 'alan@exemple.fr',
        password: 'hashed',
        role: 'Entraineur',
        pronoun: 'Il',
      },
      {
        _id: adherentId,
        name: 'Hopper',
        firstName: 'Grace',
        email: 'grace@exemple.fr',
        password: 'hashed',
        role: 'Adhérent',
        pronoun: 'Elle',
      },
    ]);

    await associationCollection.insertOne({
      _id: associationId,
      name: 'Gières Volley-Ball',
      address: '123 Rue du Sport',
    });

    await publicationCollection.insertOne({
      _id: publicationId,
      title: 'Publication de test',
      summary: 'Résumé de test',
      body: 'Corps de la publication',
      date: new Date('2025-03-15T10:30:00.000Z'),
      association: associationId,
      created_by: authorId,
      created_at: new Date('2025-03-15T10:30:00.000Z'),
    });

    authorToken = signAccessToken({ _id: authorId, role: 'Entraineur' }, associationData);
    adherentToken = signAccessToken({ _id: adherentId, role: 'Adhérent' }, associationData);
  });

  // ── GET /publication ──────────────────────────────────────────────────────

  it('GET /publication lists all publications', async () => {
    const res = await request(app).get('/publication');

    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.strictEqual(res.body.length, 1);
    assert.strictEqual(res.body[0].id, publicationId.toString());
    assert.strictEqual(res.body[0].title, 'Publication de test');
    assert.strictEqual(res.body[0].summary, 'Résumé de test');
    assert.strictEqual(res.body[0].body, 'Corps de la publication');
  });

  it('GET /publication returns an empty array when there are no publications', async () => {
    await db.getDb().collection('publication').deleteMany({});

    const res = await request(app).get('/publication');

    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, []);
  });

  // ── GET /publication/:id ──────────────────────────────────────────────────

  it('GET /publication/:id returns a single publication', async () => {
    const res = await request(app).get(`/publication/${publicationId}`);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.id, publicationId.toString());
    assert.strictEqual(res.body.title, 'Publication de test');
    assert.strictEqual(res.body.summary, 'Résumé de test');
    assert.strictEqual(res.body.body, 'Corps de la publication');
  });

  it('GET /publication/:id returns 404 when publication does not exist', async () => {
    const res = await request(app).get(`/publication/${UNKNOWN_ID}`);

    assert.strictEqual(res.status, 404);
  });

  it('GET /publication/:id returns 400 for a malformed id (direct router)', async () => {
    const res = await request(directApp).get('/publication/pas-un-id');

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  // ── POST /publication ─────────────────────────────────────────────────────

  it('POST /publication creates a new publication and returns 201', async () => {
    const res = await request(app)
      .post('/publication')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Nouvelle publication',
        summary: 'Nouveau résumé',
        body: 'Nouveau corps',
        date: '2025-04-01T00:00:00.000Z',
        association: associationId.toString(),
      });

    assert.strictEqual(res.status, 201);

    const created = await db
      .getDb()
      .collection('publication')
      .findOne({ title: 'Nouvelle publication' });
    assert.ok(created);
    assert.deepStrictEqual(created.association, associationId);
  });

  it('POST /publication sets created_by from the authenticated user', async () => {
    const res = await request(directApp)
      .post('/publication')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Audit test',
        summary: 'Résumé audit',
        body: 'Corps audit',
        date: '2025-04-01T00:00:00.000Z',
        association: associationId.toString(),
      });

    assert.strictEqual(res.status, 201);

    const created = await db.getDb().collection('publication').findOne({ title: 'Audit test' });
    assert.ok(created);
    assert.deepStrictEqual(created.created_by, authorId);
  });

  it('POST /publication returns 400 when title is missing (direct router)', async () => {
    const res = await request(directApp)
      .post('/publication')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        summary: 'Résumé',
        body: 'Corps',
        date: '2025-04-01T00:00:00.000Z',
        association: associationId.toString(),
      });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Titre invalide');
  });

  it('POST /publication returns 400 when summary is missing (direct router)', async () => {
    const res = await request(directApp)
      .post('/publication')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Titre',
        body: 'Corps',
        date: '2025-04-01T00:00:00.000Z',
        association: associationId.toString(),
      });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Résumé invalide');
  });

  it('POST /publication returns 400 when body is missing (direct router)', async () => {
    const res = await request(directApp)
      .post('/publication')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Titre',
        summary: 'Résumé',
        date: '2025-04-01T00:00:00.000Z',
        association: associationId.toString(),
      });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Corps invalide');
  });

  it('POST /publication returns 400 when date is missing (direct router)', async () => {
    const res = await request(directApp)
      .post('/publication')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Titre',
        summary: 'Résumé',
        body: 'Corps',
        association: associationId.toString(),
      });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Date invalide');
  });

  it('POST /publication returns 400 when association is invalid (direct router)', async () => {
    const res = await request(directApp)
      .post('/publication')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Titre',
        summary: 'Résumé',
        body: 'Corps',
        date: '2025-04-01T00:00:00.000Z',
        association: 'pas-un-id',
      });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Association invalide');
  });

  it('POST /publication returns 404 when association does not exist (direct router)', async () => {
    const res = await request(directApp)
      .post('/publication')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: 'Titre',
        summary: 'Résumé',
        body: 'Corps',
        date: '2025-04-01T00:00:00.000Z',
        association: UNKNOWN_ID,
      });

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Association introuvable');
  });

  it('POST /publication returns 401 without authentication', async () => {
    const res = await request(app).post('/publication').send({
      title: 'Titre',
      summary: 'Résumé',
      body: 'Corps',
      date: '2025-04-01T00:00:00.000Z',
      association: associationId.toString(),
    });

    assert.strictEqual(res.status, 401);
  });

  it('POST /publication returns 403 when user has insufficient role (direct router)', async () => {
    const res = await request(directApp)
      .post('/publication')
      .set('Authorization', `Bearer ${adherentToken}`)
      .send({
        title: 'Titre',
        summary: 'Résumé',
        body: 'Corps',
        date: '2025-04-01T00:00:00.000Z',
        association: associationId.toString(),
      });

    assert.strictEqual(res.status, 403);
  });

  it('POST /publication returns 409 when Publication.create throws a duplicate key error (direct router)', async () => {
    const original = Publication.create.bind(Publication);
    Publication.create = async () => {
      const err = new Error('duplicate key');
      err.code = 11000;
      throw err;
    };

    try {
      const res = await request(directApp)
        .post('/publication')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          title: 'Duplicate',
          summary: 'Résumé',
          body: 'Corps',
          date: '2025-04-01T00:00:00.000Z',
          association: associationId.toString(),
        });

      assert.strictEqual(res.status, 409);
      assert.strictEqual(res.body.message, 'Cette publication existe déjà');
    } finally {
      Publication.create = original;
    }
  });

  it('POST /publication returns 500 when Publication.create throws an unexpected error', async () => {
    const original = Publication.create.bind(Publication);
    Publication.create = async () => {
      const err = new Error('unexpected db error');
      err.code = 99999;
      throw err;
    };

    try {
      const res = await request(directApp)
        .post('/publication')
        .set('Authorization', `Bearer ${authorToken}`)
        .send({
          title: 'Error',
          summary: 'Résumé',
          body: 'Corps',
          date: '2025-04-01T00:00:00.000Z',
          association: associationId.toString(),
        });

      assert.strictEqual(res.status, 500);
    } finally {
      Publication.create = original;
    }
  });

  // ── PATCH /publication/:id ────────────────────────────────────────────────

  it('PATCH /publication/:id updates the publication and returns 204', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ title: 'Titre modifié' });

    assert.strictEqual(res.status, 204);

    const updated = await db.getDb().collection('publication').findOne({ _id: publicationId });
    assert.strictEqual(updated.title, 'Titre modifié');
  });

  it('PATCH /publication/:id updates only the summary', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ summary: 'Résumé modifié' });

    assert.strictEqual(res.status, 204);

    const updated = await db.getDb().collection('publication').findOne({ _id: publicationId });
    assert.strictEqual(updated.summary, 'Résumé modifié');
    assert.strictEqual(updated.title, 'Publication de test');
  });

  it('PATCH /publication/:id updates only the body', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ body: 'Corps modifié' });

    assert.strictEqual(res.status, 204);

    const updated = await db.getDb().collection('publication').findOne({ _id: publicationId });
    assert.strictEqual(updated.body, 'Corps modifié');
    assert.strictEqual(updated.title, 'Publication de test');
  });

  it('PATCH /publication/:id updates the association', async () => {
    const otherAssociationId = new ObjectId('000000000000000000000011');
    await db.getDb().collection('association').insertOne({
      _id: otherAssociationId,
      name: 'Autre Club',
      address: '456 Rue du Stade',
    });

    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ association: otherAssociationId.toString() });

    assert.strictEqual(res.status, 204);

    const updated = await db.getDb().collection('publication').findOne({ _id: publicationId });
    assert.deepStrictEqual(updated.association, otherAssociationId);
  });

  it('PATCH /publication/:id returns 404 when publication does not exist', async () => {
    const res = await request(directApp)
      .patch(`/publication/${UNKNOWN_ID}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ title: 'Ghost' });

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Publication introuvable');
  });

  it('PATCH /publication/:id returns 400 for a malformed id (direct router)', async () => {
    const res = await request(directApp)
      .patch('/publication/pas-un-id')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ title: 'Bad id' });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  it('PATCH /publication/:id returns 400 when title is empty string (direct router)', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ title: '' });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Titre invalide');
  });

  it('PATCH /publication/:id returns 400 when summary is empty string (direct router)', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ summary: '' });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Résumé invalide');
  });

  it('PATCH /publication/:id returns 400 when body is empty string (direct router)', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ body: '' });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Corps invalide');
  });

  it('PATCH /publication/:id updates only the date', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ date: '2025-06-01T00:00:00.000Z' });

    assert.strictEqual(res.status, 204);

    const updated = await db.getDb().collection('publication').findOne({ _id: publicationId });
    assert.deepStrictEqual(updated.date, new Date('2025-06-01T00:00:00.000Z'));
    assert.strictEqual(updated.title, 'Publication de test');
  });

  it('PATCH /publication/:id returns 400 when date is empty string (direct router)', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ date: '' });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Date invalide');
  });

  it('PATCH /publication/:id returns 400 when association is invalid (direct router)', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ association: 'pas-un-id' });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Association invalide');
  });

  it('PATCH /publication/:id returns 404 when association does not exist (direct router)', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ association: UNKNOWN_ID });

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Association introuvable');
  });

  it('PATCH /publication/:id returns 401 without authentication', async () => {
    const res = await request(app)
      .patch(`/publication/${publicationId}`)
      .send({ title: 'No auth' });

    assert.strictEqual(res.status, 401);
  });

  it('PATCH /publication/:id returns 403 when user has insufficient role (direct router)', async () => {
    const res = await request(directApp)
      .patch(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${adherentToken}`)
      .send({ title: 'Intrus' });

    assert.strictEqual(res.status, 403);
  });

  // ── DELETE /publication/:id ───────────────────────────────────────────────

  it('DELETE /publication/:id deletes the publication and returns 204', async () => {
    const res = await request(directApp)
      .delete(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${authorToken}`);

    assert.strictEqual(res.status, 204);

    const deleted = await db.getDb().collection('publication').findOne({ _id: publicationId });
    assert.strictEqual(deleted, null);
  });

  it('DELETE /publication/:id returns 404 when publication does not exist', async () => {
    const res = await request(directApp)
      .delete(`/publication/${UNKNOWN_ID}`)
      .set('Authorization', `Bearer ${authorToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Publication introuvable');
  });

  it('DELETE /publication/:id returns 400 for a malformed id (direct router)', async () => {
    const res = await request(directApp)
      .delete('/publication/pas-un-id')
      .set('Authorization', `Bearer ${authorToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  it('DELETE /publication/:id returns 401 without authentication', async () => {
    const res = await request(app).delete(`/publication/${publicationId}`);

    assert.strictEqual(res.status, 401);
  });

  it('DELETE /publication/:id returns 403 when user has insufficient role (direct router)', async () => {
    const res = await request(directApp)
      .delete(`/publication/${publicationId}`)
      .set('Authorization', `Bearer ${adherentToken}`);

    assert.strictEqual(res.status, 403);
  });
});
