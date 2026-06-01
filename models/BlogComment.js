import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BlogPost',
      required: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    approved: { type: Boolean, default: false }, // moderate before showing
  },
  { timestamps: true }
);

commentSchema.index({ postId: 1, approved: 1 });

const Comment = mongoose.model('Comment', commentSchema);
export default Comment;
