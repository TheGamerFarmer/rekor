const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const express = require('express');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { ObjectId } = require('mongodb');
const db = require('../db/db');
const createEventGroupRouter = require('../controllers/eventGroup');
const { userContext } = require('../db/plugins/audit');
const { signAccessToken } = require('../controllers/services/auth-middleware');
const { clearRevokedSessions } = require('./helpers/redis');
const Group = require('../db/models/group');
const GroupMember = require('../db/models/group_member');
const EventGroup = require('../db/models/event_group');
const Event = require('../db/models/event');
const User = require('../db/models/user');
const Message = require('../db/models/message');
const groupService = require('../controllers/services/groupService');
const messageService = require('../controllers/services/messageService');

const association = { name: 'Gières Volley-Ball' };

/**
 * Builds a minimal Express app with the event group router mounted like in production.
 * Uses mergeParams so that :eventId is accessible from the sub-router.
 */
function buildDirectApp() {
  const a = express();
  a.use(express.json());
  a.use((req, res, next) => userContext.run({}, next));
  a.use('/event/:eventId/group', createEventGroupRouter({ limit: 1000 }));
  // eslint-disable-next-line no-unused-vars
  a.use((err, req, res, ignored) => {
    res.status(err.status || 500).json({ message: err.message });
  });
  return a;
}

const UNKNOWN_ID = '000000000000000000000000';

