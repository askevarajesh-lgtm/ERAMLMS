const mongoose = require("mongoose");
require("dotenv").config();

// Use environment variable for MongoDB URI
const mongoURI = process.env.MONGODB_URI || 'mongodb+srv://sapteam_db_user:Eram2026@cluster0.mmeie4o.mongodb.net/Eramlms?appName=Cluster0';
console.log("MongoDB URI:", mongoURI); // Log the MongoDB URI for debugging

// Connect to MongoDB
const connection = mongoose.connect(mongoURI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

module.exports = {
    connection
};
