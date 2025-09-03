const express = require("express");
const router = express.Router({mergeParams: true});
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const {listingSchema} = require("../schemas.js");
const Listing = require("../models/listing.js");

const multer  = require('multer')
const { storage } = require("../cloudConfig.js");
const { isLoggedIn, isOwnerDel, isOwnerUpd } = require("../middleware.js");
const upload = multer({ storage })

const mbxGeocoding = require('@mapbox/mapbox-sdk/services/geocoding');
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });

const validateListing = (req, res, next) => {
    let {error} = listingSchema.validate(req.body);
    if(error) {
        let errorMessage = error.details.map(el => el.message).join(", ");
        return next(new ExpressError(400, errorMessage));
    }
    return next();
    
};

// Index Route
router.get("/",wrapAsync( async (req,res) => {
   const alllistings = await Listing.find({});
   res.render("listings/index", {alllistings});
}));

// New Route
router.get("/new", isLoggedIn ,(req,res) => {
    res.render("listings/new");
});

// Show Route
router.get("/:id",wrapAsync( async (req,res) => {
    const {id} = req.params;
    const listing = await Listing.findById(id).populate({
        path: "reviews",
        populate:{
            path: "author"
        },
        strictPopulate: false,
    }).populate("owner");
    if(!listing) {
        req.flash("error", "Listing you requested does not exists");
        return res.redirect("/listings");
    }
    res.render("listings/show", {listing});
}));

// Create Route
router.post("/", isLoggedIn ,upload.single("listing[image]"), validateListing, wrapAsync(async (req, res, next) => {

    let response = await geocodingClient
        .forwardGeocode({
        query: req.body.listing.location,
        limit: 1
      })
        .send()
        
    const newListing = new Listing(req.body.listing);

    if (req.file) {
        let url = req.file.path;
        let filename = req.file.filename;
        newListing.image = { url, filename };
    }
    // If no file, the default image from your schema will be used
    newListing.owner = req.user._id;
    newListing.geometry = response.body.features[0].geometry;

    
    let savedListing = await newListing.save();
    console.log(savedListing);
    req.flash("success", "Created a new listing successfully!");
    return res.redirect(`/listings`);
}));

// Edit Route
router.get("/:id/edit",isLoggedIn ,wrapAsync( async (req,res) => {
    const {id} = req.params;
    const listing = await Listing.findById(id);
    if(!listing) {
        req.flash("error", "Listing you requested does not exists");
        return res.redirect("/listings");
    }
    if(!listing.owner.equals(res.locals.currentUser._id)) {
        req.flash("error", "Permission to Edit listing is Denied!");
        return res.redirect(`/listings/${id}`); 
    }
    res.render("listings/edit", {listing});
}));

// Update Route
router.put("/:id",isLoggedIn ,isOwnerUpd, upload.single("listing[image]"), validateListing , wrapAsync( async (req,res) => {
    const {id} = req.params;
    let listing = await Listing.findByIdAndUpdate(id, { ...req.body.listing });

    if (typeof req.file !== "undefined") {
    let url = req.file.path;
    let filename = req.file.filename;
    listing.image = { url, filename };
    }

    await listing.save();
    req.flash("success", "Updated the listing successfully!");
    return res.redirect(`/listings/${id}`);
}));

// Delete Route
router.delete("/:id",isLoggedIn ,isOwnerDel, wrapAsync( async (req,res) => {
    const {id} = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Deleted the listing successfully!");
    return res.redirect("/listings");
}));

module.exports = router;