import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AIConversation, CulturalItem, Festival, QuizAttempt, State, User } from '../models/index.js';
import { optionalAuth, requireAdmin } from '../middleware/auth.js';

export const adminRouter = Router();
adminRouter.use(optionalAuth, requireAdmin);

function fail(res, status, message) {
  return res.status(status).json({ success: false, error: message });
}
function requireDatabase(res) {
  if (mongoose.connection.readyState !== 1) {
    fail(res, 503, 'MongoDB is not configured or connected.');
    return false;
  }
  return true;
}

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const [users, states, festivals, culturalItems, conversations, quizAttempts] = await Promise.all([
      User.countDocuments(), State.countDocuments(), Festival.countDocuments(), CulturalItem.countDocuments(),
      AIConversation.countDocuments(), QuizAttempt.countDocuments()
    ]);
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5).select('name email role createdAt').lean();
    const recentAttempts = await QuizAttempt.find().sort({ createdAt: -1 }).limit(5).select('topic difficulty score total createdAt').lean();
    res.json({ success: true, data: { users, states, festivals, culturalItems, conversations, quizAttempts, recentUsers, recentAttempts } });
  } catch (error) { next(error); }
});

adminRouter.get('/users', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const search = String(req.query.search || '').trim();
    const filter = search ? { $or: [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }] } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).select('_id name email role createdAt updatedAt').lean();
    res.json({ success: true, users });
  } catch (error) { next(error); }
});

adminRouter.patch('/users/:id/role', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const input = z.object({ role: z.enum(['user', 'admin']) }).parse(req.body);
    if (req.params.id === String(req.user._id) && input.role !== 'admin') return fail(res, 400, 'The current administrator account cannot demote itself.');
    const user = await User.findByIdAndUpdate(req.params.id, { role: input.role }, { new: true }).select('name email role').lean();
    if (!user) return fail(res, 404, 'User not found.');
    res.json({ success: true, user });
  } catch (error) {
    if (error?.name === 'ZodError') return fail(res, 400, 'Invalid role.');
    next(error);
  }
});

adminRouter.delete('/users/:id', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    if (req.params.id === String(req.user._id)) return fail(res, 400, 'The current administrator account cannot be deleted.');
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return fail(res, 404, 'User not found.');
    res.json({ success: true });
  } catch (error) { next(error); }
});

adminRouter.get('/festivals', async (_req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const festivals = await Festival.find().sort({ name: 1 }).lean();
    res.json({ success: true, festivals });
  } catch (error) { next(error); }
});

const festivalSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  category: z.string().trim().min(2).max(80).optional().default('Festival'),
  summary: z.string().trim().max(1000).optional().default(''),
  significance: z.string().trim().max(1000).optional().default(''),
  states: z.array(z.string().trim().min(1)).optional().default([]),
  regions: z.array(z.string().trim().min(1)).optional().default([]),
  tags: z.array(z.string().trim().min(1)).optional().default([])
});

adminRouter.post('/festivals', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const input = festivalSchema.parse(req.body);
    if (await Festival.exists({ slug: input.slug })) return fail(res, 409, 'A festival with this slug already exists.');
    const festival = await Festival.create(input);
    res.status(201).json({ success: true, festival });
  } catch (error) {
    if (error?.name === 'ZodError') return fail(res, 400, 'Enter a valid festival name and slug.');
    next(error);
  }
});

adminRouter.put('/festivals/:id', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const input = festivalSchema.parse(req.body);
    const festival = await Festival.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true });
    if (!festival) return fail(res, 404, 'Festival not found.');
    res.json({ success: true, festival });
  } catch (error) {
    if (error?.name === 'ZodError') return fail(res, 400, 'Enter a valid festival name and slug.');
    next(error);
  }
});

adminRouter.delete('/festivals/:id', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const deleted = await Festival.findByIdAndDelete(req.params.id);
    if (!deleted) return fail(res, 404, 'Festival not found.');
    res.json({ success: true });
  } catch (error) { next(error); }
});

const culturalSchema = z.object({
  name: z.string().trim().min(2).max(120),
  type: z.string().trim().min(2).max(80),
  category: z.string().trim().max(80).optional().default(''),
  summary: z.string().trim().max(1500).optional().default(''),
  regions: z.array(z.string().trim().min(1)).optional().default([]),
  sources: z.array(z.string().trim().min(1)).optional().default([]),
  verified: z.boolean().optional().default(false)
});
adminRouter.get('/content', async (_req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const [states, items] = await Promise.all([State.find().sort({ name: 1 }).lean(), CulturalItem.find().sort({ name: 1 }).lean()]);
    res.json({ success: true, states, items });
  } catch (error) { next(error); }
});
adminRouter.post('/content', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const input = culturalSchema.parse(req.body);
    const item = await CulturalItem.create(input);
    res.status(201).json({ success: true, item });
  } catch (error) {
    if (error?.name === 'ZodError') return fail(res, 400, 'Enter a valid cultural item.');
    next(error);
  }
});
adminRouter.put('/content/:id', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const input = culturalSchema.parse(req.body);
    const item = await CulturalItem.findByIdAndUpdate(req.params.id, input, { new: true, runValidators: true });
    if (!item) return fail(res, 404, 'Cultural item not found.');
    res.json({ success: true, item });
  } catch (error) {
    if (error?.name === 'ZodError') return fail(res, 400, 'Enter a valid cultural item.');
    next(error);
  }
});
adminRouter.delete('/content/:id', async (req, res, next) => {
  try {
    if (!requireDatabase(res)) return;
    const deleted = await CulturalItem.findByIdAndDelete(req.params.id);
    if (!deleted) return fail(res, 404, 'Cultural item not found.');
    res.json({ success: true });
  } catch (error) { next(error); }
});
