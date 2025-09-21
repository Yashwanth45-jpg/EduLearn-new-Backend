const express = require('express');
const multer = require('multer');

// MODIFIED: Import the addLessonToCourse function
const {
    createCourse,
    getMyCourses,
    getAllPublishedCourses,
    getCourseById,
    updateCourse,
    deleteCourse,
    addLessonToCourse ,
    deleteLesson// <-- Added this import
} = require('../Controllers/Course.controller');

// Assuming your middleware is named Auth.middleware.js
const { protect, instructor } = require('../Middleware/Auth.middleware');
const router = express.Router();

// Multer middleware using memory storage for buffer uploads (correct for ImageKit)
const upload = multer({ storage: multer.memoryStorage() });

// --- Base Routes (Unchanged) ---
router.route('/')
    .get(getAllPublishedCourses) 
    .post(protect, instructor, upload.single("thumbnailUrl"), createCourse); 

router.route('/mycourses')
    .get(protect, instructor, getMyCourses);

// --- Single Course Routes (Unchanged) ---
router.route('/:id')
    .get(getCourseById)
    .put(protect, instructor, updateCourse)
    .delete(protect, instructor, deleteCourse);

// --- NEW: Route for Adding a Lesson to a Course ---
router.post(
    '/:courseId/lessons', // The path your frontend is trying to reach
    protect,
    instructor,
    // Use .fields() to handle multiple named file inputs
    upload.fields([
        { name: 'video', maxCount: 1 },
        { name: 'materials', maxCount: 5 }
    ]),
    addLessonToCourse // The controller function to handle the logic
);

router.delete(
    '/:courseId/lessons/:lessonId',
    protect, instructor,
    deleteLesson
);


module.exports = router;
