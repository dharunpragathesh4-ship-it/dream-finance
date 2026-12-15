const mongoose = require('mongoose');

const agentSchema = new mongoose.Schema(
  {
    agentId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    assignedSectors: [{ type: String }],
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active', index: true },
    statusNote: { type: String, default: '' },
    lifetimeCollections: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Agent', agentSchema);
