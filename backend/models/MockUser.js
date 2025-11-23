import bcrypt from 'bcryptjs';
import mockDB from '../config/mockDatabase.js';

// Mock User Model (replaces Mongoose User model)
class MockUser {
    static async create(userData) {
        // Hash password before storing
        if (userData.password) {
            const salt = await bcrypt.genSalt(10);
            userData.password = await bcrypt.hash(userData.password, salt);
        }

        // Set defaults
        const user = {
            name: userData.name,
            email: userData.email,
            mobile: userData.mobile,
            password: userData.password,
            role: userData.role || 'user',
            emailVerified: userData.emailVerified !== undefined ? userData.emailVerified : false,
            mobileVerified: userData.mobileVerified !== undefined ? userData.mobileVerified : false,
            kycStatus: userData.kycStatus || 'pending',
            currentStep: userData.currentStep || 'signup',
            kycSubStep: userData.kycSubStep || null,
            kycSubStepStatus: userData.kycSubStepStatus || {},
            flags: userData.flags || {},
            loginAttempts: 0,
            isLocked: false,
            passwordResetToken: null,
            passwordResetExpires: null
        };

        return mockDB.createUser(user);
    }

    static async findOne(query) {
        if (query.$or) {
            // Handle $or queries (email or mobile)
            for (const condition of query.$or) {
                if (condition.email) {
                    const user = mockDB.findUserByEmail(condition.email);
                    if (user) return new MockUserInstance(user);
                }
                if (condition.mobile) {
                    const user = mockDB.findUserByMobile(condition.mobile);
                    if (user) return new MockUserInstance(user);
                }
            }
            return null;
        }

        if (query.email) {
            const user = mockDB.findUserByEmail(query.email);
            return user ? new MockUserInstance(user) : null;
        }

        if (query.mobile) {
            const user = mockDB.findUserByMobile(query.mobile);
            return user ? new MockUserInstance(user) : null;
        }

        if (query.passwordResetToken) {
            for (const user of mockDB.getAllUsers()) {
                if (user.passwordResetToken === query.passwordResetToken) {
                    // Check if token is expired
                    if (query.passwordResetExpires && query.passwordResetExpires.$gt) {
                        if (user.passwordResetExpires > query.passwordResetExpires.$gt) {
                            return new MockUserInstance(user);
                        }
                    } else {
                        return new MockUserInstance(user);
                    }
                }
            }
            return null;
        }

        return null;
    }

    static async findById(id) {
        const user = mockDB.findUserById(id);
        return user ? new MockUserInstance(user) : null;
    }
}

// Mock User Instance (mimics Mongoose document)
class MockUserInstance {
    constructor(userData) {
        Object.assign(this, userData);
    }

    // Compare password
    async comparePassword(candidatePassword) {
        return bcrypt.compare(candidatePassword, this.password);
    }

    // Increment login attempts
    async incLoginAttempts() {
        this.loginAttempts += 1;
        if (this.loginAttempts >= 5) {
            this.isLocked = true;
        }
        return mockDB.updateUser(this._id, {
            loginAttempts: this.loginAttempts,
            isLocked: this.isLocked
        });
    }

    // Reset login attempts
    async resetLoginAttempts() {
        this.loginAttempts = 0;
        this.isLocked = false;
        return mockDB.updateUser(this._id, {
            loginAttempts: 0,
            isLocked: false
        });
    }

    // Save changes
    async save() {
        // Hash password if it was changed
        if (this.password && !this.password.startsWith('$2')) {
            const salt = await bcrypt.genSalt(10);
            this.password = await bcrypt.hash(this.password, salt);
        }

        const { _id, ...updates } = this;
        return mockDB.updateUser(_id, updates);
    }

    // Populate (mock - just returns this)
    populate() {
        return this;
    }

    // Select (mock - returns this, but in real Mongoose it would include/exclude fields)
    select(fields) {
        return this;
    }
}

export { MockUser as User };
