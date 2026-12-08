const Association = require('../../db/models/association');

async function getAssociationByName(name) {
  return await Association.findOne({ name: { $eq: name } });
}

module.exports = { getAssociationByName };
