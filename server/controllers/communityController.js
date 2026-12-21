const CommunityPost = require("../models/CommunityPost");
const { logActivity } = require("../utils/activity");

const DEFAULT_SEED_POSTS = [
  {
    authorName: "विकास शुक्ला",
    district: "सुल्तानपुर",
    roleLabel: "नागरिक पत्रकार",
    content:
      "सुल्तानपुर-कुड़वार मुख्य मार्ग पर आज स्थानीय प्रशासन द्वारा जलभराव की समस्या का निरीक्षण किया गया। उम्मीद है इस सप्ताह में नाला सफाई का कार्य पूरा कर लिया जाएगा।",
    status: "approved",
    likesCount: 3,
    comments: [{ name: "अभिषेक तिवारी", text: "बहुत बढ़िया पहल, उम्मीद है काम जल्दी पूरा होगा।", time: "1 घंटा पहले" }],
  },
  {
    authorName: "मो० रिज़वान खान",
    district: "लखनऊ",
    roleLabel: "नागरिक पत्रकार",
    content:
      "हज़रतगंज और विधान सभा मार्ग पर आज शाम यातायात व्यवस्था सुगम रही। स्वर मीडिया के सभी साथी पत्रकारों को नमस्कार! आप सभी अपने ज़िले की ताज़ा अपडेट ज़रूर साझा करें।",
    status: "approved",
    likesCount: 2,
    comments: [],
  },
  {
    authorName: "अमित तिवारी",
    district: "वाराणसी",
    roleLabel: "नागरिक पत्रकार",
    content:
      "काशी विश्वनाथ धाम में देव दीपावली की तैयारियां शुरू हो चुकी हैं। घाटों पर सुरक्षा और रोशनी की विशेष व्यवस्था की जा रही है।",
    status: "approved",
    likesCount: 5,
    comments: [],
  },
];

// GET /api/community (Dashboard feed: approved posts + logged-in user's own pending posts)
exports.getCommunityPosts = async (req, res) => {
  try {
    const totalCount = await CommunityPost.countDocuments();
    if (totalCount === 0) {
      await CommunityPost.insertMany(DEFAULT_SEED_POSTS);
    }

    const userId = req.user?._id;
    const filter = userId
      ? { $or: [{ status: "approved" }, { author: userId, status: "pending" }] }
      : { status: "approved" };

    const posts = await CommunityPost.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    return res.json({ success: true, posts });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/community (Create new community post)
exports.createCommunityPost = async (req, res) => {
  try {
    const { content, image = "", district } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: "पोस्ट का विवरण आवश्यक है।" });
    }

    const isAutoApprove = Boolean(
      req.user?.isSuperAdmin || req.user?.isAdmin || ["superadmin", "admin"].includes(req.user?.role)
    );

    const roleLabel =
      req.user?.roleInfo?.nameHi || req.user?.roleInfo?.name || "नागरिक पत्रकार";

    const post = await CommunityPost.create({
      author: req.user?._id,
      authorName: req.user?.name || "नागरिक पत्रकार",
      district: (district || req.user?.district || "भारत").trim(),
      roleLabel,
      content: content.trim(),
      image: (image || "").trim(),
      status: isAutoApprove ? "approved" : "pending",
    });

    return res.status(201).json({
      success: true,
      post,
      message: isAutoApprove
        ? "कम्युनिटी पोस्ट प्रकाशित हो गई!"
        : "कम्युनिटी पोस्ट एडमिन स्वीकृति के लिए भेजी गई है।",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/community/:id/like
exports.toggleLikePost = async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    const uid = String(req.user?._id || req.ip || "guest");
    const idx = post.likedBy.indexOf(uid);
    let userLiked = false;
    if (idx >= 0) {
      post.likedBy.splice(idx, 1);
      post.likesCount = Math.max(0, (post.likesCount || 0) - 1);
    } else {
      post.likedBy.push(uid);
      post.likesCount = (post.likesCount || 0) + 1;
      userLiked = true;
    }
    await post.save();
    return res.json({ success: true, likesCount: post.likesCount, userLiked });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/community/:id/comment
exports.addCommentToPost = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: "टिप्पणी आवश्यक है।" });
    }
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    post.comments.push({
      user: req.user?._id,
      name: req.user?.name || "नागरिक पत्रकार",
      text: text.trim(),
      time: "अभी-अभी",
    });
    await post.save();
    return res.json({ success: true, comments: post.comments });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/community/admin (Admin list all posts)
exports.getAdminCommunityPosts = async (req, res) => {
  try {
    const totalCount = await CommunityPost.countDocuments();
    if (totalCount === 0) {
      await CommunityPost.insertMany(DEFAULT_SEED_POSTS);
    }
    const { status } = req.query;
    const query = {};
    if (status && status !== "all") query.status = status;

    const posts = await CommunityPost.find(query).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, posts });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/community/:id (Admin edit, approve, reject)
exports.updateCommunityPost = async (req, res) => {
  try {
    const post = await CommunityPost.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    const { content, district, image, status, authorName } = req.body;
    if (content !== undefined) post.content = String(content).trim();
    if (district !== undefined) post.district = String(district).trim();
    if (image !== undefined) post.image = String(image).trim();
    if (authorName !== undefined) post.authorName = String(authorName).trim();
    if (status !== undefined && ["pending", "approved", "rejected"].includes(status)) {
      post.status = status;
    }

    await post.save();
    await logActivity(req, "UPDATE_COMMUNITY", "community", `Updated community post ${post._id} (${post.status})`);
    return res.json({ success: true, post });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/community/:id (Admin delete)
exports.deleteCommunityPost = async (req, res) => {
  try {
    const post = await CommunityPost.findByIdAndDelete(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    await logActivity(req, "DELETE_COMMUNITY", "community", `Deleted community post by ${post.authorName}`);
    return res.json({ success: true, message: "Community post deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
