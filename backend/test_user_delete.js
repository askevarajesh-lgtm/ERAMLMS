const mongoose = require('mongoose'); 
require('dotenv').config({path: './.env'}); 
mongoose.connect(process.env.MONGODB_URI).then(async () => { 
  const User = require('./models/User'); 
  const existingUsers = await User.find({ role: 'employee' }).limit(3); 
  if(existingUsers.length > 0) { 
    console.log('Testing on user', existingUsers[0]._id); 
    try { 
      await User.findByIdAndUpdate(existingUsers[0]._id, { 
        $set: { lmsStatus: 'inactive' }, 
        $unset: { hcmId: 1 } 
      }); 
      console.log('Success'); 
    } catch(e) { 
      console.error('Caught exactly at:', e.stack); 
    } 
  } 
  process.exit(); 
}).catch(e => console.error(e));
