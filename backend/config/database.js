// Mock database connection (no MongoDB required)
import { connectMockDB } from './mockDatabase.js';

const connectDB = async () => {
  try {
    await connectMockDB();
    console.log('✅ Mock Database Ready');
    console.log('📝 Using in-memory storage (data will be lost on restart)');
  } catch (error) {
    console.error('Error initializing mock database:', error);
    process.exit(1);
  }
};

export default connectDB;