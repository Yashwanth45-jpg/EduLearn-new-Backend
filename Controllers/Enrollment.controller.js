const Enrollment = require('../models/Enrollment.models');
const Course = require('../models/Course.models');

exports.enrollInCourse = async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const studentId = req.user._id;

    const course = await Course.findById(courseId);
    if (!course || course.status !== 'published') {
      return res.status(404).json({ message: 'Course not found or not published' });
    }
    
    const alreadyEnrolled = await Enrollment.findOne({ student: studentId, course: courseId });
    if (alreadyEnrolled) {
      return res.status(400).json({ message: 'Already enrolled in this course' });
    }

    const enrollment = await Enrollment.create({ student: studentId, course: courseId });
    res.status(201).json(enrollment);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};

exports.getMyEnrollments = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ student: req.user._id })
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name' }
      });
      
    res.json(enrollments);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

exports.getEnrollmentStatus = async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId });
    if (enrollment) {
      res.json(enrollment);
    } else {
      // It's better to return null with a 200 OK than a 404 for a status check
      res.json(null); 
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

exports.markLessonComplete = async (req, res) => {
  const { courseId, lessonId } = req.params;
  const studentId = req.user._id;

  try {
    const enrollment = await Enrollment.findOne({ student: studentId, course: courseId });
    if (!enrollment) {
      return res.status(404).json({ message: 'Not enrolled in this course' });
    }

    const course = await Course.findById(courseId);
    if (!course || course.lessons.length === 0) {
      return res.status(404).json({ message: 'Course or lessons not found' });
    }
    
    // Add lesson to completedLessons if it's not already there
    const isAlreadyCompleted = enrollment.completedLessons.some(id => id.toString() === lessonId);
    if (!isAlreadyCompleted) {
      enrollment.completedLessons.push(lessonId);
    }

    // Recalculate progress
    const totalLessons = course.lessons.length;
    const completedCount = enrollment.completedLessons.length;
    enrollment.progressPercentage = (completedCount / totalLessons) * 100;
    
    if (enrollment.progressPercentage >= 100) {
      enrollment.completedAt = Date.now();
    }

    await enrollment.save();
    res.json(enrollment);
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
};