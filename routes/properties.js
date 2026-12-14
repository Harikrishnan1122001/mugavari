// const express = require('express');
// const Property = require('../models/Property');
// const auth = require('../middleware/auth');

// const { del } = require('@vercel/blob');

// const router = express.Router();

// // Best-effort removal of files from Vercel Blob (ignored if token missing or URL is not a blob)
// async function removeBlobs(urls = []) {
//   const blobUrls = urls.filter((u) => typeof u === 'string' && u.includes('blob.vercel-storage.com'));
//   if (!blobUrls.length || !process.env.BLOB_READ_WRITE_TOKEN) return;
//   try {
//     await del(blobUrls);
//   } catch (err) {
//     console.error('Blob delete failed:', err.message);
//   }
// }

// const wordCount = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length;
// const isUrlArray = (a) => Array.isArray(a) && a.every((u) => typeof u === 'string');

// // Validate the media + description rules shared by create and update
// function validate({ description, images, videos }) {
//   if (description !== undefined && wordCount(description) > 1000) {
//     return 'Description cannot exceed 1000 words';
//   }
//   if (images !== undefined) {
//     if (!isUrlArray(images)) return 'images must be an array of URLs';
//     if (images.length > 10) return 'A maximum of 10 images is allowed';
//   }
//   if (videos !== undefined) {
//     if (!isUrlArray(videos)) return 'videos must be an array of URLs';
//     if (videos.length > 3) return 'A maximum of 3 videos is allowed';
//   }
//   return null;
// }

// // ---------- PUBLIC ----------

// // GET /api/properties?type=&search=&sold=
// router.get('/', async (req, res) => {
//   try {
//     const { type, search, sold } = req.query;
//     const q = {};
//     if (type && type !== 'Any') q.propertyType = type;
//     if (sold === 'true') q.soldOut = true;
//     if (sold === 'false') q.soldOut = false;
//     if (search) {
//       const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
//       q.$or = [{ title: new RegExp(safe, 'i') }, { location: new RegExp(safe, 'i') }];
//     }
//     const list = await Property.find(q).sort({ createdAt: -1 });
//     res.json(list);
//   } catch (err) {
//     res.status(500).json({ message: err.message });
//   }
// });

// // GET /api/properties/:id
// router.get('/:id', async (req, res) => {
//   try {
//     const p = await Property.findById(req.params.id);
//     if (!p) return res.status(404).json({ message: 'Property not found' });
//     res.json(p);
//   } catch (err) {
//     res.status(400).json({ message: 'Invalid property id' });
//   }
// });

// // ---------- ADMIN (JSON bodies; media are Vercel Blob URLs) ----------

// // POST /api/properties
// router.post('/', auth, async (req, res) => {
//   try {
//     const { title, description, price, location, propertyType, soldOut, images = [], videos = [] } = req.body;
//     const problem = validate({ description, images, videos });
//     if (problem) return res.status(400).json({ message: problem });

//     const property = await Property.create({
//       title,
//       description,
//       price: Number(price),
//       location,
//       propertyType,
//       soldOut: soldOut === true || soldOut === 'true',
//       images,
//       videos,
//     });
//     res.status(201).json(property);
//   } catch (err) {
//     res.status(400).json({ message: err.message });
//   }
// });

// // PUT /api/properties/:id
// router.put('/:id', auth, async (req, res) => {
//   try {
//     const property = await Property.findById(req.params.id);
//     if (!property) return res.status(404).json({ message: 'Property not found' });

//     const { title, description, price, location, propertyType, soldOut, images, videos } = req.body;
//     const problem = validate({ description, images, videos });
//     if (problem) return res.status(400).json({ message: problem });

//     if (title !== undefined) property.title = title;
//     if (description !== undefined) property.description = description;
//     if (price !== undefined) property.price = Number(price);
//     if (location !== undefined) property.location = location;
//     if (propertyType !== undefined) property.propertyType = propertyType;
//     if (soldOut !== undefined) property.soldOut = soldOut === true || soldOut === 'true';
//     const removed = [];
//     if (images !== undefined) {
//       removed.push(...property.images.filter((u) => !images.includes(u)));
//       property.images = images;
//     }
//     if (videos !== undefined) {
//       removed.push(...property.videos.filter((u) => !videos.includes(u)));
//       property.videos = videos;
//     }

//     await property.save();
//     await removeBlobs(removed);
//     res.json(property);
//   } catch (err) {
//     res.status(400).json({ message: err.message });
//   }
// });

// // PATCH /api/properties/:id/sold  (toggle)
// router.patch('/:id/sold', auth, async (req, res) => {
//   try {
//     const property = await Property.findById(req.params.id);
//     if (!property) return res.status(404).json({ message: 'Property not found' });
//     property.soldOut = !property.soldOut;
//     await property.save();
//     res.json(property);
//   } catch (err) {
//     res.status(400).json({ message: err.message });
//   }
// });

