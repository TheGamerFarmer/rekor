const Document = require('../../db/models/document');
const MedicalCertificate = require('../../db/models/medical_certificate');
const { DOCUMENT_TYPE } = require('../../db/enums');
const Event = require('../../db/models/event');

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

async function getUserCertificates(userId) {
  const documents = await getUserDocuments(userId);
  return await MedicalCertificate.find({ document: { $in: documents.map((d) => d._id) } }).populate(
    'document',
  );
}

async function deleteUserCertificate(userId, certificateId) {
  const certificate = getMedicalCertificate(userId, certificateId);
  if (!certificate) return { error: 'CERTIFICATE_NOT_FOUND' };

  const result = await MedicalCertificate.deleteOne({ _id: { $eq: certificate.id } });
  if (result.deletedCount === 0) return { error: 'CERTIFICATE_NOT_FOUND' };

  return deleteUserDocument(userId, certificate.document.id);
}

async function deleteUserDocument(userId, documentId) {
  const result = await Document.deleteOne({
    _id: { $eq: documentId },
    created_by: { $eq: userId },
  });
  if (result.deletedCount === 0) return { error: 'DOCUMENT_NOT_FOUND' };
}

async function getMedicalCertificate(userId, certificateId) {
  return await MedicalCertificate.find({
    _id: { $eq: certificateId },
    created_by: { $eq: userId },
  }).populate('document');
}

module.exports = {
  createMedicalCertificate,
  getUserDocuments,
  getUserCertificates,
  deleteUserDocument,
  getMedicalCertificate,
  deleteUserCertificate,
};
