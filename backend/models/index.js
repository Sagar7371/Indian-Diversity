import mongoose from 'mongoose';

const { Schema, model, models } = mongoose;
const profileSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', unique: true, index: true },
  exploredStates: [String], exploredFestivals: [String], exploredCategories: [String], favoriteCategories: [String],
  interests: [String], quizPerformance: { type: Map, of: Number, default: {} }, culturalJourney: [{ type: Schema.Types.Mixed }],
  lastActiveAt: Date
}, { timestamps: true });

export const User = models.User || model('User', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true }, role: { type: String, enum: ['user', 'admin'], default: 'user' },
  avatar: String,
  emailVerified: { type: Boolean, default: false },
  emailVerificationTokenHash: String,
  emailVerificationExpires: Date,
  passwordResetTokenHash: String,
  passwordResetExpires: Date,
  notificationPreferences: { cultural: { type: Boolean, default: true }, subscription: { type: Boolean, default: true } },
  languagePreference: { type: String, enum: ['English', 'Hindi'], default: 'English' },
  themePreference: { type: String, enum: ['light', 'dark'], default: 'light' },
  publicMemberId: { type: String, unique: true, sparse: true },
  deletionRequestedAt: Date,
  activeSessions: [{ type: Schema.Types.Mixed }]
}, { timestamps: true }));

export const State = models.State || model('State', new Schema({ name: { type: String, unique: true }, region: String, dress: String, art: String, heritage: String, languages: [String], food: [String], festivals: [String], dances: [String], traditions: [String], image: String, description: String, sources: [String] }));
export const Festival = models.Festival || model('Festival', new Schema({ slug: { type: String, unique: true }, name: String, dates: [{ year: Number, startDate: String, endDate: String }], states: [String], regions: [String], category: String, traditionType: String, scale: String, duration: String, bestPlaces: [String], relatedFestivals: [String], relatedStates: [String], tags: [String], summary: String, significance: String, description: String, history: String, traditions: [String], rituals: [String], traditionalFoods: [String], traditionalClothing: [String], dances: [String], music: [String], images: [Schema.Types.Mixed], sources: [Schema.Types.Mixed] }));
export const Food = models.Food || model('Food', new Schema({ name: { type: String, index: true }, regions: [String], description: String, image: String, sources: [String] }));
export const Dance = models.Dance || model('Dance', new Schema({ name: { type: String, index: true }, regions: [String], description: String, image: String, sources: [String] }));
export const CulturalItem = models.CulturalItem || model('CulturalItem', new Schema({ name: { type: String, index: true }, type: String, regions: [String], category: String, summary: String, description: String, image: String, tags: [String], sources: [String], verified: { type: Boolean, default: false } }));
export const UserCulturalProfile = models.UserCulturalProfile || model('UserCulturalProfile', profileSchema);
export const AIConversation = models.AIConversation || model('AIConversation', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true }, title: { type: String, maxlength: 100 }
}, { timestamps: true }));
export const AIMessage = models.AIMessage || model('AIMessage', new Schema({ conversationId: { type: Schema.Types.ObjectId, ref: 'AIConversation', index: true }, role: { type: String, enum: ['user','assistant'], required: true }, content: { type: String, required: true, maxlength: 12000 }, createdAt: { type: Date, default: Date.now } }));
export const Quiz = models.Quiz || model('Quiz', new Schema({ sessionId: { type: String, unique: true, index: true }, topic: String, difficulty: String, questions: [{ question: String, options: [String], correctAnswer: String, explanation: String }], expiresAt: { type: Date, expires: 0 } }, { timestamps: true }));
export const QuizAttempt = models.QuizAttempt || model('QuizAttempt', new Schema({ userId: Schema.Types.ObjectId, topic: String, difficulty: String, score: Number, total: Number, answers: [String] }, { timestamps: true }));
export const CulturalJourney = models.CulturalJourney || model('CulturalJourney', new Schema({ userId: Schema.Types.ObjectId, title: String, goals: [String], steps: [{ type: Schema.Types.Mixed }], completed: { type: Boolean, default: false } }, { timestamps: true }));
export const Favorite = models.Favorite || model('Favorite', new Schema({ userId: Schema.Types.ObjectId, itemType: String, itemId: String }, { timestamps: true }));

