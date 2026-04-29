const User = require('../models/User');

class UserRepository {
  static async findById(id) {
    return User.findById(id);
  }

  static async findByEmail(email) {
    return User.findOne({ email: email.toLowerCase() });
  }

  static async create(userData) {
    return User.create(userData);
  }

  static async countDocuments(query = {}) {
    return User.countDocuments(query);
  }

  static async findLockedAccounts(date) {
    return User.countDocuments({ lockUntil: { $gt: date } });
  }

  static async findActiveUsers(since) {
    return User.countDocuments({ lastLogin: { $gte: since } });
  }

  static async updateRole(userId, role) {
    const user = await User.findById(userId);
    if (!user) return null;
    const previousRole = user.role;
    user.role = role;
    await user.save();
    return { user, previousRole };
  }

  static async updatePermissions(userId, permissions) {
    const user = await User.findById(userId);
    if (!user) return null;
    const previousPermissions = user.permissions;
    user.permissions = permissions;
    await user.save();
    return { user, previousPermissions };
  }

  static async unlockAccount(userId) {
    const user = await User.findById(userId);
    if (!user) return null;
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
    return user;
  }

  static async lockAccount(userId, durationMs = 24 * 60 * 60 * 1000) {
    const user = await User.findById(userId);
    if (!user) return null;
    user.lockUntil = new Date(Date.now() + durationMs);
    await user.save();
    return user;
  }

  static async findWithResetToken() {
    return User.find({
      resetPasswordToken: { $ne: null },
      resetPasswordExpires: { $gt: Date.now() }
    });
  }
}

module.exports = UserRepository;
