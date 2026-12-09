const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { ObjectId } = require('mongodb');
const db = require('../db/db');
const { DOCUMENT_TYPE, USER_ROLE } = require('../db/enums');
const BankOperationDocument = require('../db/models/bank_operation_document');
const Document = require('../db/models/document');
const MedicalCertificate = require('../db/models/medical_certificate');
const {
  deleteUserCertificate,
  deleteUserDocument,
  deleteUserDocuments,
} = require('../controllers/services/documentService');

describe('documentService', () => {
  let mongod;
  let documentsDir;
  const ownerId = new ObjectId();
  const adminId = new ObjectId();

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await db.connect({ uri: mongod.getUri(), dbName: 'document-service-test' });
    documentsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'rekor-document-service-'));
  });

  after(async () => {
    await db.close();
    await mongod.stop();
    await fs.rm(documentsDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await Promise.all([
      BankOperationDocument.deleteMany({}),
      Document.deleteMany({}),
      MedicalCertificate.deleteMany({}),
      db.getDb().collection('users').deleteMany({}),
    ]);
  });

  async function createDocument({ createdBy = ownerId, type = DOCUMENT_TYPE.FACTURE } = {}) {
    const fileName = `${new ObjectId()}.pdf`;
    return Document.create({
      fileName,
      filePath: path.join(documentsDir, fileName),
      originalName: fileName,
      mimetype: 'application/pdf',
      size: 10,
      type,
      association: new ObjectId(),
      created_by: createdBy,
    });
  }

  it('ne fait rien si l’utilisateur ne possède aucun document', async () => {
    await assert.doesNotReject(deleteUserDocuments(ownerId));
  });

  it('supprime les certificats et documents non bancaires de l’utilisateur', async () => {
    const certificateDocument = await createDocument({
      type: DOCUMENT_TYPE.CERTIFICAT_MEDICAL,
    });
    const certificate = await MedicalCertificate.create({
      date: '2025-03-15',
      document: certificateDocument._id,
    });
    const ordinaryDocument = await createDocument();

    await deleteUserDocuments(ownerId);

    assert.strictEqual(await MedicalCertificate.findById(certificate._id), null);
    assert.strictEqual(await Document.findById(certificateDocument._id), null);
    assert.strictEqual(await Document.findById(ordinaryDocument._id), null);
  });

  it('réattribue les documents bancaires à un administrateur et supprime les autres', async () => {
    const bankDocument = await createDocument();
    const ordinaryDocument = await createDocument();
    await db.getDb().collection('users').insertOne({
      _id: adminId,
      name: 'Admin',
      firstName: 'Ada',
      email: 'admin@exemple.fr',
      password: 'hash',
      role: USER_ROLE.ADMINISTRATEUR,
      pronoun: 'Elle',
    });
    await BankOperationDocument.create({
      document: bankDocument._id,
      bankOperation: new ObjectId(),
    });

    await deleteUserDocuments(ownerId);

    const reassigned = await Document.findById(bankDocument._id);
    assert.strictEqual(reassigned.created_by.toString(), adminId.toString());
    assert.strictEqual(reassigned.updated_by.toString(), adminId.toString());
    assert.strictEqual(await Document.findById(ordinaryDocument._id), null);
  });

  it('signale une erreur quand un document bancaire ne peut pas être réattribué', async () => {
    const bankDocument = await createDocument();
    await BankOperationDocument.create({
      document: bankDocument._id,
      bankOperation: new ObjectId(),
    });

    await assert.rejects(deleteUserDocuments(ownerId), {
      message: 'Aucun administrateur disponible pour rattacher les documents bancaires',
    });
    assert.ok(await Document.findById(bankDocument._id));
  });

  it('retourne une erreur si le certificat à supprimer est introuvable', async () => {
    const result = await deleteUserCertificate(ownerId, new ObjectId());
    assert.deepStrictEqual(result, { error: 'CERTIFICATE_NOT_FOUND' });
  });

  it('retourne une erreur si le certificat disparaît au moment de sa suppression', async () => {
    const document = await createDocument({ type: DOCUMENT_TYPE.CERTIFICAT_MEDICAL });
    const certificate = await MedicalCertificate.create({
      date: '2025-03-15',
      document: document._id,
      created_by: ownerId,
    });
    const originalDeleteOne = MedicalCertificate.deleteOne;
    MedicalCertificate.deleteOne = async () => ({ deletedCount: 0 });

    try {
      const result = await deleteUserCertificate(ownerId, certificate._id);
      assert.deepStrictEqual(result, { error: 'CERTIFICATE_NOT_FOUND' });
    } finally {
      MedicalCertificate.deleteOne = originalDeleteOne;
    }
  });

  it('propage une erreur si le document ne peut pas être supprimé après le certificat', async () => {
    const document = await createDocument({ type: DOCUMENT_TYPE.CERTIFICAT_MEDICAL });
    await fs.writeFile(document.filePath, 'certificate data');
    const certificate = await MedicalCertificate.create({
      date: '2025-03-15',
      document: document._id,
      created_by: ownerId,
    });
    const originalDeleteOne = Document.deleteOne;
    Document.deleteOne = async () => ({ deletedCount: 0 });

    try {
      const result = await deleteUserCertificate(ownerId, certificate._id);
      assert.deepStrictEqual(result, { error: 'DOCUMENT_NOT_FOUND' });
      assert.strictEqual(await MedicalCertificate.findById(certificate._id), null);
      await assert.rejects(fs.access(document.filePath), { code: 'ENOENT' });
    } finally {
      Document.deleteOne = originalDeleteOne;
    }
  });

  it('retourne une erreur si le document disparaît après suppression du fichier', async () => {
    const document = await createDocument();
    await fs.writeFile(document.filePath, 'document data');
    const originalDeleteOne = Document.deleteOne;
    Document.deleteOne = async () => ({ deletedCount: 0 });

    try {
      const result = await deleteUserDocument(ownerId, document._id);
      assert.deepStrictEqual(result, { error: 'DOCUMENT_NOT_FOUND' });
      await assert.rejects(fs.access(document.filePath), { code: 'ENOENT' });
    } finally {
      Document.deleteOne = originalDeleteOne;
    }
  });
});
