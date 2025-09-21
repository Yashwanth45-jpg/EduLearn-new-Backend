const express = require('express');
const router = express.Router();
const { protect, student } = require('../Middleware/Auth.middleware'); // Make sure you have role middleware
const {
    enrollInCourse,
    getMyEnrollments,
    getEnrollmentStatus,
    markLessonComplete
} = require('../Controllers/Enrollment.controller');

router.route('/my-enrollments').get(protect, student, getMyEnrollments);
router.route('/status/:courseId').get(protect, student, getEnrollmentStatus);
router.route('/:courseId').post(protect, student, enrollInCourse);
router.route('/:courseId/lessons/:lessonId/complete').post(protect, student, markLessonComplete);

module.exports = router;