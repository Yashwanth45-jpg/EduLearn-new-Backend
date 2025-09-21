const mongoose = require('mongoose');

const enrollmentSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true,
  },
  completedLessons: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course.lessons' // Refers to the subdocument ID
  }],
  progressPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
  },
  completedAt: { // The date the course was fully completed
    type: Date,
  },
}, { timestamps: true });

// Prevent a student from enrolling in the same course more than once
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

module.exports = Enrollment;