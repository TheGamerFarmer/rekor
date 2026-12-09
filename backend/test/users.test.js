const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const express = require('express');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { ObjectId } = require('mongodb');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const db = require('../db/db');
const app = require('../index');
const createUsersRouter = require('../controllers/users');
const User = require('../db/models/user');
const RefreshToken = require('../db/models/refresh-token');
const Association = require('../db/models/association');
const Document = require('../db/models/document');
const MedicalCertificate = require('../db/models/medical_certificate');
const {
  signAccessToken,
  signRefreshToken,
  hashRefreshToken,
} = require('../controllers/services/auth-middleware');
const { hashPassword, verifyPassword } = require('../controllers/services/password');
const { clearRevokedSessions } = require('./helpers/redis');
const { USER_ROLE } = require('../db/enums');
const { userContext } = require('../db/plugins/audit');

function buildDirectUsersApp() {
  const usersApp = express();
  usersApp.use(express.json());
  usersApp.use((req, res, next) => userContext.run({}, next));
  usersApp.use('/users', createUsersRouter({ limit: 1000 }));
  // eslint-disable-next-line no-unused-vars
  usersApp.use((error, req, res, next) => {
    res.status(error.status || 500).json({ message: error.message });
  });
  return usersApp;
}

const ada = {
  name: 'Lovelace',
  firstName: 'Ada',
  email: 'ada@exemple.fr',
  password: 'hash-secret',
  role: USER_ROLE.ADHERENT,
  pronoun: 'Elle',
  phoneNumber: '0612345678',
  birthday: new Date('1815-12-10T00:00:00.000Z'),
  medicalCertificate: false,
  rightOfPublicity: true,
};
const UNKNOWN_ID = '000000000000000000000000';
const association = { name: 'Gières Volley-Ball' };

