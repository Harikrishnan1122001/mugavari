const mongoose = require('mongoose');

const wordCount = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length;

const propertySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: {
      type: String,
      required: true,
      validate: {
        validator: (v) => wordCount(v) <= 1000,
        message: 'Description cannot exceed 1000 words',
      },
    },
    price: { type: Number, required: true, min: 0 },
    location: { type: String, trim: true, default: '' },
    propertyType: {
      type: String,
      enum: ['Plot', 'Villa', 'Apartment', 'House', 'Commercial'],
      default: 'Plot',
    },
    images: {
      type: [String],
      validate: [(arr) => arr.length <= 10, 'A maximum of 10 images is allowed'],
      default: [],
    },
    videos: {
      type: [String],
      validate: [(arr) => arr.length <= 3, 'A maximum of 3 videos is allowed'],
      default: [],
    },
    soldOut: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Property', propertySchema);
