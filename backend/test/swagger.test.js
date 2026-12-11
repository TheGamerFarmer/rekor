const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../index');
const { USER_ROLE } = require('../db/enums');

test('GET /api-docs.json expose la spec OpenAPI avec la route /', async () => {
  const res = await request(app).get('/api-docs.json');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.openapi);
  assert.ok(res.body.paths['/']);
  const updateProfile = res.body.paths['/users/me'].patch;
  assert.strictEqual(
    updateProfile.requestBody.content['application/json'].schema.$ref,
    '#/components/schemas/UpdateProfileInput',
  );
  const updateProfileProperties = res.body.components.schemas.UpdateProfileInput.properties;
  assert.strictEqual(updateProfileProperties.email.example, 'ada@exemple.fr');
  assert.strictEqual(updateProfileProperties.medicalCertificate.example, false);
  assert.strictEqual(updateProfileProperties.rightOfPublicity.example, false);
  assert.deepStrictEqual(res.body.components.schemas.UserDetails.allOf[1].properties.role.enum, [
    ...Object.values(USER_ROLE),
  ]);
  assert.strictEqual(
    res.body.components.schemas.UserDetails.allOf[1].properties.medicalCertificate.type,
    'boolean',
  );
  assert.strictEqual(
    res.body.components.schemas.UserDetails.allOf[1].properties.rightOfPublicity.type,
    'boolean',
  );
  assert.ok(res.body.components.schemas.RegisterInput.required.includes('medicalCertificate'));
  assert.ok(res.body.components.schemas.RegisterInput.required.includes('rightOfPublicity'));
});

test('GET /api-docs.json documente les associations et leur usage en authentification', async () => {
  const res = await request(app).get('/api-docs.json');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.paths['/association'].get.operationId, 'listAssociations');
  assert.deepStrictEqual(res.body.components.schemas.Association.required, [
    '_id',
    'name',
    'address',
  ]);
  assert.ok(res.body.components.schemas.RegisterInput.required.includes('associationName'));
  assert.ok(res.body.components.schemas.LoginInput.required.includes('associationName'));
  assert.ok(!res.body.components.schemas.RegisterInput.properties.associationId);
  assert.ok(!res.body.components.schemas.LoginInput.properties.associationId);
  assert.strictEqual(
    res.body.components.schemas.RegisterInput.properties.associationName.example,
    'Gières Volley-Ball',
  );
  assert.ok(res.body.paths['/auth/register'].post.responses['404']);
  assert.ok(res.body.paths['/auth/login'].post.responses['404']);
});

test('GET /api-docs.json documente le résumé des publications', async () => {
  const res = await request(app).get('/api-docs.json');
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body.components.schemas.PublicationDetails.required, [
    'id',
    'title',
    'summary',
    'body',
    'date',
  ]);
  assert.strictEqual(
    res.body.components.schemas.PublicationDetails.properties.summary.type,
    'string',
  );
  assert.deepStrictEqual(res.body.components.schemas.PublicationInput.required, [
    'title',
    'summary',
    'body',
    'date',
  ]);
  assert.ok(!res.body.components.schemas.PublicationInput.properties.association);
  assert.ok(res.body.paths['/publication'].get);
  assert.ok(res.body.paths['/publication/{id}'].get);
  assert.ok(res.body.paths['/publication'].post);
  assert.ok(res.body.paths['/publication/{id}'].patch);
  assert.ok(res.body.paths['/publication/{id}'].delete);
});

