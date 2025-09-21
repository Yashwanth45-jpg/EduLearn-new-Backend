const express = require('express');
const router = express.Router();
const { deleteCourse } = require('../Controllers/Admin.controller');
const {
    getDashboardStats,
    getAllUsers,
    updateUserRole,
    deleteUser,
    getAllCoursesAdmin,
     getStudentCourses,      // 👈 Add new controller import
    getInstructorCourses
} = require('../Controllers/Admin.controller');
const { protect, admin } = require('../Middleware/Auth.middleware');

// All routes in this file are protected and require admin privileges.
router.use(protect, admin);

// Dashboard Routes
router.get('/stats', getDashboardStats);

// User Management Routes
router.get('/users', getAllUsers);
router.put('/users/:userId/role', updateUserRole);
router.delete('/users/:userId', deleteUser);

// Course Management Routes
router.get('/courses', getAllCoursesAdmin);
router.delete('/courses/:courseId', protect, admin, deleteCourse);

router.get('/users/:userId/enrolled-courses', getStudentCourses);
router.get('/users/:userId/created-courses', getInstructorCourses);

module.exports = router;
