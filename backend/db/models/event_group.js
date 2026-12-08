const { Schema, model } = require('mongoose');

const eventGroupSchema = new Schema(
  {
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    group: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
  },
  { collection: 'event_group', versionKey: false },
);

eventGroupSchema.index({ event: 1, group: 1 }, { unique: true });

module.exports = model('EventGroup', eventGroupSchema);
