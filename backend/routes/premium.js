import { Router } from 'express';
import { passportRouter } from '../passport/router.js';
import mongoose from 'mongoose';
import multer from 'multer';
import { z } from 'zod';
import { Membership } from '../models/index.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { hasPremiumAccess } from './membership.js';
import { PremiumMemberState, PremiumCommunityPost } from '../premium/models.js';
import { catalog, features, safety, communityCategories, getCatalogItem, featureTitle } from '../premium/catalog.js';

export const premiumRouter = Router();
const objectId = z.string().regex(/^[a-f0-9]{24}$/i);
const text = (max) => z.string().trim().min(1).max(max);
const maybeText = (max) => z.string().trim().max(max).default('');
const featureId = z.enum(features.map(x=>x.id));
const entry = z.object({experience:featureId,itemId:z.string().trim().max(100).default('')});
const profileSchema = z.object({username:z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/),bio:maybeText(500),avatar:maybeText(500).refine(v=>!v||/^https:\/\/[^\s]+$/i.test(v),'Use an HTTPS photo URL.'),interests:z.array(text(40)).max(10).default([]),visited:z.array(text(80)).max(30).default([])});
const postSchema = z.object({title:text(120),body:text(4000),category:z.enum(communityCategories),destination:maybeText(120)});
const run = (handler) => async (req,res,next) => {
  try { await handler(req,res); }
  catch(error) {
    if(error instanceof z.ZodError) return res.status(400).json({success:false,error:error.issues[0]?.message||'Please check the submitted fields.'});
    if(error.code===11000) return res.status(409).json({success:false,error:'That username or record already exists.'});
    next(error);
  }
};
const fail=(res,status,error)=>res.status(status).json({success:false,error});
const ok=(res,data={})=>res.json({success:true,...data});
const me=(req)=>String(req.user._id);
const ownOrAdmin=(req,author)=>String(author)===me(req)||req.user.role==='admin';
const stateFor=(req)=>PremiumMemberState.findOneAndUpdate({userId:req.user._id},{$setOnInsert:{userId:req.user._id}},{upsert:true,new:true,setDefaultsOnInsert:true});
const fieldProfile=(s)=>({id:String(s.userId),username:s.username||'',bio:s.bio||'',avatar:s.avatar||'',interests:s.interests||[],visited:s.visited||[]});
const postView=(p,req)=>({id:String(p._id),authorId:String(p.author),username:p.username,category:p.category,title:p.title,body:p.body,destination:p.destination,hasPhoto:Boolean(p.photoMime),createdAt:p.createdAt,updatedAt:p.updatedAt,likeCount:p.likes?.length||0,liked:p.likes?.some(v=>String(v)===me(req))||false,canEdit:ownOrAdmin(req,p.author),comments:(p.comments||[]).map(c=>({id:String(c._id),username:c.username,text:c.text,createdAt:c.createdAt,canDelete:ownOrAdmin(req,c.author)}))});
const saveKey=(experience,itemId)=>experience+':'+itemId;
const findPost=(req)=>PremiumCommunityPost.findOne({_id:objectId.parse(req.params.id),hidden:false});
const validEntry=async (input)=>{
  if(!input.itemId) return featureTitle(input.experience);
  if(input.experience==='community'){
    const id=objectId.parse(input.itemId);
    const post=await PremiumCommunityPost.findOne({_id:id,hidden:false}).select('title').lean();
    return post?.title;
  }
  return getCatalogItem(input.experience,input.itemId)?.title;
};

premiumRouter.use((_req,res,next)=>{
  res.set('Cache-Control','private, no-store');
  if(mongoose.connection.readyState!==1) return fail(res,503,'Premium data is unavailable until the database connects.');
  next();
});
premiumRouter.use(optionalAuth,requireAuth);

