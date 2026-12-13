const Article = require("../models/Article");
const Category = require("../models/Category");
const Tag = require("../models/Tag");
const Setting = require("../models/Setting");
const { makeUniqueSlug, calculateReadingTime } = require("../utils/slugify");
const { logActivity } = require("../utils/activity");

// GET /api/articles
exports.getArticles = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      categorySlug,
      tag,
      author,
      status,
      language,
      search,
      location,
      state,
      city,
      pincode,
      isBreaking,
      isFeatured,
      isTrending,
      isTopStory,
      trashed,
      sort = "-publishedAt",
    } = req.query;

    const query = {};

    // Soft delete check
    if (trashed === "true") {
      query.isDeleted = true;
    } else {
      query.isDeleted = { $ne: true };
    }

    // Category filter by ID or Slug
    if (category) {
      query.category = category;
    } else if (categorySlug) {
      const cat = await Category.findOne({ slug: categorySlug });
      if (cat) {
        query.category = cat._id;
      } else {
        return res.json({ success: true, articles: [], total: 0, totalPages: 0, page: Number(page) });
      }
    }

    if (tag) query.tags = tag;
    if (author) {
      if (author === "me" && req.user) {
        query.author = req.user._id;
      } else {
        query.author = author;
      }
    }
    if (status) query.status = status;
    if (language) query.language = language;

    if (isBreaking === "true") query.isBreaking = true;
    if (isFeatured === "true") query.isFeatured = true;
    if (isTrending === "true") query.isTrending = true;
    if (isTopStory === "true") query.isTopStory = true;

    const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const andConditions = [];

    // Location Filters (State, City/District, Pincode, or general location string)
    if (state && state.trim() && state !== "all") {
      const stateRegex = new RegExp(escapeRegex(state.trim()), "i");
      andConditions.push({
        $or: [
          { "locationDetails.state": stateRegex },
          { location: stateRegex },
        ],
      });
    }

    if (city && city.trim() && city !== "all") {
      const rawCity = city.trim();
      const baseCity = rawCity.split("(")[0].trim();
      const cityRegex = new RegExp(escapeRegex(baseCity || rawCity), "i");
      andConditions.push({
        $or: [
          { "locationDetails.city": cityRegex },
          { location: cityRegex },
        ],
      });
    }

    if (pincode && pincode.trim()) {
      const pinRegex = new RegExp(escapeRegex(pincode.trim()), "i");
      andConditions.push({
        $or: [
          { "locationDetails.pincode": pinRegex },
          { location: pinRegex },
        ],
      });
    }

    if (location && location.trim() && location !== "all") {
      const rawLoc = location.trim();
      const baseLoc = rawLoc.split("(")[0].trim();
      const locRegex = new RegExp(escapeRegex(baseLoc || rawLoc), "i");
      andConditions.push({
        $or: [
          { location: locRegex },
          { "locationDetails.city": locRegex },
          { "locationDetails.state": locRegex },
          { "locationDetails.country": locRegex },
          { "locationDetails.pincode": locRegex },
        ],
      });
    }

    // Proper News Keyword Search (title, subtitle, excerpt, content, seo.keywords, tags, location)
    if (search && search.trim()) {
      const trimmed = search.trim();
      const tokens = trimmed.split(/\s+/).filter((t) => t.length >= 2);
      const searchTerms = tokens.length > 1 ? tokens : [trimmed];

      // Find matching Tag IDs for any of the keywords
      const tagOrs = searchTerms.flatMap((term) => {
        const r = new RegExp(escapeRegex(term), "i");
        return [{ name: r }, { nameHi: r }, { slug: r }];
      });
      const matchingTags = await Tag.find({ $or: tagOrs }).select("_id").lean();
      const matchingTagIds = matchingTags.map((t) => t._id);

      for (const term of searchTerms) {
        const regex = new RegExp(escapeRegex(term), "i");
        const orBlock = [
          { title: regex },
          { subtitle: regex },
          { excerpt: regex },
          { content: regex },
          { "seo.keywords": regex },
          { "seo.metaTitle": regex },
          { "seo.metaDescription": regex },
          { location: regex },
          { "locationDetails.city": regex },
          { "locationDetails.state": regex },
          { "locationDetails.pincode": regex },
        ];
        if (matchingTagIds.length > 0) {
          orBlock.push({ tags: { $in: matchingTagIds } });
        }
        andConditions.push({ $or: orBlock });
      }
    }

    if (andConditions.length > 0) {
      query.$and = andConditions;
    }

    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 10;
    const skip = (pageNum - 1) * limitNum;

    const isSummary = req.query.summary === "1";
    const projection = isSummary
      ? "-content -contentHi -galleryImages -galleryVideos -seo"
      : "-content -contentHi";

    const [articles, total] = await Promise.all([
      Article.find(query)
        .select(projection)
        .populate("category", "name nameHi slug color")
        .populate("subCategory", "name nameHi slug")
        .populate("author", "name email avatar")
        .populate("tags", "name nameHi slug")
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Article.countDocuments(query),
    ]);

    // Fast Edge caching for public queries
    if (!author && (!status || status === "published") && trashed !== "true") {
      res.set("Cache-Control", "public, s-maxage=45, stale-while-revalidate=120");
    }

    return res.json({
      success: true,
      articles,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
      page: pageNum,
    });
  } catch (err) {
    console.error("getArticles error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/articles/slug/:slug
exports.getArticleBySlug = async (req, res) => {
  try {
    const { slug } = req.params;
    const article = await Article.findOne({ slug, isDeleted: { $ne: true } })
      .populate("category", "name nameHi slug color")
      .populate("subCategory", "name nameHi slug")
      .populate("author", "name email avatar bio bioHi")
      .populate("tags", "name nameHi slug");

    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own articles.",
      });
    }

    // Increment view count asynchronously
    article.viewCount += 1;
    await article.save();

    return res.json({ success: true, article });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/articles/:id
exports.getArticleById = async (req, res) => {
  try {
    const { id } = req.params;
    const article = await Article.findById(id)
      .populate("category", "name nameHi slug")
      .populate("subCategory", "name nameHi slug")
      .populate("author", "name email avatar")
      .populate("tags", "name nameHi slug");

    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own articles.",
      });
    }

    return res.json({ success: true, article });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/articles
