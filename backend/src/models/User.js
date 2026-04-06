// src/models/User.js - FIXED VERSION
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const USERS_FILE = path.join(__dirname, '../data/users.json');

class User {
  // ==================== FILE OPERATIONS ====================
  
  static _ensureDataDir() {
    const dataDir = path.dirname(USERS_FILE);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
  }

  static findAll() {
    try {
      this._ensureDataDir();
      if (!fs.existsSync(USERS_FILE)) {
        return [];
      }
      const data = fs.readFileSync(USERS_FILE, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading users file:', error.message);
      return [];
    }
  }

  static save(users) {
    try {
      this._ensureDataDir();
      fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
      return true;
    } catch (error) {
      console.error('Error saving users file:', error.message);
      return false;
    }
  }

  // ==================== CREATE OPERATIONS ====================
  
  static async create(userData) {
    const users = this.findAll();
    
    // Check for existing user
    const existingUser = users.find(u => u.email === userData.email || u.username === userData.username);
    if (existingUser) {
      if (existingUser.email === userData.email) {
        throw new Error('Email already registered');
      }
      if (existingUser.username === userData.username) {
        throw new Error('Username already taken');
      }
    }

    // Validate required fields
    if (!userData.email || !userData.username || !userData.password) {
      throw new Error('Email, username and password are required');
    }

    if (userData.password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10);
    
    // Generate unique ID
    const maxId = users.length > 0 ? Math.max(...users.map(u => parseInt(u.id) || 0)) : 0;
    
    const newUser = {
      id: String(maxId + 1),
      username: userData.username.toLowerCase(),
      email: userData.email.toLowerCase(),
      password: hashedPassword,
      name: userData.name || userData.username,
      fullName: userData.fullName || userData.name || userData.username,
      role: userData.role || 'user',
      department: userData.department || '',
      plant: userData.plant || 'Both',
      phone: userData.phone || '',
      isActive: true,
      isLocked: false,
      lastLogin: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    users.push(newUser);
    this.save(users);
    
    const { password, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  }

  // ==================== READ OPERATIONS ====================
  
  static async findByEmail(email) {
    const users = this.findAll();
    return users.find(u => u.email === email?.toLowerCase());
  }

  static async findByUsername(username) {
    const users = this.findAll();
    return users.find(u => u.username === username?.toLowerCase());
  }

  static async findByEmailOrUsername(identifier) {
    const users = this.findAll();
    const lowerIdentifier = identifier?.toLowerCase();
    return users.find(u => u.email === lowerIdentifier || u.username === lowerIdentifier);
  }

  static async findById(id) {
    const users = this.findAll();
    return users.find(u => String(u.id) === String(id));
  }

  static async findAllByRole(role) {
    const users = this.findAll();
    return users.filter(u => u.role === role);
  }

  static async findAllByPlant(plant) {
    const users = this.findAll();
    return users.filter(u => u.plant === plant || u.plant === 'Both');
  }

  static async findAllActive() {
    const users = this.findAll();
    return users.filter(u => u.isActive === true);
  }

  // ==================== UPDATE OPERATIONS ====================
  
  static async update(id, updateData) {
    const users = this.findAll();
    const index = users.findIndex(u => String(u.id) === String(id));
    
    if (index === -1) {
      throw new Error('User not found');
    }

    // Don't allow changing certain fields
    delete updateData.id;
    delete updateData.createdAt;

    // Hash password if provided
    if (updateData.password) {
      if (updateData.password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }
      updateData.password = await bcrypt.hash(updateData.password, 10);
    }

    // Normalize email and username
    if (updateData.email) updateData.email = updateData.email.toLowerCase();
    if (updateData.username) updateData.username = updateData.username.toLowerCase();

    users[index] = { 
      ...users[index], 
      ...updateData,
      updatedAt: new Date().toISOString()
    };
    
    this.save(users);
    
    const { password, ...userWithoutPassword } = users[index];
    return userWithoutPassword;
  }

  static async updateLastLogin(id) {
    const users = this.findAll();
    const index = users.findIndex(u => String(u.id) === String(id));
    
    if (index !== -1) {
      users[index].lastLogin = new Date().toISOString();
      this.save(users);
    }
  }

  static async updatePassword(id, newPassword) {
    if (!newPassword || newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }
    
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    return this.update(id, { password: hashedPassword });
  }

  // ==================== DELETE OPERATIONS ====================
  
  static async delete(id) {
    const users = this.findAll();
    const userToDelete = users.find(u => String(u.id) === String(id));
    
    if (!userToDelete) {
      throw new Error('User not found');
    }
    
    const filteredUsers = users.filter(u => String(u.id) !== String(id));
    this.save(filteredUsers);
    return true;
  }

  static async deleteAll() {
    this.save([]);
    return true;
  }

  // ==================== STATUS OPERATIONS ====================
  
  static async toggleActive(id) {
    const users = this.findAll();
    const index = users.findIndex(u => String(u.id) === String(id));
    
    if (index === -1) {
      throw new Error('User not found');
    }
    
    users[index].isActive = !users[index].isActive;
    users[index].updatedAt = new Date().toISOString();
    this.save(users);
    
    const { password, ...userWithoutPassword } = users[index];
    return userWithoutPassword;
  }

  static async toggleLock(id) {
    const users = this.findAll();
    const index = users.findIndex(u => String(u.id) === String(id));
    
    if (index === -1) {
      throw new Error('User not found');
    }
    
    users[index].isLocked = !users[index].isLocked;
    users[index].updatedAt = new Date().toISOString();
    this.save(users);
    
    const { password, ...userWithoutPassword } = users[index];
    return userWithoutPassword;
  }

  static async updateRole(id, role) {
    const validRoles = ['user', 'supervisor', 'manager', 'admin'];
    if (!validRoles.includes(role)) {
      throw new Error(`Invalid role. Must be one of: ${validRoles.join(', ')}`);
    }
    
    return this.update(id, { role });
  }

  // ==================== AUTHENTICATION ====================
  
  static async validatePassword(user, password) {
    if (!user || !user.password) return false;
    return await bcrypt.compare(password, user.password);
  }

  static async authenticate(identifier, password) {
    const user = await this.findByEmailOrUsername(identifier);
    
    if (!user) {
      return { success: false, message: 'Invalid credentials' };
    }
    
    if (!user.isActive) {
      return { success: false, message: 'Account is disabled' };
    }
    
    if (user.isLocked) {
      return { success: false, message: 'Account is locked' };
    }
    
    const isValid = await this.validatePassword(user, password);
    
    if (!isValid) {
      return { success: false, message: 'Invalid credentials' };
    }
    
    await this.updateLastLogin(user.id);
    
    const { password: _, ...userWithoutPassword } = user;
    return { success: true, user: userWithoutPassword };
  }

  // ==================== STATISTICS ====================
  
  static async getStats() {
    const users = this.findAll();
    const now = new Date();
    const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30));
    
    return {
      total: users.length,
      active: users.filter(u => u.isActive).length,
      inactive: users.filter(u => !u.isActive).length,
      locked: users.filter(u => u.isLocked).length,
      byRole: {
        admin: users.filter(u => u.role === 'admin').length,
        manager: users.filter(u => u.role === 'manager').length,
        supervisor: users.filter(u => u.role === 'supervisor').length,
        user: users.filter(u => u.role === 'user').length
      },
      byPlant: {
        P1: users.filter(u => u.plant === 'P1').length,
        P2: users.filter(u => u.plant === 'P2').length,
        Both: users.filter(u => u.plant === 'Both').length
      },
      recentRegistrations: users.filter(u => new Date(u.createdAt) > thirtyDaysAgo).length,
      lastActive: users.filter(u => u.lastLogin).sort((a, b) => new Date(b.lastLogin) - new Date(a.lastLogin)).slice(0, 5)
    };
  }

  // ==================== SEARCH OPERATIONS ====================
  
  static async search(query) {
    const users = this.findAll();
    const lowerQuery = query.toLowerCase();
    
    return users.filter(u => 
      u.username?.toLowerCase().includes(lowerQuery) ||
      u.email?.toLowerCase().includes(lowerQuery) ||
      u.name?.toLowerCase().includes(lowerQuery) ||
      u.department?.toLowerCase().includes(lowerQuery)
    );
  }

  static async findByDepartment(department) {
    const users = this.findAll();
    return users.filter(u => u.department === department);
  }

  // ==================== BULK OPERATIONS ====================
  
  static async bulkCreate(usersData) {
    const results = {
      success: [],
      failed: []
    };
    
    for (const userData of usersData) {
      try {
        const user = await this.create(userData);
        results.success.push(user);
      } catch (error) {
        results.failed.push({ data: userData, error: error.message });
      }
    }
    
    return results;
  }

  static async bulkUpdate(ids, updateData) {
    const results = {
      success: [],
      failed: []
    };
    
    for (const id of ids) {
      try {
        const user = await this.update(id, updateData);
        results.success.push(user);
      } catch (error) {
        results.failed.push({ id, error: error.message });
      }
    }
    
    return results;
  }

  static async bulkDelete(ids) {
    const users = this.findAll();
    const filteredUsers = users.filter(u => !ids.includes(String(u.id)));
    this.save(filteredUsers);
    return { deleted: users.length - filteredUsers.length };
  }
}

module.exports = User;