// // DELETE /api/properties/:id
// router.delete('/:id', auth, async (req, res) => {
//   try {
//     const property = await Property.findByIdAndDelete(req.params.id);
//     if (!property) return res.status(404).json({ message: 'Property not found' });
//     await removeBlobs([...property.images, ...property.videos]);
//     res.json({ message: 'Property deleted' });
//   } catch (err) {
//     res.status(400).json({ message: err.message });
//   }
// });

// module.exports = router;
const express = require('express');
const Property = require('../models/Property');
const auth = require('../middleware/auth');

const cloudinary = require('../cloudinary');

const router = express.Router();

// Best-effort removal of our own files from Cloudinary (other URLs are ignored)
async function removeMedia(urls = []) {
  const { cloud_name } = cloudinary.config();
  for (const url of urls) {
    const m = String(url).match(/res\.cloudinary\.com\/([^/]+)\/(image|video)\/upload\/(?:v\d+\/)?(mugavari\/[^.?]+)/);
    if (!m || m[1] !== cloud_name) continue;
    try {
      await cloudinary.uploader.destroy(m[3], { resource_type: m[2], invalidate: true });
    } catch (err) {
      console.error('Cloudinary delete failed:', err.message);
    }
  }
}

const wordCount = (s) => (s || '').trim().split(/\s+/).filter(Boolean).length;
const isUrlArray = (a) => Array.isArray(a) && a.every((u) => typeof u === 'string');

// Validate the media + description rules shared by create and update
function validate({ description, images, videos }) {
  if (description !== undefined && wordCount(description) > 1000) {
    return 'Description cannot exceed 1000 words';
  }
  if (images !== undefined) {
    if (!isUrlArray(images)) return 'images must be an array of URLs';
    if (images.length > 10) return 'A maximum of 10 images is allowed';
  }
  if (videos !== undefined) {
    if (!isUrlArray(videos)) return 'videos must be an array of URLs';
    if (videos.length > 3) return 'A maximum of 3 videos is allowed';
  }
  return null;
}

// ---------- PUBLIC ----------

// GET /api/properties?type=&search=&sold=
router.get('/', async (req, res) => {
  try {
    const { type, search, sold } = req.query;
    const q = {};
    if (type && type !== 'Any') q.propertyType = type;
    if (sold === 'true') q.soldOut = true;
    if (sold === 'false') q.soldOut = false;
    if (search) {
      const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      q.$or = [{ title: new RegExp(safe, 'i') }, { location: new RegExp(safe, 'i') }];
    }
    const list = await Property.find(q).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/properties/:id
router.get('/:id', async (req, res) => {
  try {
    const p = await Property.findById(req.params.id);
    if (!p) return res.status(404).json({ message: 'Property not found' });
    res.json(p);
  } catch (err) {
    res.status(400).json({ message: 'Invalid property id' });
  }
});

// ---------- ADMIN (JSON bodies; media are Cloudinary URLs) ----------

// POST /api/properties
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, price, location, propertyType, soldOut, images = [], videos = [] } = req.body;
    const problem = validate({ description, images, videos });
    if (problem) return res.status(400).json({ message: problem });

    const property = await Property.create({
      title,
      description,
      price: Number(price),
      location,
      propertyType,
      soldOut: soldOut === true || soldOut === 'true',
      images,
      videos,
    });
    res.status(201).json(property);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/properties/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });

    const { title, description, price, location, propertyType, soldOut, images, videos } = req.body;
    const problem = validate({ description, images, videos });
    if (problem) return res.status(400).json({ message: problem });

    if (title !== undefined) property.title = title;
    if (description !== undefined) property.description = description;
    if (price !== undefined) property.price = Number(price);
    if (location !== undefined) property.location = location;
    if (propertyType !== undefined) property.propertyType = propertyType;
    if (soldOut !== undefined) property.soldOut = soldOut === true || soldOut === 'true';
    const removed = [];
    if (images !== undefined) {
      removed.push(...property.images.filter((u) => !images.includes(u)));
      property.images = images;
    }
    if (videos !== undefined) {
      removed.push(...property.videos.filter((u) => !videos.includes(u)));
      property.videos = videos;
    }

    await property.save();
    await removeMedia(removed);
    res.json(property);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/properties/:id/sold  (toggle)
router.patch('/:id/sold', auth, async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    property.soldOut = !property.soldOut;
    await property.save();
    res.json(property);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/properties/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    await removeMedia([...property.images, ...property.videos]);
    res.json({ message: 'Property deleted' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
