const jwt = require('jsonwebtoken')
const userModel = require('../models/User.models')

//par bar bar token check karna bahut hecktike hai isliye hame middleware folder banathe hai

async function protect(req, res, next) {

    console.log('Cookies received by backend:', req.cookies);

    const token = req.cookies.token;

    if(!token) {
        return res.status(401).json({
            msg:"Unauthorized access, pls login!!"
        })
    }

    //we will first verify kya token hamne create kiya hai 
    //aur koi dusra server create kiya hai

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY)
        const user = await userModel.findOne({
            _id:decoded.id
        })

        req.user = user;
        next();
    }
    catch(err) {
        return res.status(401).json({
            msg:"token not from our server"
        })
    }

}

const instructor = (req, res, next) => {
    console.log(`Checking instructor access for user:`, req.user); 
    if (req.user && req.user.role === 'instructor') {
        next();
    } else {
        res.status(403).json({ message: 'Not authorized as an instructor' });
    }
};
const student = (req, res, next) => {
    if (req.user && req.user.role === 'student') {
        next();
    } else {
        res.status(403).json({ message: 'Not authorized as a student' });
    }
};

const admin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        next();
    } else {
        res.status(403).json({ message: 'Not authorized as an admin' });
    }
};

// --- UPDATE EXPORTS ---
module.exports = { protect, instructor, student, admin };