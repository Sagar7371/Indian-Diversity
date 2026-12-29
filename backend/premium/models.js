import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;
const oid = Schema.Types.ObjectId;
const activitySchema = new Schema({ experience:String, itemId:String, title:String, at:Date },{_id:false});
export const PremiumMemberState = models.PremiumMemberState || model('PremiumMemberState',new Schema({
  userId:{type:oid,ref:'User',required:true,unique:true,index:true},
  savedKeys:{type:[String],default:[]},
  activity:{type:[activitySchema],default:[]},
  checklist:{type:[String],default:[]},
  username:{type:String,unique:true,sparse:true},
  bio:{type:String,default:''}, avatar:{type:String,default:''},
  interests:{type:[String],default:[]}, visited:{type:[String],default:[]}
},{timestamps:true}));
const commentSchema = new Schema({author:{type:oid,ref:'User',required:true},username:String,text:String,createdAt:{type:Date,default:Date.now}});
const reportSchema = new Schema({reporter:{type:oid,required:true},reason:String,createdAt:{type:Date,default:Date.now}},{_id:false});
export const PremiumCommunityPost = models.PremiumCommunityPost || model('PremiumCommunityPost',new Schema({
  author:{type:oid,ref:'User',required:true,index:true},username:{type:String,required:true},
  category:{type:String,required:true,index:true},title:{type:String,required:true},body:{type:String,required:true},
  destination:{type:String,default:''},photoMime:{type:String,default:''},photoData:{type:Buffer,select:false},
  likes:{type:[oid],default:[]},comments:{type:[commentSchema],default:[]},
  reports:{type:[reportSchema],default:[],select:false},hidden:{type:Boolean,default:false,index:true},
  moderationReason:{type:String,default:'',select:false}
},{timestamps:true}));
PremiumCommunityPost.schema.index({hidden:1,createdAt:-1});
