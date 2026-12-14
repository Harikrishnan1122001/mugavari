const router = require('express').Router();
const { isValidObjectId } = require('mongoose');
const Lead = require('../models/Lead');
const auth = require('../middleware/auth');
const limit = require('../middleware/limit');

const wrap = (fn) => (req, res) => fn(req, res).catch((e) => res.status(400).json({ message: e.message }));

// Public: submit an enquiry
router.post('/', limit(5, 10), wrap(async (req, res) => {
  const { name, phone, message, property, website } = req.body;
  if (website) return res.status(201).json({ ok: true }); // honeypot: bots fill this
  await Lead.create({ name, phone, message, property: isValidObjectId(property) ? property : undefined });
  res.status(201).json({ ok: true });
}));

router.get('/', auth, wrap(async (req, res) => {
  res.json(await Lead.find().populate('property', 'title').sort({ createdAt: -1 }).limit(1000));
}));

router.patch('/:id', auth, wrap(async (req, res) => {
  const data = {};
  for (const k of ['status', 'note', 'followUp']) if (req.body[k] !== undefined) data[k] = req.body[k];
  const lead = await Lead.findByIdAndUpdate(req.params.id, data, { new: true, runValidators: true }).populate('property', 'title');
  if (!lead) return res.status(404).json({ message: 'Enquiry not found' });
  res.json(lead);
}));

router.delete('/:id', auth, wrap(async (req, res) => {
  await Lead.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

module.exports = router;