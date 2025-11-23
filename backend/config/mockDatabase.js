// In-memory mock database (no MongoDB required)
// Data is stored in memory and lost when server restarts

class MockDatabase {
    constructor() {
        this.users = new Map();
        this.kycData = new Map();
        this.riskProfiles = new Map();
        this.plans = new Map();
        this.nextId = 1;
    }

    // Generate a unique ID
    generateId() {
        return `mock_${this.nextId++}`;
    }

    // User operations
    createUser(userData) {
        const id = this.generateId();
        const user = {
            _id: id,
            ...userData,
            createdAt: new Date(),
            updatedAt: new Date(),
            loginAttempts: 0,
            isLocked: false
        };
        this.users.set(id, user);
        return user;
    }

    findUserById(id) {
        return this.users.get(id) || null;
    }

    findUserByEmail(email) {
        for (const user of this.users.values()) {
            if (user.email === email) {
                return user;
            }
        }
        return null;
    }

    findUserByMobile(mobile) {
        for (const user of this.users.values()) {
            if (user.mobile === mobile) {
                return user;
            }
        }
        return null;
    }

    findUserByEmailOrMobile(identifier) {
        for (const user of this.users.values()) {
            if (user.email === identifier || user.mobile === identifier) {
                return user;
            }
        }
        return null;
    }

    updateUser(id, updates) {
        const user = this.users.get(id);
        if (!user) return null;

        const updatedUser = {
            ...user,
            ...updates,
            updatedAt: new Date()
        };
        this.users.set(id, updatedUser);
        return updatedUser;
    }

    deleteUser(id) {
        return this.users.delete(id);
    }

    // Get all users (for debugging)
    getAllUsers() {
        return Array.from(this.users.values());
    }

    // Clear all data
    clearAll() {
        this.users.clear();
        this.kycData.clear();
        this.riskProfiles.clear();
        this.plans.clear();
        this.nextId = 1;
    }
}

// Create a singleton instance
const mockDB = new MockDatabase();

// Mock connection function (replaces MongoDB connection)
export const connectMockDB = async () => {
    console.log('📦 Using In-Memory Mock Database (No MongoDB required)');
    console.log('⚠️  Note: Data will be lost when server restarts');
    return Promise.resolve();
};

export default mockDB;
