const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true, index: true },
    sectorId: { type: String, required: true, index: true },
    address: { type: String, default: '' },
    occupation: { type: String, default: '' },
    referredByAgentId: { type: String, required: true, index: true },
    kycVerified: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Client', clientSchema);
