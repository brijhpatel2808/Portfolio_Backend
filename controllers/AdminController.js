import BlogPost from '../models/BlogPost.js';
import Comment from '../models/BlogComment.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Admin from '../models/Admin.js';

export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password required',
      });
    }

    const admin = await Admin.findOne({
      email: email.toLowerCase().trim(),
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Permanent lock
    if (admin.isLocked) {
      return res.status(403).json({
        success: false,
        message: 'Account permanently locked. Contact administrator.',
      });
    }

    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      admin.loginAttempts += 1;

      if (admin.loginAttempts >= 5) {
        admin.isLocked = true;
      }

      await admin.save();

      return res.status(401).json({
        success: false,
        message:
          admin.loginAttempts >= 5
            ? 'Account permanently locked.'
            : `Invalid credentials. Remaining attempts: ${
                5 - admin.loginAttempts
              }`,
      });
    }

    // Reset on successful login
    admin.loginAttempts = 0;
    await admin.save();

    const token = jwt.sign(
      {
        id: admin._id,
        role: 'admin',
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '7d',
      }
    );

    res.cookie('token', token, {
      httpOnly: true,
      secure: true, // ✅ because your site is HTTPS
      sameSite: 'none', // ✅ required for cross-domain cookies
      path: '/', // ensure cookie applies to all routes
      maxAge: 12 * 60 * 60 * 1000, // 12 hours
    });

    return res.status(200).json({
      success: true,
      message: 'Login successful',
    });
  } catch (error) {
    console.error('Admin Login Error:', error);

    return res.status(500).json({
      success: false,
      message: 'Server error',
    });
  }
};

export const adminLogout = async (req, res) => {
  try {
    // Clear the authentication cookie
    res.clearCookie('token', {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
    });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Failed to log out.',
    });
  }
};

// GET ALL POSTS
export const getAllPosts = async (req, res) => {
  try {
    const posts = await BlogPost.find()
      .select('-content')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ posts });
  } catch {
    res.status(500).json({ error: 'Failed to fetch posts.' });
  }
};

// CREATE POST
export const createPost = async (req, res) => {
  try {
    const { title, slug, excerpt, content, coverImage, tags, published } =
      req.body;

    if (!title || !excerpt || !content) {
      return res.status(400).json({
        error: 'title, excerpt, and content are required.',
      });
    }

    const post = await BlogPost.create({
      title,
      slug,
      excerpt,
      content,
      coverImage: coverImage || '',
      tags: Array.isArray(tags) ? tags : [],
      published: published ?? false,
    });

    res.status(201).json({
      message: 'Post created.',
      post,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        error: 'A post with this slug already exists.',
      });
    }

    console.error(err);
    res.status(500).json({
      error: 'Failed to create post.',
    });
  }
};

// UPDATE POST
export const updatePost = async (req, res) => {
  try {
    const { title, slug, excerpt, content, coverImage, tags, published } =
      req.body;

    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        error: 'Post not found.',
      });
    }

    if (title) post.title = title;
    if (slug) post.slug = slug;
    if (excerpt) post.excerpt = excerpt;
    if (content) post.content = content;
    if (coverImage !== undefined) post.coverImage = coverImage;
    if (Array.isArray(tags)) post.tags = tags;
    if (published !== undefined) post.published = published;

    await post.save();

    res.json({
      message: 'Post updated.',
      post,
    });
  } catch {
    res.status(500).json({
      error: 'Failed to update post.',
    });
  }
};

// DELETE POST
export const deletePost = async (req, res) => {
  try {
    const post = await BlogPost.findByIdAndDelete(req.params.id);

    if (!post) {
      return res.status(404).json({
        error: 'Post not found.',
      });
    }

    await Comment.deleteMany({
      postId: req.params.id,
    });

    res.json({
      message: 'Post and its comments deleted.',
    });
  } catch {
    res.status(500).json({
      error: 'Failed to delete post.',
    });
  }
};

// TOGGLE PUBLISH
export const togglePublish = async (req, res) => {
  try {
    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        error: 'Post not found.',
      });
    }

    post.published = !post.published;

    await post.save();

    res.json({
      message: `Post ${post.published ? 'published' : 'unpublished'}.`,
      published: post.published,
    });
  } catch {
    res.status(500).json({
      error: 'Failed to toggle publish.',
    });
  }
};

// GET PENDING COMMENTS
// export const getPendingComments = async (req, res) => {
//   try {
//     const comments = await Comment.find({
//       approved: false,
//     })
//       .populate('postId', 'title slug')
//       .sort({ createdAt: -1 })
//       .lean();

//     res.json({ comments });
//   } catch {
//     res.status(500).json({
//       error: 'Failed to fetch comments.',
//     });
//   }
// };

// GET PENDING COMMENTS
export const getPendingComments = async (req, res) => {
  try {
    const commentsData = await Comment.find({
      approved: false,
    })
      .populate('postId', 'title slug')
      .sort({ createdAt: -1 })
      .lean();

    // Map your database fields ('name', 'message') to what your UI expects ('authorName', 'content')
    const comments = commentsData.map((c) => ({
      ...c,
      authorName: c.name, // Map 'name' to 'authorName'
      content: c.message, // Map 'message' to 'content'
    }));

    res.json({ comments });
  } catch {
    res.status(500).json({
      error: 'Failed to fetch comments.',
    });
  }
};

// APPROVE COMMENT
export const approveComment = async (req, res) => {
  try {
    const comment = await Comment.findByIdAndUpdate(
      req.params.id,
      { approved: true },
      { new: true }
    );

    if (!comment) {
      return res.status(404).json({
        error: 'Comment not found.',
      });
    }

    res.json({
      message: 'Comment approved.',
      comment,
    });
  } catch {
    res.status(500).json({
      error: 'Failed to approve comment.',
    });
  }
};

// DELETE COMMENT
export const deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findByIdAndDelete(req.params.id);

    if (!comment) {
      return res.status(404).json({
        error: 'Comment not found.',
      });
    }

    res.json({
      message: 'Comment deleted.',
    });
  } catch {
    res.status(500).json({
      error: 'Failed to delete comment.',
    });
  }
};
