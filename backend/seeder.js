const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

// Load .env file from root directory
dotenv.config({ path: path.resolve(__dirname, '.env') });

// Import User model
const User = require('./models/User');

// Connect to MongoDB
const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI;
    if (!uri) {
      throw new Error('❌ MONGODB_URI is missing in .env file.');
    }
    await mongoose.connect(uri);
    console.log('✅ MongoDB connected successfully.\n');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

// Admin users to create
const adminUsers = [
  {
    name: 'Admin',
    email: 'abdul@beautycare.com',
    password: 'admin123',
    role: 'admin',
    phone: '+1-555-0001',
  },
  {
    name: 'Sales User',
    email: 'sales@beautycare.com',
    password: 'manager123',
    role: 'admin',
    phone: '+1-555-0002',
  },
];

// Create admin users
// In seeder.js - FIXED VERSION:
const createAdminUsers = async () => {
  try {
    await connectDB();

    for (const adminData of adminUsers) {
      const exists = await User.findOne({ email: adminData.email });
      if (exists) {
        console.log(`⚠️  ${adminData.email} already exists. Skipping...`);
        continue;
      }

      // REMOVE manual hashing - let the User model handle it
      const newAdmin = new User(adminData); // ← Just pass plain password
      await newAdmin.save(); // ← Let pre('save') middleware hash it once
      console.log(`✅ Created admin: ${adminData.name} (${adminData.email})`);
    }

    console.log('\n🎉 Admin users have been successfully created!');
    // ... rest of code
  } catch (error) {
    console.error('❌ Error creating admin users:', error);
  }
};

// Delete admin users
const deleteAdminUsers = async () => {
  try {
    await connectDB();
    const result = await User.deleteMany({
      email: { $in: ['admin@beautycare.com', 'manager@beautycare.com'] },
    });
    console.log(`🗑️  Deleted ${result.deletedCount} admin users.`);
  } catch (error) {
    console.error('❌ Error deleting admin users:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
};

// Handle CLI commands
const command = process.argv[2];

if (command === '--create' || command === '-c') {
  createAdminUsers();
} else if (command === '--delete' || command === '-d') {
  deleteAdminUsers();
} else {
  console.log(`
Usage:
  node seeder.js --create   Create admin users
  node seeder.js --delete   Delete admin users
`);
  process.exit(1);
}