export const SiteSetting = models.SiteSetting || model('SiteSetting', new Schema({
  key: { type: String, unique: true, required: true, trim: true },
  value: { type: Schema.Types.Mixed, default: '' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true }));
export const AdminAuditLog = models.AdminAuditLog || model('AdminAuditLog', new Schema({
  adminId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  action: { type: String, required: true },
  resource: { type: String, required: true },
  resourceId: String,
  summary: String,
  ip: String
}, { timestamps: true }));

export const MembershipPlan = models.MembershipPlan || model('MembershipPlan', new Schema({
  slug: { type: String, enum: ['free','premium','elite'], unique: true, required: true },
  name: { type: String, required: true },
  monthlyPrice: { type: Number, min: 0, default: 0 },
  yearlyPrice: { type: Number, min: 0, default: 0 },
  currency: { type: String, default: 'INR' },
  description: String,
  benefits: [String],
  aiQuota: { type: Number, default: 0 },
  contentAccess: { type: [String], default: [] },
  featured: { type: Boolean, default: false },
  active: { type: Boolean, default: true }
}, { timestamps: true }));

export const Membership = models.Membership || model('Membership', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
  planSlug: { type: String, enum: ['free','premium','elite'], default: 'free' },
  status: { type: String, enum: ['active','past_due','cancelled','expired','pending'], default: 'active' },
  billingCycle: { type: String, enum: ['monthly','yearly','none'], default: 'none' },
  currentPeriodStart: Date,
  currentPeriodEnd: Date,
  cancelAtPeriodEnd: { type: Boolean, default: false },
  provider: { type: String, enum: ['none','razorpay','promo'], default: 'none' },
  providerSubscriptionId: String,
  providerCustomerId: String
}, { timestamps: true }));

export const MembershipPayment = models.MembershipPayment || model('MembershipPayment', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  planSlug: { type: String, enum: ['premium','elite'], required: true },
  billingCycle: { type: String, enum: ['monthly','yearly'], required: true },
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  status: { type: String, enum: ['created','authorized','captured','failed','refunded','cancelled'], default: 'created' },
  provider: { type: String, default: 'razorpay' },
  providerOrderId: { type: String, index: true },
  providerPaymentId: { type: String, index: true },
  providerSignature: String,
  couponCode: String,
  discountAmount: { type: Number, default: 0 },
  failureReason: String
}, { timestamps: true }));

export const MembershipCoupon = models.MembershipCoupon || model('MembershipCoupon', new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
  type: { type: String, enum: ['percent','fixed'], default: 'percent' },
  value: { type: Number, required: true, min: 0 },
  maxDiscount: Number,
  currency: { type: String, default: 'INR' },
  active: { type: Boolean, default: true },
  validFrom: Date,
  validUntil: Date,
  usageLimit: Number,
  usedCount: { type: Number, default: 0 },
  applicablePlans: [{ type: String, enum: ['premium','elite'] }]
}, { timestamps: true }));


export const AIUsage = models.AIUsage || model('AIUsage', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  period: { type: String, required: true, index: true },
  count: { type: Number, default: 0, min: 0 }
}, { timestamps: true }));
AIUsage.schema.index({ userId: 1, period: 1 }, { unique: true });

export const AIBookmark = models.AIBookmark || model('AIBookmark', new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  conversationId: { type: Schema.Types.ObjectId, ref: 'AIConversation' },
  content: { type: String, required: true, maxlength: 12000 },
  title: { type: String, maxlength: 160 }
}, { timestamps: true }));