// Moderation is restricted to authenticated administrators, even if they do
// not hold a paid membership. Regular community operations are gated below.
const moderator=(req,res,next)=>req.user.role==='admin'?next():fail(res,403,'Administrator access required.');
premiumRouter.get('/moderation/reports',moderator,run(async(req,res)=>{
  const rows=await PremiumCommunityPost.find({'reports.0':{$exists:true}}).select('+reports +moderationReason').sort({updatedAt:-1}).limit(100).lean();
  ok(res,{posts:rows.map(p=>({...postView(p,req),hidden:p.hidden,moderationReason:p.moderationReason,reports:(p.reports||[]).map(r=>({reason:r.reason,createdAt:r.createdAt}))}))});
}));
premiumRouter.patch('/moderation/posts/:id',moderator,run(async(req,res)=>{
  const input=z.object({hidden:z.boolean(),reason:text(300)}).parse(req.body);
  const post=await PremiumCommunityPost.findByIdAndUpdate(objectId.parse(req.params.id),{$set:{hidden:input.hidden,moderationReason:input.reason}},{new:true});
  if(!post)return fail(res,404,'Post not found.');
  ok(res,{hidden:post.hidden});
}));

premiumRouter.use(async(req,res,next)=>{
  try{
    const membership=await Membership.findOne({userId:req.user._id}).lean();
    if(!hasPremiumAccess(membership))return fail(res,403,'An active Premium or Elite membership is required.');
    next();
  }catch(error){next(error);}
});

premiumRouter.use('/passport',passportRouter);
premiumRouter.get('/catalog',(_req,res)=>ok(res,{features,catalog,safety,communityCategories}));
premiumRouter.get('/state',run(async(req,res)=>{
  const s=await stateFor(req);
  const keys=s.savedKeys||[];
  const postIds=keys.filter(k=>k.startsWith('community:')).map(k=>k.split(':')[1]).filter(id=>objectId.safeParse(id).success);
  const posts=postIds.length?await PremiumCommunityPost.find({_id:{$in:postIds},hidden:false}).select('title username category').lean():[];
  const saved=keys.flatMap(k=>{const [experience,itemId]=k.split(':');const row=experience==='community'?posts.find(p=>String(p._id)===itemId):getCatalogItem(experience,itemId);
    return row?[{experience,itemId,title:row.title}]:!itemId&&featureTitle(experience)?[{experience,itemId,title:featureTitle(experience)}]:[];});
  ok(res,{saved,activity:s.activity||[],checklist:s.checklist||[],profile:fieldProfile(s)});
}));
premiumRouter.put('/saved',run(async(req,res)=>{
  const input=entry.extend({saved:z.boolean()}).parse(req.body);
  const key=saveKey(input.experience,input.itemId);
  if(input.saved&&!(await validEntry(input)))return fail(res,404,'Experience not found.');
  const state=await stateFor(req);
  if(input.saved&&state.savedKeys.length>=500&&!state.savedKeys.includes(key))return fail(res,409,'Your saved collection is full.');
  await PremiumMemberState.updateOne({userId:req.user._id},input.saved?{$addToSet:{savedKeys:key}}:{$pull:{savedKeys:key}});
  ok(res,{saved:input.saved});
}));
premiumRouter.post('/activity',run(async(req,res)=>{
  const input=entry.parse(req.body);
  const title=await validEntry(input);
  if(!title)return fail(res,404,'Experience not found.');
  const state=await stateFor(req);
  const latest=state.activity?.[0];
  if(!latest||latest.experience!==input.experience||latest.itemId!==input.itemId||Date.now()-new Date(latest.at)>60000){
    await PremiumMemberState.updateOne({userId:req.user._id},{$push:{activity:{$each:[{...input,title,at:new Date()}],$position:0,$slice:100}}});
  }
  ok(res);
}));
premiumRouter.put('/checklist',run(async(req,res)=>{
  const input=z.object({items:z.array(z.enum(safety.checklist.map(x=>x.id))).max(safety.checklist.length)}).parse(req.body);
  await stateFor(req);
  await PremiumMemberState.updateOne({userId:req.user._id},{$set:{checklist:[...new Set(input.items)]}});
  ok(res,{items:[...new Set(input.items)]});
}));

