const Listing = require("./models/listing.js");
const Review = require("./models/review.js");
const User = require("./models/user.js");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema, reviewSchema } = require("./schemas.js");


module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        // If trying to delete a review, redirect to the listing page instead
        if (req.originalUrl.includes('/reviews/') && req.originalUrl.includes('_method=DELETE')) {
            // Extract the listing ID from the URL and redirect to the listing page
            const listingId = req.originalUrl.split('/reviews/')[0].split('/').pop();
            req.session.redirectUrl = `/listings/${listingId}`;
        } else {
            req.session.redirectUrl = req.originalUrl;
        }
        req.flash("error", "You must be signed in!");
        return res.redirect("/login");
    }
    next();
};

module.exports.saveRedirectUrl = (req, res, next) => {
    if (req.session && req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
    }
    next();
};

module.exports.isOwnerDel = async(req, res, next) => {
    const {id} = req.params;
    if (!id) {
        req.flash("error", "Listing ID not found!");
        return res.redirect("/listings");
    }
    let listing = await Listing.findById(id);
    if(!listing.owner.equals(res.locals.currentUser._id)) {
        req.flash("error", "Permission to Delete listing is Denied!");
        return res.redirect(`/listings/${id}`); 
    }
    next();
};
module.exports.isOwnerUpd = async(req, res, next) => {
    const {id} = req.params;
    if (!id) {
        req.flash("error", "Listing ID not found!");
        return res.redirect("/listings");
    }
    let listing = await Listing.findById(id);
    if(!listing.owner.equals(res.locals.currentUser._id)) {
        req.flash("error", "Permission to Edit listing is Denied!");
        return res.redirect(`/listings/${id}`); 
    }
    next();
};

module.exports.isAuthor = async(req, res, next) => {
    const { id, reviewId } = req.params;
    // Fetch the review document
    const foundReview = await Review.findById(reviewId);
    if (!foundReview) {
        req.flash("error", "Review not found!");
        return res.redirect(`/listings/${id}`);
    }
    // Check if the current user is the author
    if (!foundReview.author || !foundReview.author.equals(res.locals.currentUser._id)) {
        req.flash("error", "Permission to delete review is denied!");
        return res.redirect(`/listings/${id}`);
    }
    next();
};