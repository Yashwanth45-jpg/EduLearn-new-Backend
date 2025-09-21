const mongoose = require('mongoose');
const { Schema } = mongoose;

const LessonSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  videoUrl: { type: String, required: true },
  materials: [{
    fileName: String,
    fileUrl: String,
  }],
}, { timestamps: true });

module.exports = LessonSchema;