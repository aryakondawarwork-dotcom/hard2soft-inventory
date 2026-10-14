/**
 * Hard2Soft Authentication & Authorization Service
 * 
 * Strict role-based security: Owner and Employee.
 * Passwords hashed with bcrypt; sessions authenticated via JWT tokens.
 */

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'hard2soft_super_secure_jwt_secret_key_2026';
const TOKEN_EXPIRY = '24h';

// Initial Users
const DEFAULT_USERS = [
  {
    id: 'user_owner',
    username: 'owner@hard2soft.com',
    name: 'Hard2Soft Owner',
    role: 'owner',
    passwordHash: bcrypt.hashSync(process.env.OWNER_PASSWORD || 'Hard2Soft@Owner2026', 10)
  },
  {
    id: 'user_employee',
    username: 'employee@hard2soft.com',
    name: 'Operations Employee',
    role: 'employee',
    passwordHash: bcrypt.hashSync(process.env.EMPLOYEE_PASSWORD || 'Hard2Soft@Staff2026', 10)
  }
];

export class AuthService {
  constructor(users = DEFAULT_USERS) {
    this.users = users;
  }

  /**
   * Authenticate user with username and password
   */
  async login(username, password) {
    if (!username || !password) {
      throw new Error('Username and password are required');
    }

    const cleanUsername = String(username).trim().toLowerCase();
    const user = this.users.find(u => u.username.toLowerCase() === cleanUsername);

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new Error('Invalid credentials');
    }

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRY }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      }
    };
  }

  /**
   * Express middleware to verify JWT
   */
  authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({ error: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(403).json({ error: 'Invalid or expired token' });
      }
      req.user = decoded;
      next();
    });
  }

  /**
   * Express middleware to restrict to Owner only
   */
  requireOwner(req, res, next) {
    if (!req.user || req.user.role !== 'owner') {
      return res.status(403).json({
        error: 'Forbidden: Owner role required for this action',
        role: req.user ? req.user.role : 'unauthenticated'
      });
    }
    next();
  }
}
