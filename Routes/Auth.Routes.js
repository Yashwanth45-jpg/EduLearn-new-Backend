const express  = require('express')
const {registerController,loginController,logoutController, getProfile} = require('../Controllers/Auth.controller');
const {protect} = require('../Middleware/Auth.middleware');
const router = express.Router();


router.post('/register', registerController);
router.post('/login', loginController);
router.post('/logout', logoutController);
router.get('/profile', protect, getProfile);

module.exports = router