test('GET /api-docs.json documente les routes d’administration des utilisateurs', async () => {
  const res = await request(app).get('/api-docs.json');
  assert.strictEqual(res.status, 200);

  assert.strictEqual(res.body.paths['/users/roles'].get.operationId, 'listUserRoles');
  assert.deepStrictEqual(res.body.paths['/users/roles'].get.security, [{ BearerAuth: [] }]);
  assert.ok(res.body.paths['/users/roles'].get.responses['403']);

  const updateUser = res.body.paths['/users/{id}'].patch;
  assert.strictEqual(updateUser.operationId, 'updateUser');
  assert.deepStrictEqual(updateUser.security, [{ BearerAuth: [] }]);
  assert.strictEqual(
    updateUser.requestBody.content['application/json'].schema.$ref,
    '#/components/schemas/AdminUpdateProfileInput',
  );
  assert.ok(updateUser.responses['400']);
  assert.ok(updateUser.responses['403']);
  assert.ok(updateUser.responses['404']);
  assert.strictEqual(
    res.body.components.schemas.AdminUpdateProfileInput.allOf[1].properties.role.example,
    USER_ROLE.ADHERENT,
  );
  assert.ok(!res.body.paths['/users/{id}/grant/{role}']);

  const validateUser = res.body.paths['/users/{id}/validate'].post;
  assert.strictEqual(validateUser.operationId, 'validateUser');
  assert.deepStrictEqual(validateUser.security, [{ BearerAuth: [] }]);
  assert.ok(validateUser.responses['400']);
  assert.ok(validateUser.responses['403']);
  assert.ok(validateUser.responses['404']);
});

test('GET /api-docs.json documente la gestion des certificats médicaux', async () => {
  const res = await request(app).get('/api-docs.json');
  assert.strictEqual(res.status, 200);

  const certificates = res.body.paths['/users/me/certificate'];
  assert.strictEqual(certificates.get.operationId, 'listMyMedicalCertificates');
  assert.deepStrictEqual(certificates.get.security, [{ BearerAuth: [] }]);
  assert.strictEqual(
    certificates.get.responses['200'].content['application/json'].schema.items.$ref,
    '#/components/schemas/MedicalCertificate',
  );
  assert.deepStrictEqual(res.body.components.schemas.MedicalCertificate.required, [
    'id',
    'filename',
    'upload_date',
    'certificate_date',
  ]);
  assert.strictEqual(
    res.body.components.schemas.MedicalCertificate.properties.filename.description,
    'Nom original du fichier téléchargé',
  );

  const upload = certificates.post;
  assert.strictEqual(upload.operationId, 'uploadMyMedicalCertificate');
  assert.deepStrictEqual(upload.security, [{ BearerAuth: [] }]);
  assert.deepStrictEqual(upload.requestBody.content['multipart/form-data'].schema.required, [
    'file',
    'certificateDate',
  ]);
  assert.strictEqual(
    upload.requestBody.content['multipart/form-data'].schema.properties.file.format,
    'binary',
  );
  assert.ok(upload.responses['201']);
  assert.ok(upload.responses['400']);

  const download = res.body.paths['/users/me/certificate/download'].post;
  assert.strictEqual(download.operationId, 'downloadMyMedicalCertificate');
  assert.deepStrictEqual(download.requestBody.content['application/json'].schema.required, [
    'certificate_id',
  ]);
  assert.ok(download.responses['200'].content['application/pdf']);
  assert.ok(download.responses['404']);
  const deleteCertificate = certificates.delete;
  assert.strictEqual(deleteCertificate.operationId, 'deleteMyMedicalCertificate');
  assert.deepStrictEqual(
    deleteCertificate.requestBody.content['application/json'].schema.required,
    ['certificate_id'],
  );
  assert.ok(deleteCertificate.responses['204']);

  const adminDownload = res.body.paths['/users/{id}/certificate/download'].post;
  assert.strictEqual(adminDownload.operationId, 'downloadUserMedicalCertificate');
  assert.deepStrictEqual(
    adminDownload.parameters.map((parameter) => parameter.name),
    ['id'],
  );
  assert.deepStrictEqual(adminDownload.requestBody.content['application/json'].schema.required, [
    'certificate_id',
  ]);
  assert.ok(adminDownload.responses['403']);
  assert.ok(adminDownload.responses['404']);
});

test("GET /api-docs/ sert l'interface swagger UI", async () => {
  const res = await request(app).get('/api-docs/');
  assert.strictEqual(res.status, 200);
  assert.match(res.text, /swagger-ui/i);
});
