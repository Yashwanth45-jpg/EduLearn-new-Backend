const mongoose = require('mongoose');
const { Schema } = mongoose;
const lessonSchema = require('./Lessons.models')

const courseSchema = new Schema({
    title: { type: String, required: true },
    description: { type: String },
    instructor: {
        type: Schema.Types.ObjectId,
        ref: 'User', // Creates a relationship to the User model
        required: true,
    },
    lessons: [lessonSchema], // Embeds an array of lesson documents
    category: { type: String },
    level: { type: String },
    thumbnailUrl: { type: String },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
}, { timestamps: true });

module.exports = mongoose.model('Course', courseSchema);