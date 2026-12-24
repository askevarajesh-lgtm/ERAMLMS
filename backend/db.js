const mongoose = require("mongoose");
require("dotenv").config();

// Use environment variable for MongoDB URI
const mongoURI = process.env.MONGODB_URI || "mongodb+srv://askevarajesh_db_user:yFkUj3gZSbarYGNa@eramlms.t2orssn.mongodb.net/EramLms"; // Fallback to a default URI if not set
console.log("MongoDB URI:", mongoURI); // Log the MongoDB URI for debugging

// Connect to MongoDB
const connection = mongoose.connect(mongoURI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
});

module.exports = {
    connection
};
