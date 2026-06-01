import mongoose from 'mongoose';

const blogPostSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    excerpt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    content: {
      type: String,
      required: true,
    },

    coverImage: {
      type: String,
      default: '',
    },

    tags: [
      {
        type: String,
        trim: true,
        lowercase: true,
      },
    ],

    published: {
      type: Boolean,
      default: false,
    },

    readTime: {
      type: Number,
      default: 0,
    },

    views: {
      type: Number,
      default: 0,
    },

    author: {
      name: {
        type: String,
        default: 'Brij Patel',
      },

      email: {
        type: String,
        default: 'brij2608@gmail.com',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Auto-generate slug from title
blogPostSchema.pre('validate', function (next) {
  if (!this.slug && this.title) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  next();
});

// Auto-calculate reading time
blogPostSchema.pre('save', function (next) {
  if (this.content) {
    const wordsPerMinute = 200;
    const wordCount = this.content.trim().split(/\s+/).length;

    this.readTime = Math.max(1, Math.ceil(wordCount / wordsPerMinute));
  }

  next();
});

// Performance indexes
blogPostSchema.index({
  published: 1,
  createdAt: -1,
});

blogPostSchema.index({
  tags: 1,
});

const BlogPost = mongoose.model('BlogPost', blogPostSchema);

export default BlogPost;
