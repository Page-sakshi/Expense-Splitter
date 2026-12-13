import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import validator from 'validator';
import { User, Group, Expense, Settlement } from './models.js';
import { computeBalances, simplify } from './balance.js';

const app = express();
app.use(cors());
app.use(express.json());

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const bad = (res, message, code = 400) => res.status(code).json({ message });
const token = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const publicUser = (u) => ({ _id: u._id, name: u.name, email: u.email });
const hasStrongPassword = (password) =>
  password.length >= 8 &&
  /[a-z]/.test(password) &&
  /[A-Z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9\s]/.test(password);

const auth = (req, res, next) => {
  try {
    const h = req.headers.authorization || '';
    req.userId = jwt.verify(h.replace('Bearer ', ''), process.env.JWT_SECRET).id;
    next();
  } catch {
    bad(res, 'Please log in again', 401);
  }
};

// Loads the group and makes sure the logged-in user is a member.
const loadGroup = wrap(async (req, res, next) => {
  const group = await Group.findById(req.params.id);
  if (!group || !group.members.some((m) => m.equals(req.userId))) return bad(res, 'Group not found', 404);
  req.group = group;
  next();
});

// ---------- Auth ----------
app.post('/api/auth/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (typeof name !== 'string' || !name.trim() || !normalizedEmail || typeof password !== 'string') {
    return bad(res, 'Name, email and password are required');
  }
  if (!validator.isEmail(normalizedEmail)) return bad(res, 'Enter a valid email address');
  if (!hasStrongPassword(password)) {
    return bad(res, 'Password must be at least 8 characters and include an uppercase letter, lowercase letter, number, and symbol.');
  }
  if (await User.findOne({ email: normalizedEmail })) return bad(res, 'That email is already registered', 409);
  const user = await User.create({ name, email: normalizedEmail, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: token(user), user: publicUser(user) });
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(req.body.password || '', user.password))) return bad(res, 'Wrong email or password', 401);
  res.json({ token: token(user), user: publicUser(user) });
}));

app.get('/api/auth/me', auth, wrap(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return bad(res, 'User not found', 404);
  res.json(publicUser(user));
}));

// ---------- Groups ----------
app.post('/api/groups', auth, wrap(async (req, res) => {
  if (!req.body.name) return bad(res, 'Group name is required');
  const group = await Group.create({ name: req.body.name, members: [req.userId], createdBy: req.userId });
  res.status(201).json(group);
}));

app.get('/api/groups', auth, wrap(async (req, res) => {
  res.json(await Group.find({ members: req.userId }).sort('-createdAt'));
}));

app.get('/api/groups/:id', auth, loadGroup, wrap(async (req, res) => {
  res.json(await req.group.populate('members', 'name email'));
}));

app.post('/api/groups/:id/members', auth, loadGroup, wrap(async (req, res) => {
  const user = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!user) return bad(res, 'No user with that email. Ask them to register first.', 404);
  if (req.group.members.some((m) => m.equals(user._id))) return bad(res, 'Already a member', 409);
  req.group.members.push(user._id);
  await req.group.save();
  res.json(await req.group.populate('members', 'name email'));
}));

// ---------- Expenses ----------
app.post('/api/groups/:id/expenses', auth, loadGroup, wrap(async (req, res) => {
  const { description, amount, paidBy, participants } = req.body;
  const total = Math.round(Number(amount) * 100);
  if (!description || !(total > 0)) return bad(res, 'Description and a positive amount are required');
  const memberIds = req.group.members.map(String);
  const payer = String(paidBy || req.userId);
  const ids = (participants && participants.length ? participants : memberIds).map(String);
  if (!memberIds.includes(payer) || !ids.every((id) => memberIds.includes(id))) return bad(res, 'Everyone must be a group member');

  // Equal split; spread leftover paise so shares always add up exactly.
  const base = Math.floor(total / ids.length);
  const remainder = total - base * ids.length;
  const splits = ids.map((user, i) => ({ user, share: base + (i < remainder ? 1 : 0) }));

  const expense = await Expense.create({ group: req.group._id, description, amount: total, paidBy: payer, splits });
  res.status(201).json(expense);
}));

app.get('/api/groups/:id/expenses', auth, loadGroup, wrap(async (req, res) => {
  res.json(await Expense.find({ group: req.group._id }).sort('-date').populate('paidBy', 'name'));
}));

app.delete('/api/groups/:id/expenses/:expenseId', auth, loadGroup, wrap(async (req, res) => {
  const e = await Expense.findOneAndDelete({ _id: req.params.expenseId, group: req.group._id });
  if (!e) return bad(res, 'Expense not found', 404);
  res.json({ ok: true });
}));

// ---------- Balances & settlements ----------
app.get('/api/groups/:id/balances', auth, loadGroup, wrap(async (req, res) => {
  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: req.group._id }),
    Settlement.find({ group: req.group._id }),
  ]);
  const net = computeBalances(req.group.members, expenses, settlements);
  res.json({ net, transfers: simplify(net) });
}));

app.post('/api/groups/:id/settlements', auth, loadGroup, wrap(async (req, res) => {
  const amount = Math.round(Number(req.body.amount) * 100);
  const to = String(req.body.to || '');
  if (!(amount > 0) || !req.group.members.some((m) => m.equals(to))) return bad(res, 'Valid receiver and amount required');
  if (to === String(req.userId)) return bad(res, "You can't settle with yourself");
  const s = await Settlement.create({ group: req.group._id, from: req.userId, to, amount });
  res.status(201).json(s);
}));

app.get('/api/groups/:id/settlements', auth, loadGroup, wrap(async (req, res) => {
  res.json(await Settlement.find({ group: req.group._id }).sort('-date').populate('from to', 'name'));
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.name === 'CastError' ? 400 : 500).json({ message: err.name === 'CastError' ? 'Invalid id' : 'Server error' });
});

mongoose.connect(process.env.MONGO_URI).then(() => {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
}).catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
