import { Router } from 'express';
import mongoose from 'mongoose';
import { Festival, State, Food, Dance, CulturalItem } from '../models/index.js';
import { festivalRecords } from '../../src/festivals/festivalData.js';

export const publicContentRouter = Router();
const toFestival = (item) => ({ ...item, id: item.slug || String(item._id), shortDescription: item.summary || item.shortDescription || '', images: item.images || [] });
const filterLocal = (rows, query = {}) => rows.filter((item) => {
  if (query.state && !(item.states || item.regions || []).includes(query.state)) return false;
  if (query.year && !(item.dates || []).some((date) => Number(date.year) === Number(query.year))) return false;
  if (query.q && ![item.name,item.category,item.summary,...(item.states||[]),...(item.tags||[])].join(' ').toLowerCase().includes(String(query.q).toLowerCase())) return false;
  return true;
});
const getFestivalRows = async () => {
  if (mongoose.connection.readyState !== 1) return festivalRecords;
  const rows = await Festival.find().lean();
  return rows.length ? rows.map(toFestival) : festivalRecords;
};

publicContentRouter.get('/festivals', async (req, res, next) => {
  try {
    const rows = await getFestivalRows();
    res.json({ success: true, festivals: filterLocal(rows, { year:req.query.year, state:req.query.state, q:req.query.q }) });
  } catch (error) { next(error); }
});
publicContentRouter.get('/festivals/date/:date', async (req, res, next) => {
  try {
    const rows = await getFestivalRows();
    const date = req.params.date;
    res.json({ success: true, festivals: rows.filter((item) => (!req.query.state || (item.states||item.regions||[]).includes(req.query.state)) && (item.dates||[]).some((d) => d.startDate <= date && d.endDate >= date)).map(toFestival) });
  } catch (error) { next(error); }
});
publicContentRouter.get('/festivals/upcoming', async (req, res, next) => {
  try {
    const rows = await getFestivalRows();
    const fromDate = String(req.query.fromDate || new Date().toISOString().slice(0,10));
    const limit = Math.max(1, Math.min(50, Number(req.query.limit)||5));
    const upcoming = rows.flatMap((festival) => (festival.dates||[]).filter((date) => date.endDate >= fromDate && (!req.query.state || (festival.states||festival.regions||[]).includes(req.query.state))).map((occurrence) => ({ festival:toFestival(festival), occurrence }))).sort((a,b)=>a.occurrence.startDate.localeCompare(b.occurrence.startDate)).slice(0,limit);
    res.json({ success:true, upcoming });
  } catch (error) { next(error); }
});
publicContentRouter.get('/festivals/:id', async (req, res, next) => {
  try {
    const rows = await getFestivalRows();
    const item = rows.find((festival) => String(festival.slug || festival.id || festival._id) === req.params.id);
    if (!item) return res.status(404).json({ success:false, error:'Festival not found.' });
    res.json({ success:true, festival:toFestival(item) });
  } catch (error) { next(error); }
});

const models = { states:State, food:Food, dances:Dance, culture:CulturalItem };
publicContentRouter.get('/content/:type', async (req, res, next) => {
  try {
    const Model = models[req.params.type];
    if (!Model) return res.status(404).json({ success:false, error:'Unknown content section.' });
    const items = mongoose.connection.readyState === 1 ? await Model.find().sort({ name:1 }).lean() : [];
    res.json({ success:true, items });
  } catch (error) { next(error); }
});
