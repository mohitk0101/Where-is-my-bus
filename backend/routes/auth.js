const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Generate OTP
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Create JWT token
function createToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Send OTP (Mock implementation - replace with SMS service)
router.post('/send-otp', async (req, res) => {
  try {
    const { phone } = req.body;
    
    if (!phone || phone.length < 10) {
      return res.status(400).json({ 
        success: false,
        message: 'Valid phone number required' 
      });
    }
    
    let user = await User.findOne({ phone });
    if (!user) {
      // Auto-create driver account for new phone numbers
      user = await User.create({ 
        phone, 
        role: 'driver',
        name: `Driver ${phone.slice(-4)}`
      });
    }
    
    const otp = generateOTP();
    user._otp = otp;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save();
    
    // In production: Send via SMS provider (Twilio, etc.)
    console.log('📱 OTP for', phone, ':', otp);
    
    return res.json({ 
      success: true,
      message: 'OTP sent successfully',
      otp: process.env.NODE_ENV === 'development' ? otp : undefined // Only show in dev
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Failed to send OTP' 
    });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, otp } = req.body;
    
    const user = await User.findOne({ phone });
    if (!user) {
      return res.status(400).json({ 
        success: false,
        message: 'User not found' 
      });
    }
    
    if (!user._otp || user._otp !== otp) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid OTP' 
      });
    }
    
    if (user.otpExpiry && user.otpExpiry < new Date()) {
      return res.status(400).json({ 
        success: false,
        message: 'OTP expired' 
      });
    }
    
    // Clear OTP
    user._otp = undefined;
    user.otpExpiry = undefined;
    await user.save();
    
    const token = createToken(user);
    
    return res.json({ 
      success: true,
      token, 
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        assignedBus: user.assignedBus
      }
    });
  } catch (error) {
    console.error('Verify OTP error:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Verification failed' 
    });
  }
});

// Email/Password login (for admin and public users)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email) {
      return res.status(400).json({ 
        success: false,
        message: 'Email required' 
      });
    }
    
    let user = await User.findOne({ email });
    
    // For demo: auto-create user if not exists
    if (!user) {
      const role = email.includes('admin') ? 'admin' : 'public';
      const hashedPassword = password ? await bcrypt.hash(password, 10) : undefined;
      
      user = await User.create({ 
        email,
        name: email.split('@')[0],
        role,
        passwordHash: hashedPassword
      });
    }
    
    // For demo: skip password check if no password set
    if (user.passwordHash && password) {
      const isValid = await bcrypt.compare(password, user.passwordHash);
      if (!isValid) {
        return res.status(400).json({ 
          success: false,
          message: 'Invalid credentials' 
        });
      }
    }
    
    const token = createToken(user);
    
    return res.json({ 
      success: true,
      token, 
      role: user.role,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ 
      success: false,
      message: 'Login failed' 
    });
  }
});

// Get current user
router.get('/me', require('../middleware/auth'), async (req, res) => {
  const user = await User.findById(req.userId)
    .select('-passwordHash -_otp')
    .populate('assignedBus');
    
  res.json({ 
    success: true,
    user 
  });
});

module.exports = router;