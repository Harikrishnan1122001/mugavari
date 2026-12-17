const express = require('express');
const cloudinary = require('../cloudinary');
const auth = require('../middleware/auth');
const router = express.Router();
router.post('/signature', auth, (req, res) => {
  const { cloud_name, api_key, api_secret } = cloudinary.config();
  if (!cloud_name || !api_key || !api_secret) {
    const message = 'Cloudinary settings are missing in the backend .env';
    console.error(message);
    return res.status(500).json({ message });
  }
  const params = {
    allowed_formats: 'jpg,jpeg,png,webp,gif,mp4,mov,webm',
    folder: cloudinary.FOLDER,
    timestamp: Math.round(Date.now() / 1000),
  };
  const signature = cloudinary.utils.api_sign_request(params, api_secret);
  res.json({ cloudName: cloud_name, apiKey: api_key, params: { ...params, signature } });
});
module.exports = router;