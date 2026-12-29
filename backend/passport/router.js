import { Router } from 'express';
import multer from 'multer';
import jwt from 'jsonwebtoken';
import {createHmac} from 'node:crypto';
import {z} from 'zod';
import { Passport,PassportVisit,PassportWish } from './models.js';
import {regions,places,regionById,placeById,normalizeName,derivePassport} from './data.js';
import {nominatimFetch} from '../routes/travel.js';

export const passportRouter=Router();
const idSchema=z.string().regex(/^[a-f0-9]{24}$/i);
const region=z.enum(regions.map(x=>x.id));
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v&&v>='1900-01-01';},'Enter a valid date.');
const short=z.string().trim().min(1).max(100);
const text=(n)=>z.string().trim().max(n).default('');
const visitSchema=z.object({region,date:date.refine(v=>v<=today(),'A recorded travel date cannot be in the future.'),approximate:z.boolean().default(false),cities:z.array(short).max(30).default([]),destinations:z.array(short).max(40).default([]),placeIds:z.array(z.string().max(60)).max(40).default([]),notes:text(2500),duration:z.number().int().min(1).max(3650).nullable().default(null),companions:text(150),favourite:text(250),checkinToken:text(2000),photoAction:z.enum(['keep','remove']).default('keep')}).superRefine((v,ctx)=>{if(v.placeIds.some(id=>placeById[id]?.region!==v.region))ctx.addIssue({code:'custom',path:['placeIds'],message:'Choose curated destinations in the selected region.'});});
const wishSchema=z.object({region,destination:text(100),priority:z.enum(['High','Normal','Someday']).default('Normal'),date:z.union([date,z.literal('')]).default(''),notes:text(1000)});
const fail=(res,status,error)=>res.status(status).json({success:false,error});
const ok=(res,data={})=>res.json({success:true,...data});
const run=handler=>async(req,res,next)=>{try{await handler(req,res);}catch(e){if(e instanceof z.ZodError)return fail(res,400,e.issues[0]?.message||'Invalid input.');if(e.code===11000)return fail(res,409,'This destination is already on your wishlist.');next(e);}};
const owner=req=>({userId:req.user._id});
const visitView=v=>({id:String(v._id),region:v.region,date:v.date,approximate:v.approximate,cities:v.cities||[],destinations:v.destinations||[],placeIds:v.placeIds||[],notes:v.notes||'',duration:v.duration??null,companions:v.companions||'',favourite:v.favourite||'',checkedAt:v.checkedAt||null,hasPhoto:Boolean(v.photoMime),createdAt:v.createdAt,updatedAt:v.updatedAt});
const wishView=w=>({id:String(w._id),region:w.region,destination:w.destination||'',priority:w.priority,date:w.date||'',notes:w.notes||'',createdAt:w.createdAt});
const snapshot=async(req)=>{
 const profile=await Passport.findOneAndUpdate(owner(req),{$setOnInsert:owner(req)},{upsert:true,new:true,setDefaultsOnInsert:true});
 const [visits,wishlist]=await Promise.all([PassportVisit.find(owner(req)).sort({date:-1,createdAt:-1}).lean(),PassportWish.find(owner(req)).sort({createdAt:-1}).lean()]);
 return {passport:{id:String(profile._id),createdAt:profile.createdAt},regions,places,visits:visits.map(visitView),wishlist:wishlist.map(wishView),...derivePassport(visits,wishlist)};
};
passportRouter.get('/',run(async(req,res)=>ok(res,await snapshot(req))));
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:1024*1024,files:1,fields:2,fieldSize:20000}});
const parseUpload=(req,res,next)=>upload.single('photo')(req,res,e=>e?fail(res,400,'Use one JPEG, PNG or WebP photo, maximum 1 MB.'):next());
const mimeOf=file=>{if(!file)return '';const b=file.buffer;if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';if(b.length>=8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'image/png';if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'image/webp';return '';};
const checkinSecret=()=>createHmac('sha256',process.env.JWT_SECRET).update('passport-check-in-v1').digest('hex');
const claims=(token,req,value)=>{try{const c=jwt.verify(token,checkinSecret(),{algorithms:['HS256'],audience:'passport-check-in'});return c.sub===String(req.user._id)&&c.region===value.region&&c.date===value.date&&!value.approximate?new Date(c.iat*1000):null;}catch{return null;}};
const cleanList=rows=>[...new Map(rows.map(v=>[normalizeName(v),v.trim()])).values()];
function getVisitInput(req){
 let body=req.body;
 if(typeof body?.data==='string'){try{body=JSON.parse(body.data);}catch{throw Object.assign(new Error('Invalid visit data.'),{status:400});}}
 const v=visitSchema.parse(body);
 const {checkinToken,photoAction,...fields}=v;
 fields.cities=cleanList(fields.cities);fields.destinations=cleanList(fields.destinations);fields.placeIds=[...new Set(fields.placeIds)];
 return {fields,checkinToken,photoAction};
}
passportRouter.post('/visits',parseUpload,run(async(req,res)=>{
 const {fields,checkinToken}=getVisitInput(req),mime=mimeOf(req.file);
 if(req.file&&!mime)return fail(res,400,'Photo format is invalid.');
 if(await PassportVisit.countDocuments(owner(req))>=500)return fail(res,409,'Passport visit limit reached (500 records).');
 const checkedAt=checkinToken?claims(checkinToken,req,fields):null;
 if(checkinToken&&!checkedAt)return fail(res,400,'Check-in expired or does not match the selected region and date. Try again or record manually.');
 const visit=await PassportVisit.create({...owner(req),...fields,...(checkedAt?{checkedAt}:{}),...(mime?{photoData:req.file.buffer,photoMime:mime}:{})});
 res.status(201).json({success:true,visit:visitView(visit)});
}));
passportRouter.patch('/visits/:id',parseUpload,run(async(req,res)=>{
 const filter={...owner(req),_id:idSchema.parse(req.params.id)};
 const previous=await PassportVisit.findOne(filter).lean();
 if(!previous)return fail(res,404,'Visit not found.');
 const {fields,photoAction,checkinToken}=getVisitInput(req),mime=mimeOf(req.file);
 if(req.file&&!mime)return fail(res,400,'Photo format is invalid.');
 const unset={};if(previous.region!==fields.region||previous.date!==fields.date||fields.approximate)unset.checkedAt=1;
 if(checkinToken){const checkedAt=claims(checkinToken,req,fields);if(!checkedAt)return fail(res,400,'Check-in expired or does not match the selected region and date.');fields.checkedAt=checkedAt;delete unset.checkedAt;}
 if(mime){fields.photoData=req.file.buffer;fields.photoMime=mime;}else if(photoAction==='remove'){unset.photoData=1;unset.photoMime=1;}
 const updated=await PassportVisit.findOneAndUpdate(filter,{$set:fields,...(Object.keys(unset).length?{$unset:unset}:{})},{new:true,runValidators:true});
 if(!updated)return fail(res,404,'Visit not found.');ok(res,{visit:visitView(updated)});
}));
passportRouter.delete('/visits/:id',run(async(req,res)=>{const r=await PassportVisit.deleteOne({...owner(req),_id:idSchema.parse(req.params.id)});if(!r.deletedCount)return fail(res,404,'Visit not found.');ok(res);}));
passportRouter.get('/visits/:id/photo',run(async(req,res)=>{const v=await PassportVisit.findOne({...owner(req),_id:idSchema.parse(req.params.id)}).select('+photoData');if(!v?.photoData||!v.photoMime)return fail(res,404,'Photo not found.');res.set('X-Content-Type-Options','nosniff').type(v.photoMime).send(Buffer.from(v.photoData));}));
passportRouter.post('/wishlist',run(async(req,res)=>{const v=wishSchema.parse(req.body);if(await PassportWish.countDocuments(owner(req))>=200)return fail(res,409,'Wishlist limit reached (200 items).');const w=await PassportWish.create({...owner(req),...v,destinationKey:normalizeName(v.destination)});res.status(201).json({success:true,wish:wishView(w)});}));
passportRouter.patch('/wishlist/:id',run(async(req,res)=>{const v=wishSchema.parse(req.body);const w=await PassportWish.findOneAndUpdate({...owner(req),_id:idSchema.parse(req.params.id)},{$set:{...v,destinationKey:normalizeName(v.destination)}},{new:true,runValidators:true});if(!w)return fail(res,404,'Wishlist item not found.');ok(res,{wish:wishView(w)});}));
passportRouter.delete('/wishlist/:id',run(async(req,res)=>{const r=await PassportWish.deleteOne({...owner(req),_id:idSchema.parse(req.params.id)});if(!r.deletedCount)return fail(res,404,'Wishlist item not found.');ok(res);}));
const aliases={'nct of delhi':'dl','national capital territory of delhi':'dl','delhi':'dl','jammu & kashmir':'jk','jammu and kashmir':'jk','andaman and nicobar islands':'an','andaman & nicobar islands':'an','dadra and nagar haveli and daman and diu':'dh','dadra and nagar haveli':'dh','daman and diu':'dh','puducherry':'py','pondicherry':'py','ladakh':'la','odisha':'or','orissa':'or','uttaranchal':'ut'};
passportRouter.post('/check-in',run(async(req,res)=>{
 const {lat,lon}=z.object({lat:z.number().min(-90).max(90),lon:z.number().min(-180).max(180)}).parse(req.body);
 try{
  const url=new URL('https://nominatim.openstreetmap.org/reverse');
  url.search=new URLSearchParams({lat:String(lat),lon:String(lon),format:'jsonv2',addressdetails:'1',zoom:'5','accept-language':'en'}).toString();
  const response=await nominatimFetch(url);if(!response.ok)return fail(res,503,'Location lookup is temporarily unavailable. Record manually instead.');
  const result=await response.json(),a=result.address||{};
  if(a.country_code!=='in')return fail(res,422,'The map provider did not identify an Indian region. Record manually instead.');
  const candidates=[a.state,a.union_territory,a.city,a.county,a.region].filter(Boolean).map(normalizeName);
  const found=candidates.map(n=>aliases[n]||regions.find(r=>normalizeName(r.name)===n)?.id).find(Boolean);
  if(!found)return fail(res,422,'The map provider could not confidently match your region. Record manually instead.');
  const d=today();const token=jwt.sign({region:found,date:d},checkinSecret(),{algorithm:'HS256',subject:String(req.user._id),audience:'passport-check-in',expiresIn:'10m'});
  ok(res,{region:found,date:d,token,provider:'OpenStreetMap / Nominatim',message:'Location checked by map provider; device location is not fraud-proof.'});
 }catch{return fail(res,503,'Location lookup failed. You can always record a manual visit.');}
}));
