const multer = require('multer');
const { getAssociationByName } = require('../controllers/services/associationService');
const { mkdir } = require('node:fs');
const path = require('node:path');

const STORAGE_TYPE = {
  USER_FILE: 0,
  EVENT_FILE: 1,
};

function multerStorage(storageType) {
  return multer.diskStorage({
    destination: (req, file, cb) => {
      const association = getAssociationByName(req.auth.association);

      if (!req.auth.sub) {
        return cb('AUTH_REQUIRED', null);
      }

      let folder = '/documents';
      switch (storageType) {
        case STORAGE_TYPE.USER_FILE:
          folder = path.join(
            '/documents',
            association._id.toString(),
            'users',
            req.auth.sub.toString(),
          );
          break;
        case STORAGE_TYPE.EVENT_FILE:
          if (!req.params.event_id) {
            return cb('NO_EVENT_ID', null);
          }

          folder = path.join(
            '/documents',
            association._id.toString(),
            'events',
            req.params.event_id.toString(),
          );
          break;
      }

      mkdir(folder, { recursive: true }, (error) => cb(error, folder));
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, crypto.randomUUID() + ext);
    },
  });
}

function upload(storageType) {
  return multer({
    storage: multerStorage(storageType),
    limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // 5 Mo
    fileFilter: (req, file, cb) => {
      const autorises = ['image/png', 'image/jpeg', 'application/pdf'];
      cb(null, autorises.includes(file.mimetype));
    },
  });
}

module.exports = { upload, STORAGE_TYPE };
