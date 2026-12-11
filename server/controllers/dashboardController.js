const Article = require("../models/Article");
const Comment = require("../models/Comment");
const User = require("../models/User");
const Subscriber = require("../models/Subscriber");

// GET /api/dashboard/stats
exports.getDashboardStats = async (req, res) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [
      totalArticles,
      draftArticles,
      pendingArticlesCount,
      pendingArticles,
      todayArticles,
      totalComments,
      pendingComments,
      totalSubscribers,
      topArticles,
      recentComments,
      viewsAggregation,
      trendAggregation,
    ] = await Promise.all([
      Article.countDocuments({ isDeleted: { $ne: true } }),
      Article.countDocuments({ status: "draft", isDeleted: { $ne: true } }),
      Article.countDocuments({ status: "pending", isDeleted: { $ne: true } }),
      Article.find({ status: "pending", isDeleted: { $ne: true } })
        .select("title slug location featuredImage category author createdAt")
        .populate("category", "name nameHi slug")
        .populate("author", "name email avatar role district")
        .sort("-createdAt")
        .limit(10)
        .lean(),
      Article.countDocuments({ createdAt: { $gte: todayStart }, isDeleted: { $ne: true } }),
      Comment.countDocuments(),
      Comment.countDocuments({ status: "pending" }),
      Subscriber.countDocuments({ isActive: true }),
      Article.find({ isDeleted: { $ne: true } })
        .select("title slug viewCount publishedAt category language")
        .populate("category", "name nameHi")
        .sort("-viewCount")
        .limit(5)
        .lean(),
      Comment.find()
        .populate("article", "title slug")
        .sort("-createdAt")
        .limit(5)
        .lean(),
      Article.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        { $group: { _id: null, totalViews: { $sum: "$viewCount" } } },
      ]),
      Article.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysAgo },
            isDeleted: { $ne: true },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Kolkata",
              },
            },
            articles: { $sum: 1 },
            views: { $sum: { $ifNull: ["$viewCount", 0] } },
          },
        },
      ]),
    ]);

    const totalViews = viewsAggregation[0]?.totalViews || 0;

    // Map single-query aggregation to last 7 days trend
    const trendMap = new Map(trendAggregation.map((item) => [item._id, item]));
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
      const dayName = d.toLocaleDateString("en-US", {
        weekday: "short",
        timeZone: "Asia/Kolkata",
      });
      const entry = trendMap.get(dateKey);
      last7Days.push({
        day: dayName,
        articles: entry?.articles || 0,
        views: entry?.views || 0,
      });
    }

    return res.json({
      success: true,
      stats: {
        totalArticles,
        draftArticles,
        pendingArticlesCount,
        todayArticles,
        totalViews,
        totalComments,
        pendingComments,
        totalSubscribers,
      },
      pendingArticles,
      topArticles,
      recentComments,
      chartData: last7Days,
    });
  } catch (err) {
    console.error("Dashboard stats error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};
