const imageKit = require('imagekit');
require('dotenv').config();
const mongoose  = require('mongoose')


var imagekit = new imageKit({
    publicKey : process.env.IMAGEKIT_PUBLIC_KEY,
    privateKey : process.env.IMAGEKIT_PRIVATE_KEY,
    urlEndpoint : process.env.IMAGEKIT_URL_ENDPOINT
});

function uploadFile(file) {
    //jab hame file ko upload hone mai kitna time lagtha hai ye batanahi hota then ham ye promise ka use karthe hai 
    return new Promise((resolve, reject)=>{
        imagekit.upload({
            file:file.buffer,
            //fileName:Math.random().toString(36).substring(7),
            fileName:new mongoose.Types.ObjectId().toString(),
            folder:"EduLearn-ImagesThumnails"
        },(err, res)=>{
            if(err){
                reject(err);
            }
            else {
                resolve(res);
            }
        })
    })
}

function uploadVideo(file) {
    return new Promise((resolve, reject) => {
        imagekit.upload({
            file: file.buffer,
            fileName: new mongoose.Types.ObjectId().toString(),
            folder: "EduLearn-Videos", // A separate folder for videos
            resourceType: "video" // Specify resource type for potential video optimizations
        }, (err, res) => {
            if (err) {
                return reject(err);
            }
            resolve(res);
        });
    });
}

function uploadDocument(file) {
    return new Promise((resolve, reject) => {
        imagekit.upload({
            file: file.buffer,
            fileName: file.originalname, // Keep the original filename for documents
            useUniqueFileName: false, // Prevent ImageKit from adding random chars
            folder: "EduLearn-Documents" // A separate folder for documents
        }, (err, res) => {
            if (err) {
                return reject(err);
            }
            resolve(res);
        });
    });
}

module.exports = {uploadFile, uploadVideo, uploadDocument};
