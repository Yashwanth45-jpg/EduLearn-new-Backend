const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User.models'); // Adjust path to your User model if needed

// Load environment variables
require('dotenv').config();


const createAdmin = async () => {
  // Check if all necessary environment variables are set
  if (!process.env.MONGODB_URL || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    console.error("Error: Please make sure MONGODB_URI, ADMIN_EMAIL, and ADMIN_PASSWORD are set in your .env file.");
    process.exit(1); // Exit with an error code
  }

  try {
    // Connect to the database
    await mongoose.connect(process.env.MONGODB_URL);
    console.log("Database connected successfully.");

    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    // Check if the admin user already exists
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      // If the user exists, ensure they have the admin role
      if (existingAdmin.role !== 'admin') {
        existingAdmin.role = 'admin';
        await existingAdmin.save();
        console.log(`User ${adminEmail} already existed and has been updated to an admin.`);
      } else {
        console.log(`Admin user ${adminEmail} already exists.`);
      }
    } else {
      // If the user does not exist, create a new one
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      await User.create({
        name: 'Admin',
        email: adminEmail,
        password: hashedPassword,
        role: 'admin'
      });
      console.log(`Admin user ${adminEmail} created successfully!`);
    }
  } catch (error) {
    console.error("An error occurred:", error);
  } finally {
    // Disconnect from the database
    await mongoose.disconnect();
    console.log("Database connection closed.");
  }
};

// Run the function
createAdmin();