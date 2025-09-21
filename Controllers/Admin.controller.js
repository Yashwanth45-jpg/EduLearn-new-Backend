const User = require('../models/User.models');
const Course = require('../models/Course.models');
const Enrollment = require('../models/Enrollment.models');

// Dashboard stats
exports.getDashboardStats = async (req, res) => {
  try {
    const [userCount, courseCount, enrollmentCount] = await Promise.all([
      User.countDocuments(),
      Course.countDocuments(),
      Enrollment.countDocuments()
    ]);
    res.json({ users: userCount, courses: courseCount, enrollments: enrollmentCount });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// All admin users
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    console.error("Error fetching all users:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Update user role
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    if (!['student', 'instructor', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role specified.' });
    }
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.role = role;
    await user.save();
    const updatedUser = user.toObject();
    delete updatedUser.password;
    res.json({ message: `User role updated to ${role}`, user: updatedUser });
  } catch (error) {
    console.error("Error updating user role:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Delete user
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    // (Optional: Remove enrollments/courses here)
    await user.deleteOne();
    res.json({ message: "User removed successfully" });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Admin: Get all courses (with instructor name/email)
exports.getAllCoursesAdmin = async (req, res) => {
  try {
    const courses = await Course.find()
      .populate('instructor', 'name email role')
      .sort({ createdAt: -1 });
    res.json(courses);
  } catch (error) {
    console.error("Error fetching all courses for admin:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Delete course by admin (plus enrollments cleanup)
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });
    await Enrollment.deleteMany({ course: course._id });
    await course.deleteOne();
    res.json({ message: 'Course and all associated enrollments have been removed successfully.' });
  } catch (error) {
    console.error("Error deleting course by admin:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get ALL courses a student is enrolled in
exports.getStudentCourses = async (req, res) => {
  try {
    const { userId } = req.params;
    const enrollments = await Enrollment.find({ student: userId }).populate('course');
    if (!enrollments) return res.json([]);
    const courses = enrollments.map(e => e.course);
    res.json(courses);
  } catch (error) {
    console.error("Error fetching student's enrolled courses:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// Get ALL courses an instructor has created
exports.getInstructorCourses = async (req, res) => {
  try {
    const { userId } = req.params;
    const courses = await Course.find({ instructor: userId });
    res.json(courses);
  } catch (error) {
    console.error("Error fetching instructor's created courses:", error);
    res.status(500).json({ message: 'Server Error' });
  }
};
