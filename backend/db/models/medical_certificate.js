const { Schema, model } = require('mongoose');

const medicalCertificateSchema = new Schema(
  {
    date: { type: String, required: true },
    document: { type: Schema.Types.ObjectId, ref: 'Document', required: true },
  },
  { collection: 'medical_certificate', versionKey: false },
);

medicalCertificateSchema.index({ document: 1 }, { unique: true });

module.exports = model('MedicalCertificate', medicalCertificateSchema);
