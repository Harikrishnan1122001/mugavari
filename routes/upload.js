// const express = require('express');
// const jwt = require('jsonwebtoken');
// const { handleUpload } = require('@vercel/blob/client');

// const router = express.Router();

// // POST /api/upload/token
// // The browser asks this route for a short-lived upload token, then uploads the file
// // straight to Vercel Blob (so large videos are not limited by Vercel's 4.5 MB body limit).
// // Only a logged-in admin can get a token: the admin JWT is sent as `clientPayload`.
// router.post('/token', async (req, res) => {
//   const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
//   if (!blobToken) {
//     const message = 'BLOB_READ_WRITE_TOKEN is missing. Add it to the backend .env and restart the server.';
//     console.error('Upload token error:', message);
//     return res.status(500).json({ message });
//   }

//   try {
//     const json = await handleUpload({
//       token: blobToken,
//       body: req.body,
//       request: req,
//       onBeforeGenerateToken: async (pathname, clientPayload) => {
//         try {
//           jwt.verify(clientPayload || '', process.env.JWT_SECRET);
//         } catch {
//           throw new Error('Not authorized');
//         }
//         return {
//           allowedContentTypes: ['image/*', 'video/*'],
//           maximumSizeInBytes: 500 * 1024 * 1024, // 500 MB
//           addRandomSuffix: true,
//         };
//       },
//       onUploadCompleted: async () => {},
//     });
//     res.json(json);
//   } catch (err) {
//     // Shown in the backend terminal / Vercel logs (the browser only shows a generic message)
//     console.error('Upload token error:', err.message);
//     res.status(400).json({ message: err.message });
//   }
// });

// module.exports = router;


const express = require('express');
const cloudinary = require('../cloudinary');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/upload/signature  (admin only)
// Returns a signature so the browser can upload straight to Cloudinary.
// The API secret never leaves the server.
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
