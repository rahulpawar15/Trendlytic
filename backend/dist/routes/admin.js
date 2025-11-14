"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminRouter = void 0;
const express_1 = require("express");
const Paper_1 = require("../models/Paper");
const Author_1 = require("../models/Author");
const Keyword_1 = require("../models/Keyword");
const KeywordTrend_1 = require("../models/KeywordTrend");
const User_1 = require("../models/User");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
exports.adminRouter = (0, express_1.Router)();
exports.adminRouter.post('/clear', async (req, res) => {
    try {
        const target = String(req.body?.target || '').toLowerCase();
        const valid = ['papers', 'authors', 'keywords', 'trends', 'all'];
        if (!valid.includes(target))
            return res.status(400).json({ message: `target must be one of: ${valid.join(', ')}` });
        const results = {};
        if (target === 'papers' || target === 'all') {
            const r = await Paper_1.PaperModel.deleteMany({});
            results.papers = r.deletedCount || 0;
        }
        if (target === 'authors' || target === 'all') {
            const r = await Author_1.AuthorModel.deleteMany({});
            results.authors = r.deletedCount || 0;
        }
        if (target === 'keywords' || target === 'all') {
            const r = await Keyword_1.KeywordModel.deleteMany({});
            results.keywords = r.deletedCount || 0;
        }
        if (target === 'trends' || target === 'all') {
            const r = await KeywordTrend_1.KeywordTrendModel.deleteMany({});
            results.trends = r.deletedCount || 0;
        }
        return res.json({ ok: true, cleared: results });
    }
    catch (e) {
        return res.status(500).json({ message: e?.message || 'Failed to clear collections' });
    }
});
exports.adminRouter.get('/list', async (req, res) => {
    try {
        const type = String(req.query.type || '').toLowerCase();
        const page = Math.max(1, Number(req.query.page || 1));
        const pageSize = Math.min(200, Math.max(1, Number(req.query.pageSize || 50)));
        const skip = (page - 1) * pageSize;
        if (!['papers', 'authors', 'keywords'].includes(type)) {
            return res.status(400).json({ message: 'type must be one of papers, authors, keywords' });
        }
        if (type === 'papers') {
            const [items, total] = await Promise.all([
                Paper_1.PaperModel.find({}, { title: 1, year: 1, conference: 1, authors: 1, author_ids: 1, keywords: 1 })
                    .sort({ created_at: -1 })
                    .skip(skip)
                    .limit(pageSize)
                    .lean(),
                Paper_1.PaperModel.estimatedDocumentCount()
            ]);
            return res.json({ items, total, page, pageSize });
        }
        if (type === 'authors') {
            const [items, total] = await Promise.all([
                Author_1.AuthorModel.find({}, { name: 1, external_id: 1, papers_count: 1, total_citations: 1, affiliation: 1 })
                    .sort({ papers_count: -1, name: 1 })
                    .skip(skip)
                    .limit(pageSize)
                    .lean(),
                Author_1.AuthorModel.estimatedDocumentCount()
            ]);
            return res.json({ items, total, page, pageSize });
        }
        // keywords
        const [items, total] = await Promise.all([
            Keyword_1.KeywordModel.find({}, { keyword: 1, normalized_keyword: 1, count: 1 })
                .sort({ count: -1, keyword: 1 })
                .skip(skip)
                .limit(pageSize)
                .lean(),
            Keyword_1.KeywordModel.estimatedDocumentCount()
        ]);
        return res.json({ items, total, page, pageSize });
    }
    catch (e) {
        return res.status(500).json({ message: e?.message || 'Failed to list items' });
    }
});
// USER MANAGEMENT ENDPOINTS
// Get all users
exports.adminRouter.get('/users', async (req, res) => {
    try {
        const users = await User_1.UserModel.find({}, { password_hash: 0 }).sort({ created_at: 1 }).lean();
        return res.json({ success: true, users });
    }
    catch (e) {
        return res.status(500).json({ success: false, message: e?.message || 'Failed to fetch users' });
    }
});
// Create new user
exports.adminRouter.post('/users', async (req, res) => {
    try {
        const { email, name, password, role } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' });
        }
        // Check if user already exists
        const existing = await User_1.UserModel.findOne({ email });
        if (existing) {
            return res.status(400).json({ success: false, message: 'User with this email already exists' });
        }
        // Hash password
        const password_hash = await bcryptjs_1.default.hash(password, 10);
        // Create new user
        const user = new User_1.UserModel({
            email,
            name: name || email.split('@')[0],
            password_hash,
            role: role || 'analyst'
        });
        await user.save();
        // Return user without password
        const userObj = user.toObject();
        delete userObj.password_hash;
        return res.json({ success: true, user: userObj });
    }
    catch (e) {
        return res.status(500).json({ success: false, message: e?.message || 'Failed to create user' });
    }
});
// Update user
exports.adminRouter.put('/users/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, role, password } = req.body;
        // Find user
        const user = await User_1.UserModel.findById(id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        // Don't allow editing the first/admin user
        const isFirstUser = await User_1.UserModel.findOne().sort({ created_at: 1 });
        if (isFirstUser?._id.toString() === id) {
            return res.status(403).json({ success: false, message: 'Cannot edit the first admin user' });
        }
        // Update fields
        if (name)
            user.name = name;
        if (role)
            user.role = role;
        if (password) {
            user.password_hash = await bcryptjs_1.default.hash(password, 10);
        }
        await user.save();
        // Return user without password
        const userObj = user.toObject();
        delete userObj.password_hash;
        return res.json({ success: true, user: userObj });
    }
    catch (e) {
        return res.status(500).json({ success: false, message: e?.message || 'Failed to update user' });
    }
});
// Delete user
exports.adminRouter.delete('/users/:id', async (req, res) => {
    try {
        const { id } = req.params;
        // Find user
        const user = await User_1.UserModel.findById(id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        // Don't allow deleting the first/admin user
        const isFirstUser = await User_1.UserModel.findOne().sort({ created_at: 1 });
        if (isFirstUser?._id.toString() === id) {
            return res.status(403).json({ success: false, message: 'Cannot delete the first admin user' });
        }
        await User_1.UserModel.deleteOne({ _id: id });
        return res.json({ success: true, message: 'User deleted successfully' });
    }
    catch (e) {
        return res.status(500).json({ success: false, message: e?.message || 'Failed to delete user' });
    }
});
