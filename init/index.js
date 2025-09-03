const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const { init } = require("../models/review.js");

main()
    .then(() => {
        console.log("Connection with DB Successful");
    })
    .catch(err => console.log(err));

async function main() {
  await mongoose.connect('mongodb://127.0.0.1:27017/wanderlust');
}

const initDB = async () => {
    await Listing.deleteMany({});
    initData.data = initData.data.map((obj) => ({
        ...obj, 
        owner: "68b05a88fa9b011989935ffb"
    }))
    await Listing.insertMany(initData.data); 
    console.log("Data was Initialized");
}

initDB();