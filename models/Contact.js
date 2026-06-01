import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    Name: { type: String, required: true, trim: true, maxlength: 100 },
    Email: {
      type: String,
      required: true,
      trim: true,
      match: [/^[^@]+@[^@]+\.[^@]+$/, 'Please fill valid email address'],
      maxlength: 200,
    },
    Message: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
export default User;
