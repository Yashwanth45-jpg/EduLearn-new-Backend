const Course = require('../models/Course.models'); // Adjust path if necessary
const Enrollment = require('../models/Enrollment.models');
const { uploadVideo, uploadFile, uploadDocument } = require('../service/Storage.service');


/**
 * @desc    Create a new course
 * @route   POST /api/courses
 * @access  Private/Instructor
 * @activity Day 8: Course creation form & Implement course API
 */
exports.createCourse = async (req, res) => {
    try {
        const { title, description, category, level } = req.body;
        if (!req.file) {
            return res.status(400).json({ message: "Image upload failed or missing. Check field name and use form-data!" });
        }

        const fileData = await uploadFile(req.file);
        const course = new Course({
            title,
            description,
            category,
            level,
            thumbnailUrl: fileData.url, // For "Add thumbnail upload"
            instructor: req.user._id, // Assign the logged-in instructor
        });

        const createdCourse = await course.save();
        res.status(201).json({
            msg: "Course Created Successfully",
            createdCourse
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

/**
 * @desc    Get all courses created by the logged-in instructor
 * @route   GET /api/courses/mycourses
 * @access  Private/Instructor
 */

exports.getMyCourses = async (req, res) => {
  try {
    // Find all courses by this instructor
    const courses = await Course.find({ instructor: req.user._id });

    // Aggregate student count PER course
    const studentCounts = await Enrollment.aggregate([
      { $match: { course: { $in: courses.map(c => c._id) } } },
      { $group: { _id: "$course", count: { $addToSet: "$student" } } }
    ]);
    const countMap = {};
    studentCounts.forEach(({ _id, count }) => {
      countMap[_id] = count.length;
    });

    // Attach studentCount to each course
    const coursesWithCounts = courses.map(course => ({
      ...course._doc,
      studentCount: countMap[course._id] || 0,
    }));

    // Still compute overall total students (unique across all courses)
    const uniqueStudents = await Enrollment.distinct('student', { course: { $in: courses.map(c => c._id) } });

    res.json({
      courses: coursesWithCounts,
      totalCourses: courses.length,
      totalStudents: uniqueStudents.length
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error" });
  }
};



/**
 * @desc    Get all PUBLISHED courses for the public listing page
 * @route   GET /api/courses
 * @access  Public
 * @activity Day 8: Create course listing page
 */
exports.getAllPublishedCourses = async (req, res) => {
    try {
        const courses = await Course.find({ status: 'published' }).populate('instructor', 'name');
        res.json(courses);
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
};

/**
 * @desc    Get a single course by its ID
 * @route   GET /api/courses/:id
 * @access  Public
 */
exports.getCourseById = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id).populate('instructor', 'name email');
        if (course) {
            res.json(course);
        } else {
            res.status(404).json({ message: "Course not found" });
        }
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
};

/**
 * @desc    Update a course
 * @route   PUT /api/courses/:id
 * @access  Private/Instructor
 * @activity Day 8: Implement editing and deletion, Add draft/published status toggle
 */
exports.updateCourse = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        // Check if the user trying to edit is the course instructor
        if (course.instructor.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "User not authorized to update this course" });
        }

        const { title, description, category, level, status, thumbnailUrl } = req.body;

        course.title = title || course.title;
        course.description = description || course.description;
        course.category = category || course.category;
        course.level = level || course.level;
        course.status = status || course.status; // This handles the status toggle
        course.thumbnailUrl = thumbnailUrl || course.thumbnailUrl;

        const updatedCourse = await course.save();
        res.json(updatedCourse);
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
};

/**
 * @desc    Delete a course
 * @route   DELETE /api/courses/:id
 * @access  Private/Instructor
 * @activity Day 8: Implement editing and deletion
 */
exports.deleteCourse = async (req, res) => {
  console.log(`[+] Received request to delete course with ID: ${req.params.id}`);
  try {
    console.log('[+] Finding course in the database...');
    const course = await Course.findById(req.params.id);

    if (!course) {
      console.log(`[-] Course with ID: ${req.params.id} not found.`);
      return res.status(404).json({ message: 'Course not found' });
    }
    console.log('[+] Course found.');

    // Verify that the person making the request is the instructor
    if (course.instructor.toString() !== req.user.id) {
      console.log('[-] Forbidden: User is not the instructor of this course.');
      return res.status(403).json({ message: 'User not authorized to delete this course' });
    }
    
    // Note: In a production app, you would also need to delete all associated 
    // videos and materials from ImageKit here using the ImageKit Admin API.

    console.log('[+] Attempting to delete the course from the database...');
    await course.deleteOne(); // This is for Mongoose v6+. If this fails, check your Mongoose version.
    console.log('[+] Course deleted successfully.');

    res.json({ message: 'Course removed successfully' });
  } catch (error) {
    // This will print the exact error to your backend terminal
    console.error("[-] CRITICAL ERROR while deleting course:", error); 
    res.status(500).json({ message: 'Server error' });
  }
};



exports.addLessonToCourse = async (req, res) => {
    const { courseId } = req.params;
    const { title, description } = req.body;

    console.log(`[+] Received request to add lesson to course: ${courseId}`);

    try {
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: 'Course not found' });
        }
        if (course.instructor.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Forbidden: You are not the instructor of this course.' });
        }
        if (!req.files || !req.files.video || !req.files.video[0]) {
            return res.status(400).json({ message: 'A video file is required for the lesson.' });
        }

        // --- Handle File Uploads to ImageKit ---
        
        // 1. Upload Video
        const videoFile = req.files.video[0];
        console.log(`[+] Attempting to upload video: ${videoFile.originalname}`);
        const videoUploadResult = await uploadVideo(videoFile);
        console.log(`[+] Video upload successful. URL: ${videoUploadResult.url}`);

        // 2. Upload Materials (if they exist)
        let uploadedMaterials = [];
        if (req.files.materials && req.files.materials.length > 0) {
            console.log(`[+] Attempting to upload ${req.files.materials.length} material(s).`);
            const materialUploadPromises = req.files.materials.map(file => uploadDocument(file));
            const materialUploadResults = await Promise.all(materialUploadPromises);
            
            uploadedMaterials = materialUploadResults.map((result, index) => ({
                fileName: req.files.materials[index].originalname,
                fileUrl: result.url,
            }));
            console.log('[+] Material uploads successful.');
        }

        // --- Create and Save New Lesson ---
        const newLesson = {
            title,
            description,
            videoUrl: videoUploadResult.url,
            materials: uploadedMaterials,
        };

        console.log('[+] Saving new lesson to the database...');
        course.lessons.push(newLesson);
        await course.save();
        console.log('[+] Lesson saved successfully.');

        // Send back the newly created lesson object
        res.status(201).json(course.lessons[course.lessons.length - 1]);

    } catch (error) {
        // This is the most important log. Check your backend terminal for this.
        console.error("[-] Error adding lesson:", error); 
        res.status(500).json({ message: 'Server error while adding lesson.', error: error.message });
    }
};


exports.deleteLesson = async (req, res) => {
    const { courseId, lessonId } = req.params;

    try {
        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: 'Course not found' });
        }
        
        // Security check: Ensure the person deleting is the course instructor
        if (course.instructor.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Forbidden: You are not the instructor of this course.' });
        }

        // Use Mongoose's .pull() method to remove the subdocument (lesson) from the array
        course.lessons.pull({ _id: lessonId });
        
        // Save the parent course document to persist the change
        await course.save();

        res.status(200).json({ message: 'Lesson deleted successfully' });

    } catch (error) {
        console.error("Error deleting lesson:", error);
        res.status(500).json({ message: 'Server error while deleting lesson.', error: error.message });
    }
};



// ... (your other controller functions like updateCourse, deleteCourse, etc.)

