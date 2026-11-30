const EventGroup = require('../../db/models/event_group');
const groupService = require('./groupService');
const eventService = require('./eventService');

/**
 * Retrieves all sub-groups belonging to an event.
 * @param {string} eventId - The event ObjectId.
 * @returns {Promise<Array<Document>>} List of EventGroup pivot documents.
 */
async function getAllEventGroupOfEvent(eventId) {
  return await EventGroup.find({ event: { $eq: eventId } });
}

/**
 * Retrieves the event associated with a given group via the EventGroup pivot.
 * @param {string} groupId - The group ObjectId.
 * @returns {Promise<Document|null>} The Mongoose event document, or null if the group is not linked to any event.
 */
async function getEventOfGroup(groupId) {
  const groupEvent = await EventGroup.findOne({ group: { $eq: groupId } });
  return !groupEvent ? null : await eventService.getEventById(groupEvent.event);
}

/**
 * Retrieves a sub-group by its EventGroup pivot identifier within an event.
 * Resolves the pivot to the actual Group document.
 * @param {string} eventId - The event ObjectId.
 * @param {string} id - The EventGroup pivot ObjectId.
 * @returns {Promise<Document|null>} The Mongoose group document, or null if not found.
 */
async function getGroupById(eventId, id) {
  const eventGroup = await EventGroup.findOne({ _id: { $eq: id }, event: { $eq: eventId } });
  return !eventGroup ? null : await groupService.getGroupById(eventGroup.group);
}

/**
 * Creates a new sub-group within an event. All specified members must belong to
 * the event's main group. The owner is set as the authenticated user.
 * @param {string} eventId - Event ObjectId.
 * @param {Object} params
 * @param {string} params.name - Group name.
 * @param {string} params.owner - Owner ObjectId.
 * @param {string[]} [params.members] - ObjectIds of members to add.
 * @returns {Promise<{success: boolean}|{error: string}>}
 *   Possible errors: MEMBER_NOT_IN_EVENT, USER_NOT_FOUND, MEMBER_NOT_FOUND, DUPLICATE.
 */
async function createGroup(eventId, { name, owner, members }) {
  const event = await eventService.getEventById(eventId);
  const eventGroupMembers = await groupService.getGroupMembers(event.group);

  for (let member of members ?? [])
    if (!eventGroupMembers.data.some((groupMember) => groupMember._id.toString() === member))
      return { error: 'MEMBER_NOT_IN_EVENT' };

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

/**
 * Deletes a sub-group from an event. Removes the EventGroup pivot entry first,
 * then delegates to groupService.deleteGroup. Rolls back the pivot if deletion fails.
 * @param {string} eventId - Event ObjectId.
 * @param {string} id - Group ObjectId.
 * @param {string} senderId - ObjectId of the requesting user.
 * @returns {Promise<{success: boolean}|{error: string}>}
 *   Possible errors: GROUP_NOT_IN_EVENT, GROUP_NOT_FOUND, USER_NOT_OWNER.
 */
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

/**
 * Adds a member to an event sub-group. The user must already be a member of
 * the event's main group. Only the sub-group owner can add members.
 * @param {string} eventId - Event ObjectId.
 * @param {string} groupId - Sub-group ObjectId.
 * @param {string} userId - ObjectId of the user to add.
 * @param {string} senderId - ObjectId of the requesting user.
 * @returns {Promise<{success: boolean}|{error: string}>}
 *   Possible errors: USER_NOT_IN_EVENT, GROUP_NOT_FOUND, USER_NOT_FOUND, USER_NOT_OWNER, DUPLICATE.
 */
async function addMemberToGroup(eventId, groupId, userId, senderId) {
  const event = await eventService.getEventById(eventId);
  const eventGroupMembers = await groupService.getGroupMembers(event.group);

  if (!eventGroupMembers.data.some((groupMember) => groupMember._id.toString() === userId))
    return { error: 'USER_NOT_IN_EVENT' };

  const result = await groupService.addMemberToGroup(groupId, userId, senderId);
  if (result?.error) return { error: result?.error };

  return { success: true };
}

module.exports = {
  getAllGroupOfEvent: getAllEventGroupOfEvent,
  getEventOfGroup,
  getGroupById,
  createGroup,
  deleteGroup,
  addMemberToGroup,
};
