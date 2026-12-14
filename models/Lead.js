const mongoose = require('mongoose');
const str = (max, extra) => ({ type: String, trim: true, maxlength: max, default: '', ...extra });
module.exports = mongoose.model('Lead', new mongoose.Schema({
  name: str(80, { required: true }),
  phone: str(16, { required: true, match: [/^\+?[0-9 ]{10,15}$/, 'Enter a valid phone number'] }),
  message: str(1000),
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property' },
  status: { type: String, enum: ['New', 'Contacted', 'Site Visit', 'Closed', 'Lost'], default: 'New' },
  note: str(2000),
  followUp: str(10),
}, { timestamps: true }));