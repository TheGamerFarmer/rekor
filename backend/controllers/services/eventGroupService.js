const EventGroup = require('../../db/models/event_group');
const groupService = require('./groupService');

/**
 * Retrieves all messages belonging to a group.
 * @param {string} groupId - The group ObjectId.
 * @returns {Promise<Array<Document>>} List of Mongoose message documents.
 */
async function getAllGroupOfEvent(eventId) {
  return await EventGroup.find({ event: { $eq: eventId } });
}

async function getEventOfGroup(groupId) {
  return await EventGroup.findOne({ group: { $eq: groupId } });
}

/**
 * Retrieves a message by its identifier within a group.
 * @param {string} groupId - The group ObjectId.
 * @param {string} id - The message ObjectId.
 * @returns {Promise<Document|null>} The Mongoose message document, or null if not found.
 */
async function getGroupById(eventId, id) {
  return await EventGroup.findOne({ _id: { $eq: id }, event: { $eq: eventId } });
}

/**
 * Creates a new message in a group.
 * The `created_by` field is set automatically by the audit plugin.
 * @param {string} groupId - Group ObjectId.
 * @param {string} body - Message body text.
 * @returns {Promise<{success: boolean}|{error: string}>}
 *   Possible errors: DUPLICATE.
 */
async function createGroup(eventId, { name, owner, members }) {
  const result = await groupService.createGroup({ name, owner, members });
  if (result?.error) return { error: result?.error };

  try {
    await EventGroup.create({ event: eventId, group: result.group._id });
  } catch (error) {
    if (error.code === 11000) return { error: 'DUPLICATE' };
    throw error;
  }

  return { success: true };
}

async function deleteGroup(eventId, id, senderId) {
  const result = await EventGroup.deleteOne({ event: eventId, group: id });
  if (result.deletedCount === 0) return { error: 'GROUP_NOT_IN_EVENT' };

  const groupResult = await groupService.deleteGroup(id, senderId);
  if (groupResult?.error) {
    await EventGroup.create({ event: eventId, group: id });
    return { error: groupResult?.error };
  }

  return { success: true };
}

module.exports = {
  getAllGroupOfEvent,
  getEventOfGroup,
  getGroupById,
  createGroup,
  deleteGroup,
};
