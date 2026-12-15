const mongoose = require('mongoose');

const sectorSchema = new mongoose.Schema(
  {
    sectorId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    locality: { type: String, required: true, trim: true },
    collectionDays: [{ type: String }],
    defaultAgentId: { type: String, required: true, index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Sector', sectorSchema);