exports.createArticle = async (req, res) => {
  try {
    const {
      title,
      subtitle,
      slug,
      language = "hi",
      content,
      excerpt,
      location,
      locationDetails,
      category,
      subCategory,
      tags = [],
      featuredImage,
      galleryImages = [],
      galleryVideos = [],
      status = "draft",
      scheduledAt,
      isBreaking = false,
      isFeatured = false,
      isTrending = false,
      isTopStory = false,
      seo,
      socialShares,
    } = req.body;

    if (!title || !content || !category) {
      return res.status(400).json({
        success: false,
        message: "Title, content, and category are required fields.",
      });
    }

    // Citizen journalists & readers can submit news for editorial approval
    let finalStatus = status;
    if (["reader", "subscriber"].includes(req.user.role)) {
      finalStatus = "pending";
    }

    // Unique slug generation
    const uniqueSlug = await makeUniqueSlug(Article, slug || title);
    const readingTime = calculateReadingTime(content);

    // Published date determination
    let publishedAt = null;
    if (finalStatus === "published") {
      publishedAt = new Date();
    }

    // Clean gallery images & videos
    const cleanGalleryImages = Array.isArray(galleryImages)
      ? galleryImages
          .filter((item) => item && (typeof item === "string" ? item.trim() : item.url && item.url.trim()))
          .map((item) =>
            typeof item === "string"
              ? { url: item.trim(), caption: "", alt: "" }
              : { url: item.url.trim(), caption: item.caption || "", alt: item.alt || "" }
          )
      : [];

    const cleanGalleryVideos = Array.isArray(galleryVideos)
      ? galleryVideos
          .filter((item) => item && (typeof item === "string" ? item.trim() : item.url && item.url.trim()))
          .map((item) =>
            typeof item === "string"
              ? { url: item.trim(), title: "", caption: "" }
              : { url: item.url.trim(), title: item.title || "", caption: item.caption || "" }
          )
      : [];

    // Parse structured location (country, state, city, pincode)
    let locCountry = "India";
    let locState = "";
    let locCity = "";
    let locPincode = "";
    let locDisplay = "";

    if (locationDetails && typeof locationDetails === "object") {
      locCountry = locationDetails.country ? String(locationDetails.country).trim() : "India";
      locState = locationDetails.state ? String(locationDetails.state).trim() : "";
      locCity = locationDetails.city ? String(locationDetails.city).trim() : "";
      locPincode = locationDetails.pincode ? String(locationDetails.pincode).trim() : "";
    }

    if (typeof location === "string" && location.trim()) {
      locDisplay = location.trim();
      if (!locCity) locCity = locDisplay;
    } else if (typeof location === "object" && location !== null) {
      if (location.country) locCountry = String(location.country).trim();
      if (location.state) locState = String(location.state).trim();
      if (location.city) locCity = String(location.city).trim();
      if (location.pincode) locPincode = String(location.pincode).trim();
    }

    if (!locDisplay) {
      const parts = Array.from(new Set([locCity, locState].filter(Boolean)));
      locDisplay = parts.join(", ") || locCountry || "";
    }

    const newArticle = new Article({
      title,
      subtitle,
      slug: uniqueSlug,
      language,
      content,
      excerpt: excerpt || title,
      location: locDisplay || "",
      locationDetails: {
        country: locCountry || "India",
        state: locState,
        city: locCity,
        pincode: locPincode,
      },
      category,
      subCategory: subCategory || null,
      tags,
      author: req.user._id,
      featuredImage: featuredImage || { url: "", caption: "", alt: title },
      galleryImages: cleanGalleryImages,
      galleryVideos: cleanGalleryVideos,
      status: finalStatus,
      scheduledAt: finalStatus === "scheduled" && scheduledAt ? new Date(scheduledAt) : null,
      publishedAt,
      isBreaking: Boolean(isBreaking),
      isFeatured: Boolean(isFeatured),
      isTrending: Boolean(isTrending),
      isTopStory: Boolean(isTopStory),
      readingTime,
      seo: seo || {
        metaTitle: title,
        metaDescription: excerpt || title,
        keywords: [],
      },
      socialShares: socialShares || {},
    });

    await newArticle.save();

    await logActivity(req, "CREATE_ARTICLE", "article", `Created article: "${title}" (${uniqueSlug})`);

    return res.status(201).json({
      success: true,
      article: newArticle,
      message: "Article created successfully",
    });
  } catch (err) {
    console.error("createArticle error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/articles/:id
exports.updateArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const article = await Article.findById(id);

    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own articles.",
      });
    }

    // Role check: reader/reporter can only edit their own article unless editor/superadmin/admin
    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only modify your own articles.",
      });
    }

    const {
      title,
      subtitle,
      slug,
      language,
      content,
      excerpt,
      category,
      subCategory,
      tags,
      featuredImage,
      galleryImages,
      galleryVideos,
      location,
      locationDetails,
      status,
      scheduledAt,
      isBreaking,
      isFeatured,
      isTrending,
      isTopStory,
      seo,
      socialShares,
    } = req.body;

    if (title !== undefined) article.title = title;
    if (subtitle !== undefined) article.subtitle = subtitle;
    if (content !== undefined) {
      article.content = content;
      article.readingTime = calculateReadingTime(content);
    }
    if (excerpt !== undefined) article.excerpt = excerpt;
    if (language !== undefined) article.language = language;
    if (category !== undefined) article.category = category;
    if (subCategory !== undefined) article.subCategory = subCategory || null;
    if (tags !== undefined) article.tags = tags;
    if (featuredImage !== undefined) article.featuredImage = featuredImage;
    if (galleryImages !== undefined) {
      article.galleryImages = Array.isArray(galleryImages)
        ? galleryImages
            .filter((item) => item && (typeof item === "string" ? item.trim() : item.url && item.url.trim()))
            .map((item) =>
              typeof item === "string"
                ? { url: item.trim(), caption: "", alt: "" }
                : { url: item.url.trim(), caption: item.caption || "", alt: item.alt || "" }
            )
        : [];
    }
    if (galleryVideos !== undefined) {
      article.galleryVideos = Array.isArray(galleryVideos)
        ? galleryVideos
            .filter((item) => item && (typeof item === "string" ? item.trim() : item.url && item.url.trim()))
            .map((item) =>
              typeof item === "string"
                ? { url: item.trim(), title: "", caption: "" }
                : { url: item.url.trim(), title: item.title || "", caption: item.caption || "" }
            )
        : [];
    }
    if (location !== undefined || locationDetails !== undefined) {
      let locCountry = article.locationDetails?.country || "India";
      let locState = article.locationDetails?.state || "";
      let locCity = article.locationDetails?.city || "";
      let locPincode = article.locationDetails?.pincode || "";
      let locDisplay = article.location || "";

      if (locationDetails && typeof locationDetails === "object") {
        if (locationDetails.country !== undefined) locCountry = String(locationDetails.country).trim();
        if (locationDetails.state !== undefined) locState = String(locationDetails.state).trim();
        if (locationDetails.city !== undefined) locCity = String(locationDetails.city).trim();
        if (locationDetails.pincode !== undefined) locPincode = String(locationDetails.pincode).trim();
      }

      if (typeof location === "string") {
        locDisplay = location.trim();
        if (locDisplay && !locCity) locCity = locDisplay;
      } else if (typeof location === "object" && location !== null) {
        if (location.country !== undefined) locCountry = String(location.country).trim();
        if (location.state !== undefined) locState = String(location.state).trim();
        if (location.city !== undefined) locCity = String(location.city).trim();
        if (location.pincode !== undefined) locPincode = String(location.pincode).trim();
      }

      const parts = [locCity, locState].filter(Boolean);
      article.location = parts.join(", ") || locDisplay || locCountry || "";
      article.locationDetails = {
        country: locCountry || "India",
        state: locState,
        city: locCity,
        pincode: locPincode,
      };
    }

    // Handle slug update
    if (slug && slug !== article.slug) {
      article.slug = await makeUniqueSlug(Article, slug, article._id);
    }

    // Status transitions
    if (status !== undefined) {
      if (status === "published" && !article.publishedAt) {
        article.publishedAt = new Date();
      }
      article.status = status;
    }

    if (scheduledAt !== undefined) {
      article.scheduledAt = scheduledAt ? new Date(scheduledAt) : null;
    }

    if (isBreaking !== undefined) article.isBreaking = Boolean(isBreaking);
    if (isFeatured !== undefined) article.isFeatured = Boolean(isFeatured);
    if (isTrending !== undefined) article.isTrending = Boolean(isTrending);
    if (isTopStory !== undefined) article.isTopStory = Boolean(isTopStory);
    if (seo !== undefined) article.seo = seo;
    if (socialShares !== undefined) {
      article.socialShares = { ...(article.socialShares || {}), ...socialShares };
    }

    await article.save();

    await logActivity(req, "UPDATE_ARTICLE", "article", `Updated article: "${article.title}"`);

    return res.json({
      success: true,
      article,
      message: "Article updated successfully",
    });
  } catch (err) {
    console.error("updateArticle error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/articles/:id (Soft delete)
exports.softDeleteArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const article = await Article.findById(id);

    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own articles.",
      });
    }

    article.isDeleted = true;
    article.deletedAt = new Date();
    await article.save();

    await logActivity(req, "TRASH_ARTICLE", "article", `Moved article to trash: "${article.title}"`);

    return res.json({ success: true, message: "Article moved to trash" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/articles/:id/restore
exports.restoreArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const article = await Article.findById(id);

    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own articles.",
      });
    }

    article.isDeleted = false;
    article.deletedAt = null;
    await article.save();

    await logActivity(req, "RESTORE_ARTICLE", "article", `Restored article from trash: "${article.title}"`);

    return res.json({ success: true, message: "Article restored successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/articles/:id/permanent
exports.permanentDeleteArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const article = await Article.findByIdAndDelete(id);

    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own articles.",
      });
    }

    await logActivity(req, "PERMANENT_DELETE_ARTICLE", "article", `Permanently deleted article: "${article.title}"`);

    return res.json({ success: true, message: "Article permanently deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/articles/bulk
exports.bulkAction = async (req, res) => {
  try {
    const { action, ids = [] } = req.body;
    if (!ids.length) {
      return res.status(400).json({ success: false, message: "No article IDs provided" });
    }

    if (action === "trash") {
      await Article.updateMany(
        { _id: { $in: ids } },
        { $set: { isDeleted: true, deletedAt: new Date() } }
      );
      await logActivity(req, "BULK_TRASH", "article", `Trashed ${ids.length} articles`);
      return res.json({ success: true, message: `${ids.length} articles moved to trash` });
    }

    if (action === "restore") {
      await Article.updateMany(
        { _id: { $in: ids } },
        { $set: { isDeleted: false, deletedAt: null } }
      );
      await logActivity(req, "BULK_RESTORE", "article", `Restored ${ids.length} articles`);
      return res.json({ success: true, message: `${ids.length} articles restored` });
    }

    if (action === "publish") {
      await Article.updateMany(
        { _id: { $in: ids } },
        { $set: { status: "published", publishedAt: new Date() } }
      );
      await logActivity(req, "BULK_PUBLISH", "article", `Published ${ids.length} articles`);
      return res.json({ success: true, message: `${ids.length} articles published` });
    }

    if (action === "delete_permanent") {
      await Article.deleteMany({ _id: { $in: ids } });
      await logActivity(req, "BULK_PERMANENT_DELETE", "article", `Deleted ${ids.length} articles permanently`);
      return res.json({ success: true, message: `${ids.length} articles permanently deleted` });
    }

    return res.status(400).json({ success: false, message: "Invalid bulk action" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/articles/related/:id
exports.getRelatedArticles = async (req, res) => {
  try {
    const { id } = req.params;
    const current = await Article.findById(id);
    if (!current) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    const related = await Article.find({
      _id: { $ne: current._id },
      isDeleted: { $ne: true },
      status: "published",
      $or: [{ category: current.category }, { tags: { $in: current.tags } }],
    })
      .populate("category", "name nameHi slug color")
      .populate("author", "name avatar")
      .limit(6)
      .sort("-publishedAt")
      .lean();

    return res.json({ success: true, articles: related });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/articles/:id/like (Public reader like / toggle)
exports.likeArticle = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body || {};
    const incVal = action === "unlike" ? -1 : 1;

    const existing = await Article.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    const newLikes = Math.max(0, (existing.likesCount || 0) + incVal);
    existing.likesCount = newLikes;
    await existing.save();

    return res.json({
      success: true,
      likesCount: newLikes,
      message: action === "unlike" ? "Article unliked" : "Article liked successfully",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/articles/:id/social-share (Record social broadcast)
exports.recordSocialShare = async (req, res) => {
  try {
    const { id } = req.params;
    const { platform } = req.body || {};
    const article = await Article.findById(id);
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own articles.",
      });
    }

    if (!article.socialShares) {
      article.socialShares = {};
    }
    if (platform) {
      article.socialShares[platform] = true;
    }
    article.socialShares.sharedAt = new Date();
    await article.save();

    await logActivity(
      req,
      "SHARE_ARTICLE",
      "article",
      `Shared article "${article.title}" to ${platform || "social channels"}`
    );

    return res.json({ success: true, socialShares: article.socialShares });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/articles/:id/auto-publish-social (Meta Graph API auto-post to FB Page & Instagram)
exports.autoPublishSocial = async (req, res) => {
  try {
    const { id } = req.params;
    const { platforms = ["facebook", "instagram"], siteOrigin = "https://theswarmedia.com" } = req.body || {};

    const article = await Article.findById(id).populate("category", "slug name nameHi");
    if (!article) {
      return res.status(404).json({ success: false, message: "Article not found" });
    }

    if (
      (req.user.role === "reader" || req.user.role === "reporter") &&
      article.author?.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own articles.",
      });
    }

    const settings = await Setting.findOne().lean();
    const fbPageId = settings?.socialAutomation?.fbPageId || process.env.FB_PAGE_ID || "";
    const igUserId = settings?.socialAutomation?.igUserId || process.env.IG_USER_ID || "";
    const accessToken = settings?.socialAutomation?.fbPageAccessToken || process.env.FB_PAGE_ACCESS_TOKEN || "";

    if (!accessToken) {
      return res.status(400).json({
        success: false,
        needsSetup: true,
        message: "Meta Page Access Token सेट नहीं है। कृपया Site Settings में जाकर Facebook Page ID व Access Token दर्ज करें।",
      });
    }

    const articleUrl = `${siteOrigin}/${article.category?.slug || "news"}/${article.slug || article._id}`;
    const captionText = `📢 ${article.title}\n\n${article.excerpt || ""}\n\n👉 पूरी खबर पढ़ें: ${articleUrl}\n\nद स्वर मीडिया (The Swar Media) - सच के साथ, समाज के लिए`;

    const results = {};

    // 1. Auto-publish to Facebook Page
    if (platforms.includes("facebook") && fbPageId) {
      const fbRes = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(fbPageId)}/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: captionText,
          link: articleUrl,
          access_token: accessToken,
        }),
      });
      const fbData = await fbRes.json();
      if (!fbRes.ok || fbData.error) {
        results.facebook = { success: false, error: fbData.error?.message || "Facebook API error" };
      } else {
        results.facebook = { success: true, postId: fbData.id };
        article.socialShares = { ...(article.socialShares || {}), facebook: true, sharedAt: new Date() };
      }
    }

    // 2. Auto-publish to Instagram Business Account (requires public image URL)
    if (platforms.includes("instagram") && igUserId) {
      let imageUrl = article.featuredImage?.url || "";
      if (imageUrl && imageUrl.startsWith("/")) {
        imageUrl = `${siteOrigin}${imageUrl}`;
      }
      if (!imageUrl || imageUrl.startsWith("data:")) {
        results.instagram = {
          success: false,
          error: "Instagram ऑटो-पोस्ट के लिए आर्टिकल में वैध पब्लिक इमेज URL होना आवश्यक है।",
        };
      } else {
        const mediaRes = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(igUserId)}/media`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image_url: imageUrl,
            caption: captionText,
            access_token: accessToken,
          }),
        });
        const mediaData = await mediaRes.json();
        if (!mediaRes.ok || mediaData.error || !mediaData.id) {
          results.instagram = { success: false, error: mediaData.error?.message || "Instagram media creation error" };
        } else {
          const pubRes = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(igUserId)}/media_publish`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              creation_id: mediaData.id,
              access_token: accessToken,
            }),
          });
          const pubData = await pubRes.json();
          if (!pubRes.ok || pubData.error) {
            results.instagram = { success: false, error: pubData.error?.message || "Instagram publish error" };
          } else {
            results.instagram = { success: true, postId: pubData.id };
            article.socialShares = { ...(article.socialShares || {}), instagram: true, sharedAt: new Date() };
          }
        }
      }
    }

    await article.save();
    return res.json({ success: true, results });
  } catch (err) {
    console.error("autoPublishSocial error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
