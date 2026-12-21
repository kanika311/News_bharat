const express = require("express");
const router = express.Router();
const communityController = require("../controllers/communityController");
const { requireAuth, checkRole } = require("../middleware/auth");

// Optional auth helper so logged-in user sees their own pending posts
function optionalAuth(req, res, next) {
  const hasAuth = Boolean(req.cookies?.token || req.headers?.authorization);
  if (!hasAuth) return next();
  return requireAuth(req, res, () => next());
}

router.get("/", optionalAuth, communityController.getCommunityPosts);
router.post("/", requireAuth, communityController.createCommunityPost);
router.post("/:id/like", requireAuth, communityController.toggleLikePost);
router.post("/:id/comment", requireAuth, communityController.addCommentToPost);

// Admin moderation routes
router.get(
  "/admin",
  requireAuth,
  checkRole(["superadmin", "admin", "editor"], "manage_comments"),
  communityController.getAdminCommunityPosts
);
router.put(
  "/:id",
  requireAuth,
  checkRole(["superadmin", "admin", "editor"], "manage_comments"),
  communityController.updateCommunityPost
);
router.delete(
  "/:id",
  requireAuth,
  checkRole(["superadmin", "admin", "editor"], "manage_comments"),
  communityController.deleteCommunityPost
);

module.exports = router;