// This location lookup runs only after a user chooses to share coordinates.
premiumRouter.get('/nearby-emergency',run(async(req,res)=>{
  const input=z.object({lat:z.coerce.number().min(-90).max(90),lon:z.coerce.number().min(-180).max(180),kind:z.enum(['hospital','police'])}).parse(req.query);
  if(!Number.isFinite(input.lat)||!Number.isFinite(input.lon))return fail(res,400,'Invalid coordinates.');
  const query=`[out:json][timeout:15];(node["amenity"="${input.kind}"](around:6000,${input.lat},${input.lon});way["amenity"="${input.kind}"](around:6000,${input.lat},${input.lon});relation["amenity"="${input.kind}"](around:6000,${input.lat},${input.lon}););out center tags 45;`;
  try{
    const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','User-Agent':'IndianDiversityPremium/1.0'},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw new Error('Map provider unavailable');
    const data=await response.json();
    const results=(data.elements||[]).map(x=>({id:x.type+'-'+x.id,name:x.tags?.name||x.tags?.['name:en'],lat:x.lat??x.center?.lat,lon:x.lon??x.center?.lon})).filter(x=>x.name&&Number.isFinite(x.lat)&&Number.isFinite(x.lon))
      .map(x=>({...x,approxKm:Math.round(Math.hypot((x.lat-input.lat)*111,(x.lon-input.lon)*111*Math.cos(input.lat*Math.PI/180))*10)/10})).sort((a,b)=>a.approxKm-b.approxKm).slice(0,15);
    ok(res,{provider:'OpenStreetMap / Overpass',retrievedAt:new Date().toISOString(),results});
  }catch{return fail(res,503,'Nearby map search is temporarily unavailable. In an emergency call 112.');}
}));

