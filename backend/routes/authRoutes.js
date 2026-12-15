const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { loginSchema } = require('../validators/schemas');
const { getJwtSecret, requireAuth } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const router = express.Router();

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ username, active: true });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new AppError('Invalid credentials', 401);
    }

    const token = jwt.sign(
      {
        sub: user._id.toString(),
        username: user.username,
        role: user.role,
        profileId: user.profileId,
        name: user.name,
      },
      getJwtSecret(),
      { expiresIn: '12h' }
    );

    res.json({
      token,
      user: {
        username: user.username,
        role: user.role,
        profileId: user.profileId,
        name: user.name,
      },
    });
  })
);

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
