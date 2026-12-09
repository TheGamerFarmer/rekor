const Publication = require('../../db/models/publication');

/**
 * Retrieves all publications.
 * @returns {Promise<Array<Document>>} List of Mongoose publication documents.
 */
async function getAllPublications() {
  return await Publication.find();
}

/**
 * Retrieves a publication by its identifier.
 * @param {string} id - The publication ObjectId.
 * @returns {Promise<Document|null>} The Mongoose publication document, or null if not found.
 */
async function getPublicationById(id) {
  return await Publication.findOne({ _id: { $eq: id } });
}

/**
 * Creates a new publication.
 * The `created_by` field is set automatically by the audit plugin.
 * @param {Object} params
 * @param {string} params.title - Publication title.
 * @param {string} params.summary - Publication summary.
 * @param {string} params.body - Publication body text.
 * @param {Date} params.date - Publication date.
 * @param {import('mongoose').Document} params.association - Association document.
 * @returns {Promise<{success: boolean, publication: Document}|{error: string}>}
 *   Possible errors: DUPLICATE.
 */
async function createPublication({ title, summary, body, date, association }) {
  let publication;
  try {
    publication = await Publication.create({
      title,
      summary,
      body,
      date,
      association: association._id,
    });
  } catch (error) {
    if (error.code === 11000) return { error: 'DUPLICATE' };
    throw error;
  }

  return { success: true, publication };
}

/**
 * Partially updates a publication. Only provided fields are applied.
 * @param {string} id - Publication ObjectId.
 * @param {Object} params
 * @param {string} [params.title] - New title.
 * @param {string} [params.summary] - New summary.
 * @param {string} [params.body] - New body.
 * @param {Date} [params.date] - New publication date.
 * @param {import('mongoose').Document} [params.association] - New association document.
 * @returns {Promise<{success: boolean}|{error: string}>}
 *   Possible errors: PUBLICATION_NOT_FOUND.
 */
async function updatePublication(id, { title, summary, body, date, association }) {
  const changes = {};
  if (title) changes.title = title;
  if (summary) changes.summary = summary;
  if (body) changes.body = body;
  if (date) changes.date = date;
  if (association) changes.association = association._id;

  const result = await Publication.updateOne({ _id: id }, { $set: changes });

  if (result.matchedCount === 0) return { error: 'PUBLICATION_NOT_FOUND' };

  return { success: true };
}

/**
 * Deletes a publication.
 * @param {string} id - Publication ObjectId.
 * @returns {Promise<{success: boolean}|{error: string}>}
 *   Possible errors: PUBLICATION_NOT_FOUND.
 */
async function deletePublication(id) {
  const result = await Publication.deleteOne({ _id: id });

  if (result.deletedCount === 0) return { error: 'PUBLICATION_NOT_FOUND' };

  return { success: true };
}

module.exports = {
  getAllPublications,
  getPublicationById,
  createPublication,
  updatePublication,
  deletePublication,
};
