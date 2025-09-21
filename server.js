const app = require('./src/app');
const ConnectToDb = require('./src/db/db');
require('dotenv').config();

ConnectToDb();



app.listen(3000, ()=>{
    console.log('Server Running at Port 3000');
})