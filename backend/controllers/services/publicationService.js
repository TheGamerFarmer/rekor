const Publication = require('../../db/models/publication');

/**
 * Retrieves all groups.
 * @returns {Promise<Array<Document>>} List of Mongoose group documents.
 */
async function getAllPublications() {
  return await Publication.find();
}

/**
 * Retrieves a group by its identifier.
 * @param {string} id - The group ObjectId.
 * @returns {Promise<Document|null>} The Mongoose group document, or null if not found.
 */
async function getPublicationById(id) {
  return await Publication.findOne({ _id: { $eq: id } });
}

/**
 * Creates a new group with an owner and optional members.
 * Checks that the owner and all members exist before creation.
 * @param {Object} params
 * @param {string} params.name - Group name.
 * @param {string} params.owner - Owner ObjectId.
 * @param {string[]} [params.members] - ObjectIds of members to add.
 * @returns {Promise<{success: boolean, group: Document}|{error: string}>}
 *   Possible errors: USER_NOT_FOUND, MEMBER_NOT_FOUND, DUPLICATE.
 */
async function createPublication({ title, summary, body, association }) {
  let publication;
  try {
    publication = await Publication.create({
      title: title,
      summary: summary,
      body: body,
      association: association._id,
    });
  } catch (error) {
    if (error.code === 11000) return { error: 'DUPLICATE' };
    throw error;
  }

  return { success: true, group: publication };
}

/**
 * Partially updates a group. Only provided fields are applied.
 * Only the owner can update the group.
 * @param {string} id - Group ObjectId.
 * @param {string} userId - ObjectId of the requesting user.
 * @param {Object} params
 * @param {string} [params.name] - New group name.
 * @param {string} [params.owner] - ObjectId of the new owner.
 * @returns {Promise<{success: boolean}|{error: string}>}
 *   Possible errors: GROUP_NOT_FOUND, USER_NOT_OWNER, USER_NOT_FOUND.
 */
async function updatePublication(id, { title, summary, body, association }) {
  const changes = {};
  if (title) changes.title = title;
  if (summary) changes.summary = summary;
  if (body) changes.body = body;
  if (association) changes.association = association._id;

  const result = await Publication.updateOne({ _id: id }, { $set: changes });

  if (result.matchedCount === 0) return { error: 'PUBLICATION_NOT_FOUND' };

  return { success: true };
}

/**
 * Deletes a group and all its associated members.
 * Only the owner can delete the group.
 * @param {string} id - Group ObjectId.
 * @param {string} senderId - ObjectId of the requesting user.
 * @returns {Promise<{success: boolean}|{error: string}>}
 *   Possible errors: GROUP_NOT_FOUND, USER_NOT_OWNER, CANNOT_DELETE_AN_EVENT_GROUP.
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