premiumRouter.get('/community/profile',run(async(req,res)=>ok(res,{profile:fieldProfile(await stateFor(req))})));
premiumRouter.put('/community/profile',run(async(req,res)=>{
  const input=profileSchema.parse(req.body);
  await stateFor(req);
  const profile=await PremiumMemberState.findOneAndUpdate({userId:req.user._id},{$set:input},{new:true,runValidators:true});
  ok(res,{profile:fieldProfile(profile)});
}));
premiumRouter.get('/community/profiles/:id',run(async(req,res)=>{
  const userId=objectId.parse(req.params.id);
  const profile=await PremiumMemberState.findOne({userId,username:{$exists:true}}).lean();
  if(!profile)return fail(res,404,'Public community profile not found.');
  const posts=await PremiumCommunityPost.find({author:userId,hidden:false}).sort({createdAt:-1}).limit(30).lean();
  ok(res,{profile:fieldProfile(profile),posts:posts.map(p=>postView(p,req))});
}));
premiumRouter.get('/community/posts',run(async(req,res)=>{
  const input=z.object({category:z.enum(communityCategories).optional(),page:z.coerce.number().int().min(1).max(100).default(1)}).parse(req.query);
  const rows=await PremiumCommunityPost.find({hidden:false,...(input.category?{category:input.category}:{})}).sort({createdAt:-1}).skip((input.page-1)*15).limit(16).lean();
  ok(res,{posts:rows.slice(0,15).map(p=>postView(p,req)),hasMore:rows.length>15});
}));
premiumRouter.get('/community/posts/:id',run(async(req,res)=>{
  const row=await findPost(req).lean();
  if(!row)return fail(res,404,'Post not found.');
  ok(res,{post:postView(row,req)});
}));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:1024*1024,files:1,fields:5,fieldSize:10000}});
const photoUpload=(req,res,next)=>upload.single('photo')(req,res,error=>error?fail(res,400,'Upload one JPEG, PNG or WebP photograph up to 1 MB.'):next());
function photoMime(file){
  if(!file)return '';
  const b=file.buffer;
  if(b.length>=3&&b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return 'image/jpeg';
  if(b.length>=8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png';
  if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'image/webp';
  return '';
}
premiumRouter.post('/community/posts',photoUpload,run(async(req,res)=>{
  const input=postSchema.parse(req.body);
  const profile=await stateFor(req);
  if(!profile.username)return fail(res,400,'Create your public community profile before posting.');
  const mime=photoMime(req.file);
  if(req.file&&!mime)return fail(res,400,'Choose a valid JPEG, PNG or WebP image.');
  const post=await PremiumCommunityPost.create({...input,author:req.user._id,username:profile.username,...(mime?{photoMime:mime,photoData:req.file.buffer}:{})});
  res.status(201).json({success:true,post:postView(post,req)});
}));
premiumRouter.get('/community/posts/:id/photo',run(async(req,res)=>{
  const row=await findPost(req).select('+photoData');
  if(!row?.photoData||!row.photoMime)return fail(res,404,'Photo not found.');
  res.set('X-Content-Type-Options','nosniff');
  res.type(row.photoMime).send(Buffer.from(row.photoData));
}));
premiumRouter.patch('/community/posts/:id',run(async(req,res)=>{
  const input=postSchema.parse(req.body);
  const post=await findPost(req);
  if(!post)return fail(res,404,'Post not found.');
  if(!ownOrAdmin(req,post.author))return fail(res,403,'Only the author can edit this post.');
  Object.assign(post,input);
  await post.save();
  ok(res,{post:postView(post,req)});
}));
premiumRouter.delete('/community/posts/:id',run(async(req,res)=>{
  const post=await findPost(req);
  if(!post)return fail(res,404,'Post not found.');
  if(!ownOrAdmin(req,post.author))return fail(res,403,'Only the author can delete this post.');
  await PremiumCommunityPost.deleteOne({_id:post._id});
  ok(res);
}));
premiumRouter.put('/community/posts/:id/like',run(async(req,res)=>{
  const input=z.object({liked:z.boolean()}).parse(req.body);
  const post=await PremiumCommunityPost.findOneAndUpdate({_id:objectId.parse(req.params.id),hidden:false},input.liked?{$addToSet:{likes:req.user._id}}:{$pull:{likes:req.user._id}},{new:true});
  if(!post)return fail(res,404,'Post not found.');
  ok(res,{post:postView(post,req)});
}));
premiumRouter.post('/community/posts/:id/comments',run(async(req,res)=>{
  const input=z.object({text:text(800)}).parse(req.body);
  const profile=await stateFor(req);
  if(!profile.username)return fail(res,400,'Create your public community profile before commenting.');
  const filter={_id:objectId.parse(req.params.id),hidden:false,'comments.199':{$exists:false}};
  const post=await PremiumCommunityPost.findOneAndUpdate(filter,{$push:{comments:{author:req.user._id,username:profile.username,text:input.text,createdAt:new Date()}}},{new:true});
  if(!post)return fail(res,409,'This post is unavailable or has reached its comment limit.');
  ok(res,{post:postView(post,req)});
}));
premiumRouter.delete('/community/posts/:id/comments/:commentId',run(async(req,res)=>{
  const postId=objectId.parse(req.params.id),commentId=objectId.parse(req.params.commentId);
  const filter={_id:postId,hidden:false,comments:{$elemMatch:{_id:commentId,...(req.user.role==='admin'?{}:{author:req.user._id})}}};
  const post=await PremiumCommunityPost.findOneAndUpdate(filter,{$pull:{comments:{_id:commentId}}},{new:true});
  if(!post)return fail(res,404,'Comment not found or you cannot remove it.');
  ok(res,{post:postView(post,req)});
}));
premiumRouter.post('/community/posts/:id/report',run(async(req,res)=>{
  const input=z.object({reason:text(300)}).parse(req.body);
  const id=objectId.parse(req.params.id);
  const post=await PremiumCommunityPost.findOneAndUpdate({_id:id,hidden:false,'reports.reporter':{$ne:req.user._id}},{$push:{reports:{reporter:req.user._id,reason:input.reason,createdAt:new Date()}}},{new:true});
  if(!post&&!(await PremiumCommunityPost.exists({_id:id,hidden:false})))return fail(res,404,'Post not found.');
  ok(res,{message:'Report submitted for moderator review.'});
}));