describe('/users (avec un vrai mongod)', () => {
  let mongod;
  let adaId;
  let alanId;
  let adaToken;
  let adaRefreshToken;
  let documentsDir;
  const previousDocumentsDir = process.env.DOCUMENTS_DIR;
  const previousJwtSecret = process.env.JWT_SECRET;

  before(async () => {
    process.env.JWT_SECRET = 'users-test-secret-with-at-least-32-bytes';
    documentsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rekor-users-test-'));
    process.env.DOCUMENTS_DIR = documentsDir;
    mongod = await MongoMemoryServer.create();
    await db.connect({ uri: mongod.getUri(), dbName: 'users-test' });
  });

  after(async () => {
    await db.close();
    await mongod.stop();
    await fs.rm(documentsDir, { recursive: true, force: true });
    if (previousDocumentsDir === undefined) {
      delete process.env.DOCUMENTS_DIR;
    } else {
      process.env.DOCUMENTS_DIR = previousDocumentsDir;
    }
    if (previousJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousJwtSecret;
    }
  });

  beforeEach(async () => {
    clearRevokedSessions();
    await fs.rm(documentsDir, { recursive: true, force: true });
    await Promise.all([Document.deleteMany({}), MedicalCertificate.deleteMany({})]);
    await Association.deleteMany({});
    await Association.create({ name: association.name, address: '1 rue des Sports' });
    const collection = db.getDb().collection('users');
    await collection.deleteMany({});
    adaId = new ObjectId('000000000000000000000001');
    alanId = new ObjectId('000000000000000000000002');
    await collection.insertOne({
      ...ada,
      password: await hashPassword('ancien-mot-de-passe'),
      _id: adaId,
    });
    await collection.insertOne({
      _id: alanId,
      name: 'Byron',
      firstName: 'Alan',
      email: 'alan@exemple.fr',
      password: await hashPassword('autre-mot-de-passe'),
      role: USER_ROLE.ADHERENT,
      pronoun: 'Il',
    });
    adaToken = signAccessToken({ _id: adaId, role: ada.role }, association);
    const refresh = signRefreshToken({ _id: adaId, role: ada.role }, association);
    adaRefreshToken = refresh.token;
    await RefreshToken.create({
      _id: refresh.sessionId,
      userId: adaId,
      tokenHash: hashRefreshToken(refresh.token),
      expiresAt: refresh.expiresAt,
    });
  });

  async function uploadCertificate(token = adaToken) {
    return request(app)
      .post('/users/me/certificate')
      .set('Authorization', `Bearer ${token}`)
      .field('certificateDate', '2025-03-15')
      .attach('file', Buffer.from('certificate contents'), {
        filename: 'certificat.pdf',
        contentType: 'application/pdf',
      });
  }

  it('GET /users liste les profils essentiels sans données privées', async () => {
    const res = await request(app).get('/users');

    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, [
      {
        id: adaId.toString(),
        name: 'Lovelace',
        firstName: 'Ada',
        email: 'ada@exemple.fr',
      },
      {
        id: alanId.toString(),
        name: 'Byron',
        firstName: 'Alan',
        email: 'alan@exemple.fr',
      },
    ]);
    assert.strictEqual('password' in res.body[0], false);
    assert.strictEqual('role' in res.body[0], false);
  });

  it('GET /users/:id renvoie le profil public complet sans mot de passe', async () => {
    const res = await request(app).get(`/users/${adaId}`);

    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, {
      id: adaId.toString(),
      name: 'Lovelace',
      firstName: 'Ada',
      email: 'ada@exemple.fr',
      role: USER_ROLE.ADHERENT,
      pronoun: 'Elle',
      phoneNumber: '0612345678',
      birthday: '1815-12-10T00:00:00.000Z',
      medicalCertificate: false,
      rightOfPublicity: true,
    });
  });

  it("GET /users/:id renvoie 404 si l'utilisateur n'existe pas", async () => {
    const res = await request(app).get(`/users/${UNKNOWN_ID}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Utilisateur introuvable');
  });

  it("GET /users/:id renvoie 400 si l'identifiant est mal formé", async () => {
    const res = await request(app).get('/users/pas-un-id');

    assert.strictEqual(res.status, 400);
  });

  it('GET /users/roles exige une authentification', async () => {
    const res = await request(app).get('/users/roles');
    assert.strictEqual(res.status, 401);
  });

  it('GET /users/roles refuse un utilisateur non administrateur', async () => {
    const res = await request(app).get('/users/roles').set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(res.status, 403);
  });

  it('GET /users/roles liste les rôles pour un administrateur', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const res = await request(app).get('/users/roles').set('Authorization', `Bearer ${token}`);

    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, [
      USER_ROLE.VISITEUR,
      USER_ROLE.ADHERENT,
      USER_ROLE.CAPITAINE,
      USER_ROLE.ENTRAINEUR,
      USER_ROLE.ADMINISTRATEUR,
    ]);
  });

  it('PATCH /users/:id attribue un rôle à un autre utilisateur', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const res = await request(app)
      .patch(`/users/${adaId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ role: USER_ROLE.CAPITAINE });

    assert.strictEqual(res.status, 204);
    const updated = await db.getDb().collection('users').findOne({ _id: adaId });
    assert.strictEqual(updated.role, USER_ROLE.CAPITAINE);
  });

  it('PATCH /users/:id refuse un identifiant invalide', async () => {
    const token = signAccessToken({ _id: adaId, role: USER_ROLE.ADMINISTRATEUR }, association);
    const res = await request(app)
      .patch('/users/pas-un-id')
      .set('Authorization', `Bearer ${token}`)
      .send({ role: USER_ROLE.CAPITAINE });

    assert.strictEqual(res.status, 400);
  });

  it("PATCH /users/:id renvoie 404 si l'utilisateur n'existe pas", async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const res = await request(app)
      .patch(`/users/${UNKNOWN_ID}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ role: USER_ROLE.CAPITAINE });

    assert.strictEqual(res.status, 404);
  });

  it('PATCH /users/:id interdit à un administrateur de modifier son propre profil', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const res = await request(app)
      .patch(`/users/${adminId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ role: USER_ROLE.CAPITAINE });

    assert.strictEqual(res.status, 403);
  });

  it('PATCH /users/:id refuse un non-administrateur', async () => {
    const res = await request(app)
      .patch(`/users/${alanId}`)
      .set('Authorization', `Bearer ${adaToken}`)
      .send({ role: USER_ROLE.CAPITAINE });
    assert.strictEqual(res.status, 403);
  });

  it('PATCH /users/:id refuse un rôle inconnu', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const res = await request(app)
      .patch(`/users/${alanId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ role: 'Rôle-inconnu' });

    assert.strictEqual(res.status, 400);
  });

  it('POST /users/:id/validate exige une authentification', async () => {
    const response = await request(app).post(`/users/${alanId}/validate`);
    assert.strictEqual(response.status, 401);
  });

  it('POST /users/:id/validate refuse un utilisateur non administrateur', async () => {
    const response = await request(app)
      .post(`/users/${alanId}/validate`)
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(response.status, 403);
  });

  it('POST /users/:id/validate renvoie 400 si l’identifiant est invalide', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const response = await request(app)
      .post('/users/pas-un-id/validate')
      .set('Authorization', `Bearer ${token}`);

    assert.strictEqual(response.status, 400);
  });

  it("POST /users/:id/validate renvoie 404 si l'utilisateur n'existe pas", async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const response = await request(app)
      .post(`/users/${UNKNOWN_ID}/validate`)
      .set('Authorization', `Bearer ${token}`);

    assert.strictEqual(response.status, 404);
  });

  it('POST /users/:id/validate passe un visiteur au rôle Adhérent', async () => {
    await db
      .getDb()
      .collection('users')
      .updateOne({ _id: alanId }, { $set: { role: USER_ROLE.VISITEUR } });
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const response = await request(app)
      .post(`/users/${alanId}/validate`)
      .set('Authorization', `Bearer ${token}`);

    assert.strictEqual(response.status, 204);
    const updatedUser = await db.getDb().collection('users').findOne({ _id: alanId });
    assert.strictEqual(updatedUser.role, USER_ROLE.ADHERENT);
  });

  it('POST /users/:id/validate renvoie 400 si le compte est déjà validé', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const token = signAccessToken({ _id: adminId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const response = await request(app)
      .post(`/users/${adaId}/validate`)
      .set('Authorization', `Bearer ${token}`);

    assert.strictEqual(response.status, 400);
    assert.strictEqual(response.body.message, 'Utilisateur déjà validé');
  });

  it('GET /users/me renvoie le profil public du compte authentifié', async () => {
    const res = await request(app).get('/users/me').set('Authorization', `Bearer ${adaToken}`);

    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, {
      id: adaId.toString(),
      name: 'Lovelace',
      firstName: 'Ada',
      email: 'ada@exemple.fr',
      role: USER_ROLE.ADHERENT,
      pronoun: 'Elle',
      phoneNumber: '0612345678',
      birthday: '1815-12-10T00:00:00.000Z',
      medicalCertificate: false,
      rightOfPublicity: true,
    });
    assert.strictEqual('password' in res.body, false);
  });

  it('GET /users/me/certificate liste les certificats du compte authentifié', async () => {
    const unauthenticated = await request(app).get('/users/me/certificate');
    assert.strictEqual(unauthenticated.status, 401);

    const empty = await request(app)
      .get('/users/me/certificate')
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(empty.status, 200);
    assert.deepStrictEqual(empty.body, []);

    const uploaded = await request(app)
      .post('/users/me/certificate')
      .set('Authorization', `Bearer ${adaToken}`)
      .field('certificateDate', '2025-03-15')
      .attach('file', Buffer.from('medical certificate'), {
        filename: 'certificat.pdf',
        contentType: 'application/pdf',
      });
    assert.strictEqual(uploaded.status, 201);

    const response = await request(app)
      .get('/users/me/certificate')
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(response.status, 200);
    assert.strictEqual(response.body.length, 1);
    assert.match(response.body[0].id, /^[0-9a-f]{24}$/);
    assert.strictEqual(response.body[0].filename, 'certificat.pdf');
    assert.strictEqual(response.body[0].certificate_date, '2025-03-15');
    assert.ok(Number.isFinite(Date.parse(response.body[0].upload_date)));
  });

  it('POST /users/me/certificate renvoie 400 si aucun fichier n’est fourni', async () => {
    const response = await request(buildDirectUsersApp())
      .post('/users/me/certificate')
      .set('Authorization', `Bearer ${adaToken}`)
      .field('certificateDate', '2025-03-15');

    assert.strictEqual(response.status, 400);
    assert.strictEqual(response.body, 'Fichier manquant');
  });

  it('POST et DELETE /users/me/certificate refusent les identifiants invalides ou inconnus', async () => {
    const directApp = buildDirectUsersApp();
    const invalidDownload = await request(directApp)
      .post('/users/me/certificate/download')
      .send({ certificate_id: 'pas-un-id' })
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(invalidDownload.status, 400);

    const unknownDownload = await request(directApp)
      .post('/users/me/certificate/download')
      .send({ certificate_id: UNKNOWN_ID })
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(unknownDownload.status, 404);

    const invalidDelete = await request(directApp)
      .delete('/users/me/certificate')
      .send({ certificate_id: 'pas-un-id' })
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(invalidDelete.status, 400);

    const unknownDelete = await request(directApp)
      .delete('/users/me/certificate')
      .send({ certificate_id: UNKNOWN_ID })
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(unknownDelete.status, 404);
  });

  it('les routes personnelles de certificats refusent un identifiant utilisateur invalide', async () => {
    const invalidUserToken = signAccessToken(
      { _id: { toString: () => 'pas-un-identifiant-mongo' }, role: USER_ROLE.ADHERENT },
      association,
    );
    const directApp = buildDirectUsersApp();

    const list = await request(directApp)
      .get('/users/me/certificate')
      .set('Authorization', `Bearer ${invalidUserToken}`);
    assert.strictEqual(list.status, 400);

    const download = await request(directApp)
      .post('/users/me/certificate/download')
      .send({ certificate_id: UNKNOWN_ID })
      .set('Authorization', `Bearer ${invalidUserToken}`);
    assert.strictEqual(download.status, 400);

    const remove = await request(directApp)
      .delete('/users/me/certificate')
      .send({ certificate_id: UNKNOWN_ID })
      .set('Authorization', `Bearer ${invalidUserToken}`);
    assert.strictEqual(remove.status, 400);
  });

  it('DELETE /users/me/certificate renvoie 404 si le certificat disparaît pendant sa suppression', async () => {
    const uploaded = await uploadCertificate();
    assert.strictEqual(uploaded.status, 201);
    const [certificate] = await MedicalCertificate.find({});
    const originalDeleteOne = MedicalCertificate.deleteOne;
    MedicalCertificate.deleteOne = async () => ({ deletedCount: 0 });

    try {
      const response = await request(buildDirectUsersApp())
        .delete('/users/me/certificate')
        .send({ certificate_id: certificate._id.toString() })
        .set('Authorization', `Bearer ${adaToken}`);
      assert.strictEqual(response.status, 404);
      assert.strictEqual(response.body.message, 'Certificat médical non trouvé');
    } finally {
      MedicalCertificate.deleteOne = originalDeleteOne;
    }
  });

  it('POST /users/:id/certificate/download refuse un certificat invalide ou absent', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const adminToken = signAccessToken(
      { _id: adminId, role: USER_ROLE.ADMINISTRATEUR },
      association,
    );
    const directApp = buildDirectUsersApp();

    const invalidUserId = await request(directApp)
      .post('/users/pas-un-id/certificate/download')
      .send({ certificate_id: UNKNOWN_ID })
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(invalidUserId.status, 404);

    const invalidCertificateId = await request(directApp)
      .post(`/users/${adaId}/certificate/download`)
      .send({ certificate_id: 'pas-un-id' })
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(invalidCertificateId.status, 400);

    const missingCertificate = await request(directApp)
      .post(`/users/${adaId}/certificate/download`)
      .send({ certificate_id: UNKNOWN_ID })
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(missingCertificate.status, 404);
  });

  it('POST /users/me/certificate/download télécharge le certificat du compte', async () => {
    const uploaded = await uploadCertificate();
    assert.strictEqual(uploaded.status, 201);

    const [certificate] = await MedicalCertificate.find({});
    const response = await request(app)
      .post('/users/me/certificate/download')
      .send({ certificate_id: certificate._id.toString() })
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(response.status, 200);
    assert.match(response.headers['content-type'], /application\/pdf/);
    assert.deepStrictEqual(response.body, Buffer.from('certificate contents'));
  });

  it('DELETE /users/me/certificate supprime le certificat et son fichier', async () => {
    const uploaded = await uploadCertificate();
    assert.strictEqual(uploaded.status, 201);

    const [certificate] = await MedicalCertificate.find({}).populate('document');
    const filePath = certificate.document.filePath;
    const response = await request(app)
      .delete('/users/me/certificate')
      .send({ certificate_id: certificate._id.toString() })
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(response.status, 204);
    assert.strictEqual(await MedicalCertificate.countDocuments({}), 0);
    assert.strictEqual(await Document.countDocuments({}), 0);
    await assert.rejects(fs.access(filePath), { code: 'ENOENT' });
  });

  it('POST /users/:id/certificate/download télécharge le certificat comme administrateur', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const adminToken = signAccessToken(
      { _id: adminId, role: USER_ROLE.ADMINISTRATEUR },
      association,
    );
    const uploaded = await uploadCertificate(adminToken);
    assert.strictEqual(uploaded.status, 201);
    const [certificate] = await MedicalCertificate.find({});

    const response = await request(app)
      .post(`/users/${adminId}/certificate/download`)
      .send({ certificate_id: certificate._id.toString() })
      .set('Authorization', `Bearer ${adminToken}`);
    assert.strictEqual(response.status, 200);
    assert.match(response.headers['content-type'], /application\/pdf/);
    assert.deepStrictEqual(response.body, Buffer.from('certificate contents'));
  });

  it('GET /users/me renvoie 404 si le compte du token a été supprimé', async () => {
    const token = signAccessToken(
      {
        _id: new ObjectId(UNKNOWN_ID),
        role: USER_ROLE.VISITEUR,
      },
      association,
    );
    const res = await request(app).get('/users/me').set('Authorization', `Bearer ${token}`);

    assert.strictEqual(res.status, 404);
  });

  it('les routes /users/me renvoient 400 si le sujet du token est mal formé', async () => {
    const token = signAccessToken(
      {
        _id: { toString: () => 'pas-un-identifiant-mongo' },
        role: USER_ROLE.VISITEUR,
      },
      association,
    );

    const get = await request(app).get('/users/me').set('Authorization', `Bearer ${token}`);
    assert.strictEqual(get.status, 400);
    assert.strictEqual(get.body.message, 'Identifiant invalide');

    const patch = await request(app)
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Ada Lovelace' });
    assert.strictEqual(patch.status, 400);
    assert.strictEqual(patch.body.message, 'Identifiant invalide');

    const remove = await request(app).delete('/users/me').set('Authorization', `Bearer ${token}`);
    assert.strictEqual(remove.status, 400);
    assert.strictEqual(remove.body.message, 'Identifiant invalide');

    const password = await request(app)
      .put('/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        old_password: 'ancien-mot-de-passe',
        new_password: 'nouveau-mot-de-passe',
      });
    assert.strictEqual(password.status, 400);
    assert.strictEqual(password.body.message, 'Identifiant invalide');
  });

  it('PATCH /users/me modifie uniquement les champs autorisés', async () => {
    const res = await request(app)
      .patch('/users/me')
      .set('Authorization', `Bearer ${adaToken}`)
      .send({
        name: 'Byron',
        firstName: 'Augusta',
        phoneNumber: '0600000000',
        birthday: '1815-12-11',
        pronoun: 'Iel',
        medicalCertificate: true,
        rightOfPublicity: false,
      });

    assert.strictEqual(res.status, 204);
    const updated = await db.getDb().collection('users').findOne({ _id: adaId });
    assert.strictEqual(updated.name, 'Byron');
    assert.strictEqual(updated.firstName, 'Augusta');
    assert.strictEqual(updated.phoneNumber, '0600000000');
    assert.strictEqual(updated.birthday.toISOString(), '1815-12-11T00:00:00.000Z');
    assert.strictEqual(updated.pronoun, 'Iel');
    assert.strictEqual(updated.medicalCertificate, true);
    assert.strictEqual(updated.rightOfPublicity, false);
    assert.strictEqual(updated.email, ada.email);
    assert.strictEqual(updated.role, ada.role);
    assert.strictEqual(await verifyPassword('ancien-mot-de-passe', updated.password), true);
  });

  it('PATCH /users/me accepte une mise à jour sans champ et ne modifie rien', async () => {
    const response = await request(app)
      .patch('/users/me')
      .set('Authorization', `Bearer ${adaToken}`)
      .send({});

    assert.strictEqual(response.status, 204);
    const unchanged = await db.getDb().collection('users').findOne({ _id: adaId });
    assert.strictEqual(unchanged.name, ada.name);
    assert.strictEqual(unchanged.firstName, ada.firstName);
    assert.strictEqual(unchanged.phoneNumber, ada.phoneNumber);
    assert.strictEqual(unchanged.birthday.toISOString(), ada.birthday.toISOString());
    assert.strictEqual(unchanged.pronoun, ada.pronoun);
  });

  it('PATCH /users/:id permet à un administrateur de modifier le profil ciblé', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const adminToken = signAccessToken(
      { _id: adminId, role: USER_ROLE.ADMINISTRATEUR },
      association,
    );
    const usersApp = express();
    usersApp.use(express.json());
    usersApp.use('/users', createUsersRouter({ limit: 100 }));

    const res = await request(usersApp)
      .patch(`/users/${alanId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'alan.byron@exemple.fr',
        name: 'Byron',
        firstName: 'Augusta',
        birthday: '1815-12-11',
        pronoun: 'Elle',
        medicalCertificate: true,
        rightOfPublicity: false,
        role: USER_ROLE.ENTRAINEUR,
      });

    assert.strictEqual(res.status, 204);
    const updatedUser = await db.getDb().collection('users').findOne({ _id: alanId });
    assert.strictEqual(updatedUser.email, 'alan.byron@exemple.fr');
    assert.strictEqual(updatedUser.name, 'Byron');
    assert.strictEqual(updatedUser.firstName, 'Augusta');
    assert.strictEqual(updatedUser.birthday.toISOString(), '1815-12-11T00:00:00.000Z');
    assert.strictEqual(updatedUser.pronoun, 'Elle');
    assert.strictEqual(updatedUser.medicalCertificate, true);
    assert.strictEqual(updatedUser.rightOfPublicity, false);
    assert.strictEqual(updatedUser.role, USER_ROLE.ENTRAINEUR);

    const unchangedAdmin = await db.getDb().collection('users').findOne({ _id: adminId });
    assert.strictEqual(unchangedAdmin.email, 'charles@exemple.fr');
    assert.strictEqual(unchangedAdmin.role, USER_ROLE.ADMINISTRATEUR);
  });

  it('PATCH /users/:id renvoie 404 si le compte disparaît avant sa mise à jour', async () => {
    const adminId = new ObjectId('000000000000000000000003');
    await db
      .getDb()
      .collection('users')
      .insertOne({
        _id: adminId,
        name: 'Babbage',
        firstName: 'Charles',
        email: 'charles@exemple.fr',
        password: await hashPassword('mot-de-passe'),
        role: USER_ROLE.ADMINISTRATEUR,
        pronoun: 'Il',
      });
    const adminToken = signAccessToken(
      { _id: adminId, role: USER_ROLE.ADMINISTRATEUR },
      association,
    );
    const originalUpdateOne = User.updateOne;
    User.updateOne = async () => ({ matchedCount: 0 });

    try {
      const response = await request(app)
        .patch(`/users/${alanId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: USER_ROLE.ENTRAINEUR });
      assert.strictEqual(response.status, 404);
      assert.strictEqual(response.body.message, 'Utilisateur introuvable');
    } finally {
      User.updateOne = originalUpdateOne;
    }
  });

  it('PATCH /users/me renvoie 404 si le compte n’existe plus', async () => {
    const token = signAccessToken(
      {
        _id: new ObjectId(UNKNOWN_ID),
        role: USER_ROLE.VISITEUR,
      },
      association,
    );
    const res = await request(app)
      .patch('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Nouveau nom' });

    assert.strictEqual(res.status, 404);
  });

  it('DELETE /users/me supprime le compte authentifié', async () => {
    const res = await request(app).delete('/users/me').set('Authorization', `Bearer ${adaToken}`);

    assert.strictEqual(res.status, 204);
    assert.strictEqual(await db.getDb().collection('users').findOne({ _id: adaId }), null);
    assert.strictEqual(await RefreshToken.findOne({ userId: adaId }), null);
    const refreshAfterDelete = await request(app)
      .post('/auth/refresh')
      .send({ refresh_token: adaRefreshToken });
    assert.strictEqual(refreshAfterDelete.status, 401);
    const subsequentGet = await request(app)
      .get('/users/me')
      .set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(subsequentGet.status, 404);
  });

  it('DELETE /users/me transfère le groupe au membre le plus gradé', async () => {
    const Group = require('../db/models/group');
    const GroupMember = require('../db/models/group_member');
    await Group.deleteMany({});
    await GroupMember.deleteMany({});

    const group = await Group.create({ name: 'Équipe Ada', owner: adaId });
    await GroupMember.create({ group: group._id, user: alanId });

    const res = await request(app).delete('/users/me').set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(res.status, 204);

    const updated = await Group.findById(group._id);
    assert.strictEqual(updated.owner.toString(), alanId.toString());

    await Group.deleteMany({});
    await GroupMember.deleteMany({});
  });

  it('DELETE /users/me supprime le groupe si aucun membre ne peut reprendre', async () => {
    const Group = require('../db/models/group');
    const GroupMember = require('../db/models/group_member');
    await Group.deleteMany({});
    await GroupMember.deleteMany({});

    const group = await Group.create({ name: 'Équipe solo', owner: adaId });

    const res = await request(app).delete('/users/me').set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(res.status, 204);

    assert.strictEqual(await Group.findById(group._id), null);

    await Group.deleteMany({});
    await GroupMember.deleteMany({});
  });

  it('DELETE /users/me supprime les participations de l’utilisateur', async () => {
    const Participant = require('../db/models/participant');
    const eventId = new ObjectId();
    await Participant.create({ user: adaId, event: eventId, participe: true });

    const res = await request(app).delete('/users/me').set('Authorization', `Bearer ${adaToken}`);
    assert.strictEqual(res.status, 204);

    assert.strictEqual(await Participant.findOne({ user: adaId }), null);

    await Participant.deleteMany({});
  });

  it("DELETE /users/me renvoie 404 si le compte n'existe plus", async () => {
    const token = signAccessToken(
      {
        _id: new ObjectId(UNKNOWN_ID),
        role: USER_ROLE.VISITEUR,
      },
      association,
    );
    const res = await request(app).delete('/users/me').set('Authorization', `Bearer ${token}`);

    assert.strictEqual(res.status, 404);
  });

  it('DELETE /users/me interdit la suppression du dernier administrateur', async () => {
    await db
      .getDb()
      .collection('users')
      .updateOne({ _id: adaId }, { $set: { role: USER_ROLE.ADMINISTRATEUR } });
    const adminToken = signAccessToken({ _id: adaId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const res = await request(app).delete('/users/me').set('Authorization', `Bearer ${adminToken}`);

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.body.message, 'Interdiction de supprimer le dernier administrateur');
    assert.ok(await db.getDb().collection('users').findOne({ _id: adaId }));
  });

  it('DELETE /users/me permet la suppression d’un administrateur quand un autre existe', async () => {
    await db
      .getDb()
      .collection('users')
      .updateOne({ _id: adaId }, { $set: { role: USER_ROLE.ADMINISTRATEUR } });
    await db
      .getDb()
      .collection('users')
      .updateOne({ _id: alanId }, { $set: { role: USER_ROLE.ADMINISTRATEUR } });
    const adminToken = signAccessToken({ _id: adaId, role: USER_ROLE.ADMINISTRATEUR }, association);

    const res = await request(app).delete('/users/me').set('Authorization', `Bearer ${adminToken}`);

    assert.strictEqual(res.status, 204);
    assert.strictEqual(await db.getDb().collection('users').findOne({ _id: adaId }), null);
  });

  it('PUT /users/me/password vérifie le mot de passe actuel avant de le remplacer', async () => {
    const wrongPassword = await request(app)
      .put('/users/me/password')
      .set('Authorization', `Bearer ${adaToken}`)
      .send({ old_password: 'incorrect', new_password: 'nouveau-mot-de-passe' });
    assert.strictEqual(wrongPassword.status, 401);

    const changed = await request(app)
      .put('/users/me/password')
      .set('Authorization', `Bearer ${adaToken}`)
      .send({ old_password: 'ancien-mot-de-passe', new_password: 'nouveau-mot-de-passe' });
    assert.strictEqual(changed.status, 204);

    const stored = await db.getDb().collection('users').findOne({ _id: adaId });
    assert.strictEqual(await verifyPassword('ancien-mot-de-passe', stored.password), false);
    assert.strictEqual(await verifyPassword('nouveau-mot-de-passe', stored.password), true);
    assert.strictEqual(await RefreshToken.findOne({ userId: adaId }), null);
    const refreshAfterPasswordChange = await request(app)
      .post('/auth/refresh')
      .send({ refresh_token: adaRefreshToken });
    assert.strictEqual(refreshAfterPasswordChange.status, 401);
  });

  it("PUT /users/me/password renvoie 404 si le compte n'existe plus", async () => {
    const token = signAccessToken(
      {
        _id: new ObjectId(UNKNOWN_ID),
        role: USER_ROLE.VISITEUR,
      },
      association,
    );
    const res = await request(app)
      .put('/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ old_password: 'ancien', new_password: 'nouveau' });

    assert.strictEqual(res.status, 404);
  });

  it('PUT /users/me/password renvoie 409 si le mot de passe a changé entre-temps', async () => {
    const User = require('../db/models/user');
    const original = User.updateOne.bind(User);
    User.updateOne = async () => ({ matchedCount: 0 });

    try {
      const res = await request(app)
        .put('/users/me/password')
        .set('Authorization', `Bearer ${adaToken}`)
        .send({ old_password: 'ancien-mot-de-passe', new_password: 'nouveau-mot-de-passe' });
      assert.strictEqual(res.status, 409);
    } finally {
      User.updateOne = original;
    }
  });

  it('verifyPassword retourne false pour un hash non-string', async () => {
    assert.strictEqual(await verifyPassword('password', null), false);
    assert.strictEqual(await verifyPassword('password', 42), false);
  });

  it('verifyPassword retourne false pour un hash mal forme', async () => {
    assert.strictEqual(await verifyPassword('password', 'pas-un-hash-valide'), false);
    assert.strictEqual(await verifyPassword('password', 'aaaa:bbbb'), false);
  });

  it('GET /users renvoie 500 et loggue pour une erreur interne sans status', async () => {
    const User = require('../db/models/user');
    const original = User.find.bind(User);
    User.find = () => {
      throw new Error('internal error without status');
    };

    try {
      const res = await request(app).get('/users');
      assert.strictEqual(res.status, 500);
    } finally {
      User.find = original;
    }
  });

  it("le gestionnaire d'erreur ignore les reponses deja envoyees", () => {
    const { handleError } = require('../index');
    const mockRes = {
      headersSent: true,
      status() {
        throw new Error('status ne doit pas etre appele');
      },
      json() {
        throw new Error('json ne doit pas etre appele');
      },
    };
    handleError(new Error('already sent'), {}, mockRes, () => {});
  });

  it("le gestionnaire d'erreur respecte le status explicite et transmet les erreurs", () => {
    const { handleError } = require('../index');
    let responseStatus;
    let responseBody;
    const mockRes = {
      headersSent: false,
      status(status) {
        responseStatus = status;
        return this;
      },
      json(body) {
        responseBody = body;
      },
    };

    handleError(
      Object.assign(new Error('invalid request'), { status: 422, errors: ['invalid field'] }),
      {},
      mockRes,
      () => {},
    );

    assert.strictEqual(responseStatus, 422);
    assert.deepStrictEqual(responseBody, {
      message: 'invalid request',
      errors: ['invalid field'],
    });
  });
});
