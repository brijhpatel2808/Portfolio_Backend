import User from '../models/Contact.js';
import BlogPost from '../models/BlogPost.js';
import Comment from '../models/BlogComment.js';
import SibApiV3Sdk from 'sib-api-v3-sdk';

export const userConnect = async (req, res) => {
  const { Name, Email, Message } = req.body;

  if (!Name || !Email || !Message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  // Basic email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(Email)) {
    return res.status(400).json({ error: 'Invalid email address.' });
  }

  try {
    await new User({ Name, Email, Message }).save();

    // Brevo email
    const defaultClient = SibApiV3Sdk.ApiClient.instance;
    defaultClient.authentications['api-key'].apiKey = process.env.BREVO_API_KEY;

    const apiInstance = new SibApiV3Sdk.TransactionalEmailsApi();

    const emailHtml = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;box-shadow:0 10px 25px rgba(0,0,0,0.08);">
    <div style="background:linear-gradient(135deg,#6366f1,#ec4899);padding:24px;text-align:center;">
      <h1 style="color:white;margin:0;font-size:28px;letter-spacing:0.5px;">📩 New Contact Message</h1>
      <p style="color:rgba(255,255,255,0.85);margin-top:8px;font-size:14px;">Portfolio Contact Notification</p>
    </div>
    <div style="padding:28px">
      <div style="background:#f9fafb;border:1px solid #e5e7eb;padding:16px;border-radius:12px;margin-bottom:18px;">
        <p style="margin:0;font-size:14px;color:#6b7280">Name</p>
        <h3 style="margin:6px 0 0;color:#111827;font-size:18px;">${Name}</h3>
      </div>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;padding:16px;border-radius:12px;margin-bottom:18px;">
        <p style="margin:0;font-size:14px;color:#6b7280">Email</p>
        <h3 style="margin:6px 0 0;color:#111827;font-size:18px;">${Email}</h3>
      </div>
      <div style="background:#f9fafb;border:1px solid #e5e7eb;padding:18px;border-radius:12px;">
        <p style="margin:0 0 10px;font-size:14px;color:#6b7280;">Message</p>
        <p style="margin:0;color:#111827;line-height:1.7;font-size:15px;">${Message}</p>
      </div>
    </div>
    <div style="padding:18px;text-align:center;background:#f3f4f6;color:#6b7280;font-size:13px;">
      © ${new Date().getFullYear()} Brij Patel • Portfolio Contact System
    </div>
  </div>`;

    await apiInstance.sendTransacEmail({
      to: [{ email: process.env.ADMIN_EMAIL }],
      sender: {
        email: process.env.BREVO_FROM_EMAIL,
        name: 'Portfolio Contact',
      },
      subject: `📨 New Contact Message from ${Name}`,
      htmlContent: emailHtml,
    });

    return res.status(201).json({ message: 'Form submitted & email sent.' });
  } catch (err) {
    console.error('❌ Contact Error:', err.message);
    return res
      .status(500)
      .json({ error: 'Something went wrong. Try again later.' });
  }
};

export const getAllPublicBlog = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(20, parseInt(req.query.limit) || 6);
    const skip = (page - 1) * limit;
    const tag = req.query.tag || null;

    const filter = { published: true };
    if (tag) filter.tags = tag;

    const [posts, total] = await Promise.all([
      BlogPost.find(filter)
        .select('-content') // don't send full content in list
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      BlogPost.countDocuments(filter),
    ]);

    return res.json({
      posts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error('❌ Blog List Error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch posts.' });
  }
};

export const getAllUniqueTags = async (req, res) => {
  try {
    const tags = await BlogPost.distinct('tags', { published: true });
    return res.json({ tags: tags.sort() });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch tags.' });
  }
};

export const getSinglePostBySlug = async (req, res) => {
  try {
    const post = await BlogPost.findOneAndUpdate(
      { slug: req.params.slug, published: true },
      { $inc: { views: 1 } },
      { new: true }
    ).lean();

    if (!post) return res.status(404).json({ error: 'Post not found.' });

    // Fetch approved comments for this post
    const comments = await Comment.find({ postId: post._id, approved: true })
      .select('-email -__v')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ post, comments });
  } catch (err) {
    console.error('❌ Blog Get Error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch post.' });
  }
};

export const submitComment = async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ error: 'All fields are required.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email.' });
    }

    if (message.length > 1000) {
      return res
        .status(400)
        .json({ error: 'Message too long (max 1000 chars).' });
    }

    const post = await BlogPost.findOne({
      slug: req.params.slug,
      published: true,
    });
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    await Comment.create({ postId: post._id, name, email, message });

    return res
      .status(201)
      .json({ message: 'Comment submitted and awaiting approval.' });
  } catch (err) {
    console.error('❌ Comment Error:', err.message);
    return res.status(500).json({ error: 'Failed to submit comment.' });
  }
};
