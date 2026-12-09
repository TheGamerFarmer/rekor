const Document = require('../../db/models/document');
const MedicalCertificate = require('../../db/models/medical_certificate');
const { DOCUMENT_TYPE, USER_ROLE } = require('../../db/enums');
const BankOperationDocument = require('../../db/models/bank_operation_document');
const User = require('../../db/models/user');
const fs = require('node:fs/promises');

async function createMedicalCertificate(file, association, certificateDate) {
  const document = await Document.create({
    fileName: file.filename,
    filePath: file.path,
    originalName: file.originalname,
    mimetype: file.mimetype,
    size: file.size,
    type: DOCUMENT_TYPE.CERTIFICAT_MEDICAL,
    association: association._id,
  });

  await MedicalCertificate.create({
    date: certificateDate,
    document: document._id,
  });
}

async function getUserDocuments(userId) {
  return await Document.find({ created_by: userId });
}

async function getUserDocument(userId, documentId) {
  return await Document.findOne({ created_by: { $eq: userId }, _id: { $eq: documentId } });
}

async function getUserCertificates(userId) {
  const documents = await getUserDocuments(userId);
  return await MedicalCertificate.find({
    document: { $in: documents.map((d) => d._id) },
  }).populate('document');
}

async function deleteUserDocuments(userId) {
  await deleteUserCertificates(userId);
  const documents = await getUserDocuments(userId);
  if (documents.length === 0) return;

  const documentIds = documents.map((document) => document._id);
  const bankDocumentIds = await BankOperationDocument.distinct('document', {
    document: { $in: documentIds },
  });
  const bankDocumentIdSet = new Set(bankDocumentIds.map((id) => id.toString()));
  const bankDocuments = documents.filter((document) =>
    bankDocumentIdSet.has(document._id.toString()),
  );
  const documentsToDelete = documents.filter(
    (document) => !bankDocumentIdSet.has(document._id.toString()),
  );

  let admin;
  if (bankDocuments.length > 0) {
    admin = await User.findOne({ role: USER_ROLE.ADMINISTRATEUR });
    if (!admin) {
      throw new Error('Aucun administrateur disponible pour rattacher les documents bancaires');
    }
  }

  if (documentsToDelete.length > 0) {
    await Document.deleteMany({ _id: { $in: documentsToDelete.map((document) => document._id) } });
  }

  if (bankDocuments.length > 0) {
    await Document.updateMany(
      { _id: { $in: bankDocuments.map((document) => document._id) } },
      { $set: { created_by: admin._id, updated_by: admin._id } },
    );
  }
}

async function deleteUserCertificates(userId) {
  const certificateDocuments = await Document.find({
    created_by: userId,
    type: DOCUMENT_TYPE.CERTIFICAT_MEDICAL,
  }).select('_id');
  if (certificateDocuments.length === 0) return;

  const documentIds = certificateDocuments.map((document) => document._id);
  await MedicalCertificate.deleteMany({
    document: { $in: documentIds },
  });

  await Document.deleteMany({
    _id: { $in: documentIds },
  });
}

async function deleteUserCertificate(userId, certificateId) {
  const certificate = await getMedicalCertificate(userId, certificateId);
  if (!certificate) return { error: 'CERTIFICATE_NOT_FOUND' };

  const result = await MedicalCertificate.deleteOne({ _id: { $eq: certificate._id } });
  if (result.deletedCount === 0) return { error: 'CERTIFICATE_NOT_FOUND' };

  const documentResult = await deleteUserDocument(userId, certificate.document._id);
  if (documentResult?.error) return documentResult;
}

async function deleteUserDocument(userId, documentId) {
  const document = await getUserDocument(userId, documentId);
  await fs.rm(document.filePath);

  const result = await Document.deleteOne({
    _id: { $eq: documentId },
    created_by: { $eq: userId },
  });
  if (result.deletedCount === 0) return { error: 'DOCUMENT_NOT_FOUND' };
}

async function getMedicalCertificate(userId, certificateId) {
  return await MedicalCertificate.findOne({
    _id: { $eq: certificateId },
    created_by: { $eq: userId },
  }).populate('document');
}

module.exports = {
  createMedicalCertificate,
  getUserDocuments,
  getUserCertificates,
  deleteUserDocuments,
  deleteUserDocument,
  getMedicalCertificate,
  deleteUserCertificate,
  deleteUserCertificates,
};