describe('/event/:eventId/group (avec un vrai mongod)', () => {
  let mongod;
  let app;
  // Users
  let ownerId; // Entraineur, member of main group, owner of sub-group
  let memberId; // Adhérent, member of main group, NOT owner of sub-group
  let nonMemberId; // Adhérent, NOT member of main group
  // Groups & event
  let mainGroupId;
  let eventId;
  let subGroupId;
  let eventGroupPivotId;
  // Tokens
  let ownerToken;
  let memberToken;
  let nonMemberToken;
  let visiteurToken;
  const previousJwtSecret = process.env.JWT_SECRET;

  before(async () => {
    process.env.JWT_SECRET = 'event-group-test-secret-with-at-least-32-bytes';
    mongod = await MongoMemoryServer.create();
    await db.connect({ uri: mongod.getUri(), dbName: 'event-group-test' });
    await Group.ensureIndexes();
    await GroupMember.ensureIndexes();
    await EventGroup.ensureIndexes();
    await Event.ensureIndexes();
    await User.ensureIndexes();
    await Message.ensureIndexes();
    app = buildDirectApp();
  });

  after(async () => {
    await db.close();
    await mongod.stop();
    if (previousJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = previousJwtSecret;
    }
  });

  beforeEach(async () => {
    clearRevokedSessions();
    const users = db.getDb().collection('users');
    const groups = db.getDb().collection('group');
    const groupMembers = db.getDb().collection('group_member');
    const events = db.getDb().collection('event');
    const eventGroups = db.getDb().collection('event_group');
    await users.deleteMany({});
    await groups.deleteMany({});
    await groupMembers.deleteMany({});
    await events.deleteMany({});
    await eventGroups.deleteMany({});
    const messages = db.getDb().collection('message');
    await messages.deleteMany({});

    ownerId = new ObjectId('000000000000000000000001');
    memberId = new ObjectId('000000000000000000000002');
    nonMemberId = new ObjectId('000000000000000000000003');
    mainGroupId = new ObjectId('000000000000000000000010');
    eventId = new ObjectId('000000000000000000000020');
    subGroupId = new ObjectId('000000000000000000000030');
    eventGroupPivotId = new ObjectId('000000000000000000000040');

    // --- Users ---
    await users.insertMany([
      {
        _id: ownerId,
        name: 'Lovelace',
        firstName: 'Ada',
        email: 'ada@exemple.fr',
        password: 'hashed',
        role: 'Entraineur',
        pronoun: 'Elle',
      },
      {
        _id: memberId,
        name: 'Turing',
        firstName: 'Alan',
        email: 'alan@exemple.fr',
        password: 'hashed',
        role: 'Adhérent',
        pronoun: 'Il',
      },
      {
        _id: nonMemberId,
        name: 'Hopper',
        firstName: 'Grace',
        email: 'grace@exemple.fr',
        password: 'hashed',
        role: 'Adhérent',
        pronoun: 'Elle',
      },
    ]);

    // --- Main group of the event (owner + member belong to it) ---
    await groups.insertOne({ _id: mainGroupId, name: 'Groupe principal', owner: ownerId });
    await groupMembers.insertMany([
      { group: mainGroupId, user: ownerId },
      { group: mainGroupId, user: memberId },
    ]);

    // --- Event linked to the main group ---
    await events.insertOne({
      _id: eventId,
      name: 'Entraînement',
      date: new Date('2026-01-15'),
      duration: 90,
      place: 'Gymnase',
      type: 'Entrainement',
      description: 'Un entraînement',
      group: mainGroupId,
    });

    // --- A sub-group of the event (owned by ownerId, ownerId is a member) ---
    await groups.insertOne({ _id: subGroupId, name: 'Sous-groupe A', owner: ownerId });
    await groupMembers.insertOne({ group: subGroupId, user: ownerId });
    await eventGroups.insertOne({ _id: eventGroupPivotId, event: eventId, group: subGroupId });

    // --- Tokens ---
    ownerToken = signAccessToken({ _id: ownerId, role: 'Entraineur' }, association);
    memberToken = signAccessToken({ _id: memberId, role: 'Adhérent' }, association);
    nonMemberToken = signAccessToken({ _id: nonMemberId, role: 'Adhérent' }, association);
    visiteurToken = signAccessToken({ _id: ownerId, role: 'Visiteur' }, association);
  });

  /** Helper to build a URL under the event. */
  const url = (path = '') => `/event/${eventId}/group${path}`;

  // ── verifyEvent middleware ───────────────────────────────────────────────────

  it('returns 400 when eventId is not a valid ObjectId', async () => {
    const res = await request(app)
      .get('/event/pas-un-id/group')
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Event invalide');
  });

  it('returns 404 when event does not exist', async () => {
    const res = await request(app)
      .get(`/event/${UNKNOWN_ID}/group`)
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Évènement introuvable');
  });

  it('returns 403 when user is not a member of the event main group', async () => {
    const res = await request(app).get(url()).set('Authorization', `Bearer ${nonMemberToken}`);

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.body.message, "Vous n'appartenez pas à ce groupe");
  });

  it('returns 401 without authentication', async () => {
    const res = await request(app).get(url());

    assert.strictEqual(res.status, 401);
  });

  // ── GET /event/:eventId/group ───────────────────────────────────────────────

  it('GET / lists all sub-groups of the event', async () => {
    const res = await request(app).get(url()).set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.strictEqual(res.body.length, 1);
    assert.strictEqual(res.body[0].id, subGroupId.toString());
    assert.strictEqual(res.body[0].name, 'Sous-groupe A');
    assert.strictEqual(res.body[0].owner, ownerId.toString());
  });

  it('GET / returns empty array when no sub-groups exist', async () => {
    await db.getDb().collection('event_group').deleteMany({});

    const res = await request(app).get(url()).set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual(res.body, []);
  });

  // ── GET /event/:eventId/group/:id ───────────────────────────────────────────
  // Note: :id is the EventGroup pivot's _id (the service queries EventGroup by _id).

  it('GET /:id returns sub-group details', async () => {
    const res = await request(app)
      .get(url(`/${eventGroupPivotId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.id, subGroupId.toString());
    assert.strictEqual(res.body.name, 'Sous-groupe A');
    assert.strictEqual(res.body.owner, ownerId.toString());
  });

  it('GET /:id returns 404 for unknown sub-group', async () => {
    const res = await request(app)
      .get(url(`/${UNKNOWN_ID}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Groupe introuvable dans l\u2019évènement');
  });

  it('GET /:id returns 400 for malformed id', async () => {
    const res = await request(app)
      .get(url('/pas-un-id'))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  // ── POST /event/:eventId/group ──────────────────────────────────────────────

  it('POST / creates a sub-group and returns 201', async () => {
    const res = await request(app)
      .post(url())
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Nouveau sous-groupe' });

    assert.strictEqual(res.status, 201);

    const created = await db.getDb().collection('group').findOne({ name: 'Nouveau sous-groupe' });
    assert.ok(created);
    const pivot = await db.getDb().collection('event_group').findOne({ group: created._id });
    assert.ok(pivot);
  });

  it('POST / creates a sub-group with members and returns 201', async () => {
    const res = await request(app)
      .post(url())
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Avec membres', members: [memberId.toString()] });

    assert.strictEqual(res.status, 201);

    const created = await db.getDb().collection('group').findOne({ name: 'Avec membres' });
    assert.ok(created);
    const membership = await db
      .getDb()
      .collection('group_member')
      .findOne({ group: created._id, user: memberId });
    assert.ok(membership);
  });

  it('POST / returns 400 when name is missing', async () => {
    const res = await request(app)
      .post(url())
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({});

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Nom invalide');
  });

  it('POST / returns 400 when a member id is malformed', async () => {
    const res = await request(app)
      .post(url())
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Test', members: ['pas-un-id'] });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant de membre invalide : pas-un-id');
  });

  it('POST / returns 403 when a member is not in the event', async () => {
    const res = await request(app)
      .post(url())
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Test', members: [nonMemberId.toString()] });

    assert.strictEqual(res.status, 403);
    assert.strictEqual(
      res.body.message,
      "Un ou plusieurs membres n'appartiennent pas à l'évènement",
    );
  });

  it('POST / returns 403 for a Visiteur role', async () => {
    const res = await request(app)
      .post(url())
      .set('Authorization', `Bearer ${visiteurToken}`)
      .send({ name: 'Test' });

    assert.strictEqual(res.status, 403);
  });

  it('POST / returns 409 when EventGroup.create throws a duplicate key error', async () => {
    const original = EventGroup.create.bind(EventGroup);
    EventGroup.create = async () => {
      const err = new Error('duplicate key');
      err.code = 11000;
      throw err;
    };

    try {
      const res = await request(app)
        .post(url())
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Duplicate test' });

      assert.strictEqual(res.status, 409);
      assert.strictEqual(res.body.message, 'Ce groupe existe déjà');
    } finally {
      EventGroup.create = original;
    }
  });

  it('POST / returns 500 when EventGroup.create throws an unexpected error', async () => {
    const original = EventGroup.create.bind(EventGroup);
    EventGroup.create = async () => {
      const err = new Error('unexpected db error');
      err.code = 99999;
      throw err;
    };

    try {
      const res = await request(app)
        .post(url())
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Error test' });

      assert.strictEqual(res.status, 500);
    } finally {
      EventGroup.create = original;
    }
  });

  it('POST / returns 404 when groupService.createGroup returns USER_NOT_FOUND', async () => {
    const original = groupService.createGroup;
    groupService.createGroup = async () => ({ error: 'USER_NOT_FOUND' });

    try {
      const res = await request(app)
        .post(url())
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Test' });

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.message, 'Utilisateur introuvable');
    } finally {
      groupService.createGroup = original;
    }
  });

  it('POST / returns 404 when groupService.createGroup returns MEMBER_NOT_FOUND', async () => {
    const original = groupService.createGroup;
    groupService.createGroup = async () => ({ error: 'MEMBER_NOT_FOUND' });

    try {
      const res = await request(app)
        .post(url())
        .set('Authorization', `Bearer ${ownerToken}`)
        .send({ name: 'Test', members: [memberId.toString()] });

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.message, 'Un ou plusieurs membres introuvables');
    } finally {
      groupService.createGroup = original;
    }
  });

  // ── PATCH /event/:eventId/group/:id ─────────────────────────────────────────
  // Note: :id is the Group's _id (patchGroupHandler calls groupService.updateGroup).

  it('PATCH /:id returns 400 for malformed id', async () => {
    const res = await request(app)
      .patch(url('/pas-un-id'))
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Test' });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  it('PATCH /:id returns 400 for invalid owner', async () => {
    const res = await request(app)
      .patch(url(`/${subGroupId}`))
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ owner: 'pas-un-id' });

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Propriétaire invalide');
  });

  it('PATCH /:id updates the sub-group name and returns 204', async () => {
    const res = await request(app)
      .patch(url(`/${subGroupId}`))
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Nouveau nom' });

    assert.strictEqual(res.status, 204);
    const updated = await db.getDb().collection('group').findOne({ _id: subGroupId });
    assert.strictEqual(updated.name, 'Nouveau nom');
  });

  it('PATCH /:id returns 403 when user is not the sub-group owner', async () => {
    const res = await request(app)
      .patch(url(`/${subGroupId}`))
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ name: 'Piraté' });

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.body.message, "Vous n'êtes pas propriétaire de ce groupe");
  });

  it('PATCH /:id returns 404 when sub-group does not exist', async () => {
    const res = await request(app)
      .patch(url(`/${UNKNOWN_ID}`))
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Test' });

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Groupe introuvable');
  });

  // ── DELETE /event/:eventId/group/:id ────────────────────────────────────────
  // Note: :id is the Group's _id (deleteGroup queries EventGroup by { event, group: id }).

  it('DELETE /:id deletes the sub-group and returns 204', async () => {
    const res = await request(app)
      .delete(url(`/${subGroupId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 204);

    const pivot = await db.getDb().collection('event_group').findOne({ group: subGroupId });
    assert.strictEqual(pivot, null);
    const group = await db.getDb().collection('group').findOne({ _id: subGroupId });
    assert.strictEqual(group, null);
  });

  it('DELETE /:id returns 403 when user is not the sub-group owner', async () => {
    const res = await request(app)
      .delete(url(`/${subGroupId}`))
      .set('Authorization', `Bearer ${memberToken}`);

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.body.message, "Vous n'êtes pas propriétaire de ce groupe");

    // Pivot should be rolled back
    const pivot = await db.getDb().collection('event_group').findOne({ group: subGroupId });
    assert.ok(pivot);
  });

  it('DELETE /:id returns 404 when sub-group is not in the event', async () => {
    const otherGroupId = new ObjectId('000000000000000000000099');
    await db
      .getDb()
      .collection('group')
      .insertOne({ _id: otherGroupId, name: 'Autre', owner: ownerId });

    const res = await request(app)
      .delete(url(`/${otherGroupId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, "Ce groupe n'appartient pas à cet évènement");
  });

  it('DELETE /:id returns 400 for malformed id', async () => {
    const res = await request(app)
      .delete(url('/pas-un-id'))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  it('DELETE /:id returns 404 when the group document no longer exists', async () => {
    const orphanGroupId = new ObjectId('000000000000000000000055');
    await db.getDb().collection('event_group').insertOne({ event: eventId, group: orphanGroupId });

    const res = await request(app)
      .delete(url(`/${orphanGroupId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Groupe introuvable');
  });

  it('DELETE /:id deletes sub-group and cleans up its messages', async () => {
    await db.getDb().collection('message').insertOne({
      group: subGroupId,
      body: 'Message de test',
      created_by: ownerId,
      created_at: new Date(),
    });

    const msgBefore = await db.getDb().collection('message').findOne({ group: subGroupId });
    assert.ok(msgBefore);

    const res = await request(app)
      .delete(url(`/${subGroupId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 204);

    const msg = await db.getDb().collection('message').findOne({ group: subGroupId });
    assert.strictEqual(msg, null);
    const group = await db.getDb().collection('group').findOne({ _id: subGroupId });
    assert.strictEqual(group, null);
  });

  it('DELETE /:id still succeeds when deleteAllMessagesOfGroup is stubbed during sub-group cleanup', async () => {
    await db.getDb().collection('message').insertOne({
      group: subGroupId,
      body: 'Msg test',
      created_by: ownerId,
      created_at: new Date(),
    });

    const original = messageService.deleteAllMessagesOfGroup;
    messageService.deleteAllMessagesOfGroup = async () => {};

    try {
      const res = await request(app)
        .delete(url(`/${subGroupId}`))
        .set('Authorization', `Bearer ${ownerToken}`);

      // Error is not matched by controller → falls through to 204
      assert.strictEqual(res.status, 204);
    } finally {
      messageService.deleteAllMessagesOfGroup = original;
    }
  });

  it('DELETE /:id returns 403 for a Visiteur role', async () => {
    const res = await request(app)
      .delete(url(`/${subGroupId}`))
      .set('Authorization', `Bearer ${visiteurToken}`);

    assert.strictEqual(res.status, 403);
  });

  // ── GET /event/:eventId/group/:id/members ───────────────────────────────────
  // Note: :id is the Group's _id (getMembersHandler calls groupService.getGroupMembers).

  it('GET /:id/members lists members of the sub-group', async () => {
    const res = await request(app)
      .get(url(`/${subGroupId}/members`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(res.body));
    assert.strictEqual(res.body.length, 1);
    assert.strictEqual(res.body[0].id, ownerId.toString());
  });

  it('GET /:id/members returns 400 for malformed id', async () => {
    const res = await request(app)
      .get(url('/pas-un-id/members'))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  it('GET /:id/members returns 404 when sub-group does not exist', async () => {
    const res = await request(app)
      .get(url(`/${UNKNOWN_ID}/members`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Groupe introuvable');
  });

  // ── POST /event/:eventId/group/:id/members/:userId ──────────────────────────
  // Note: :id is the Group's _id (addUserToGroup delegates to groupService).

  it('POST /:id/members/:userId adds a member and returns 201', async () => {
    const res = await request(app)
      .post(url(`/${subGroupId}/members/${memberId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 201);
    const membership = await db
      .getDb()
      .collection('group_member')
      .findOne({ group: subGroupId, user: memberId });
    assert.ok(membership);
  });

  it('POST /:id/members/:userId returns 403 when user is not in the event', async () => {
    const res = await request(app)
      .post(url(`/${subGroupId}/members/${nonMemberId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.body.message, "L'utilisateur n'appartient pas à l'évènement");
  });

  it('POST /:id/members/:userId returns 403 when sender is not the sub-group owner', async () => {
    const res = await request(app)
      .post(url(`/${subGroupId}/members/${memberId}`))
      .set('Authorization', `Bearer ${memberToken}`);

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.body.message, "Vous n'êtes pas propriétaire de ce groupe");
  });

  it('POST /:id/members/:userId returns 409 when user is already a member', async () => {
    const res = await request(app)
      .post(url(`/${subGroupId}/members/${ownerId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 409);
    assert.strictEqual(res.body.message, 'Cet utilisateur est déjà dans ce groupe');
  });

  it('POST /:id/members/:userId returns 404 when sub-group does not exist', async () => {
    const res = await request(app)
      .post(url(`/${UNKNOWN_ID}/members/${memberId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Groupe introuvable');
  });

  it('POST /:id/members/:userId returns 404 when groupService.addUserToGroup returns USER_NOT_FOUND', async () => {
    const original = groupService.addUserToGroup;
    groupService.addUserToGroup = async () => ({ error: 'USER_NOT_FOUND' });

    try {
      const res = await request(app)
        .post(url(`/${subGroupId}/members/${memberId}`))
        .set('Authorization', `Bearer ${ownerToken}`);

      assert.strictEqual(res.status, 404);
      assert.strictEqual(res.body.message, 'Utilisateur introuvable');
    } finally {
      groupService.addUserToGroup = original;
    }
  });

  it('POST /:id/members/:userId returns 400 for malformed group id', async () => {
    const res = await request(app)
      .post(url('/pas-un-id/members/' + memberId))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  it('POST /:id/members/:userId returns 400 for malformed user id', async () => {
    const res = await request(app)
      .post(url(`/${subGroupId}/members/pas-un-id`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, "Identifiant d'utilisateur invalide");
  });

  it('POST /:id/members/:userId returns 403 for a Visiteur role', async () => {
    const res = await request(app)
      .post(url(`/${subGroupId}/members/${memberId}`))
      .set('Authorization', `Bearer ${visiteurToken}`);

    assert.strictEqual(res.status, 403);
  });

  // ── DELETE /event/:eventId/group/:id/members/:userId ────────────────────────
  // Note: :id is the Group's _id (deleteMembersHandler calls groupService.removeUserFromGroup).

  it('DELETE /:id/members/:userId removes a member and returns 204', async () => {
    // Add memberId to sub-group first
    await db.getDb().collection('group_member').insertOne({ group: subGroupId, user: memberId });

    const res = await request(app)
      .delete(url(`/${subGroupId}/members/${memberId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 204);
    const membership = await db
      .getDb()
      .collection('group_member')
      .findOne({ group: subGroupId, user: memberId });
    assert.strictEqual(membership, null);
  });

  it('DELETE /:id/members/:userId allows a member to remove themselves', async () => {
    await db.getDb().collection('group_member').insertOne({ group: subGroupId, user: memberId });

    const res = await request(app)
      .delete(url(`/${subGroupId}/members/${memberId}`))
      .set('Authorization', `Bearer ${memberToken}`);

    assert.strictEqual(res.status, 204);
    const membership = await db
      .getDb()
      .collection('group_member')
      .findOne({ group: subGroupId, user: memberId });
    assert.strictEqual(membership, null);
  });

  it('DELETE /:id/members/:userId returns 404 when user is not in the sub-group', async () => {
    const res = await request(app)
      .delete(url(`/${subGroupId}/members/${memberId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(
      res.body.message,
      "L'utilisateur est introuvable dans le groupe introuvable",
    );
  });

  it('DELETE /:id/members/:userId returns 403 when not owner and not self', async () => {
    // Add memberId and a thirdId to sub-group
    await db.getDb().collection('group_member').insertOne({ group: subGroupId, user: memberId });
    const thirdId = new ObjectId('000000000000000000000077');
    await db.getDb().collection('users').insertOne({
      _id: thirdId,
      name: 'Third',
      firstName: 'User',
      email: 'third@exemple.fr',
      password: 'hashed',
      role: 'Adhérent',
      pronoun: 'Il',
    });
    await db
      .getDb()
      .collection('group_member')
      .insertMany([
        { group: mainGroupId, user: thirdId },
        { group: subGroupId, user: thirdId },
      ]);

    // memberId tries to remove thirdId — not owner, not self
    const res = await request(app)
      .delete(url(`/${subGroupId}/members/${thirdId}`))
      .set('Authorization', `Bearer ${memberToken}`);

    assert.strictEqual(res.status, 403);
    assert.strictEqual(res.body.message, "Vous n'êtes pas propriétaire de ce groupe");
  });

  it('DELETE /:id/members/:userId returns 404 when sub-group does not exist', async () => {
    const res = await request(app)
      .delete(url(`/${UNKNOWN_ID}/members/${memberId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Groupe introuvable');
  });

  it('DELETE /:id/members/:userId returns 404 when user does not exist', async () => {
    const res = await request(app)
      .delete(url(`/${subGroupId}/members/${UNKNOWN_ID}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 404);
    assert.strictEqual(res.body.message, 'Utilisateur introuvable');
  });

  it('DELETE /:id/members/:userId returns 400 for malformed group id', async () => {
    const res = await request(app)
      .delete(url(`/pas-un-id/members/${memberId}`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, 'Identifiant invalide');
  });

  it('DELETE /:id/members/:userId returns 400 for malformed user id', async () => {
    const res = await request(app)
      .delete(url(`/${subGroupId}/members/pas-un-id`))
      .set('Authorization', `Bearer ${ownerToken}`);

    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.message, "Identifiant d'utilisateur invalide");
  });
});
