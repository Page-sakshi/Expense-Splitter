import mongoose from 'mongoose';
const { Schema } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

// All money is stored as integers in paise/cents to avoid float errors.
export const User = mongoose.model('User', new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
}, { timestamps: true }));

export const Group = mongoose.model('Group', new Schema({
  name: { type: String, required: true, trim: true },
  members: [ref('User')],
  createdBy: ref('User'),
}, { timestamps: true }));

export const Expense = mongoose.model('Expense', new Schema({
  group: ref('Group'),
  description: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 1 },
  paidBy: ref('User'),
  splits: [{ user: ref('User'), share: { type: Number, required: true } }],
  date: { type: Date, default: Date.now },
}, { timestamps: true }));

export const Settlement = mongoose.model('Settlement', new Schema({
  group: ref('Group'),
  from: ref('User'),
  to: ref('User'),
  amount: { type: Number, required: true, min: 1 },
  date: { type: Date, default: Date.now },
}, { timestamps: true }));
