const express = require('express');
const jwt = require('jsonwebtoken');
const { handleUpload } = require('@vercel/blob/client');

const router = express.Router();

// POST /api/upload/token
// The browser asks this route for a short-lived upload token, then uploads the file
// straight to Vercel Blob (so large videos are not limited by Vercel's 4.5 MB body limit).
// Only a logged-in admin can get a token: the admin JWT is sent as `clientPayload`.
router.post('/token', async (req, res) => {
  try {
    const json = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        try {
          jwt.verify(clientPayload || '', process.env.JWT_SECRET);
        } catch {
          throw new Error('Not authorized');
        }
        return {
          allowedContentTypes: ['image/*', 'video/*'],
          maximumSizeInBytes: 500 * 1024 * 1024, // 500 MB
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    res.json(json);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
