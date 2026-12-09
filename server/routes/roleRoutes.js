const express = require("express");
const router = express.Router();
const roleController = require("../controllers/roleController");
const { requireAuth, checkRole } = require("../middleware/auth");

const allowedRoles = ["superadmin", "admin", "editor"];

router.get("/public", roleController.getPublicRoles);
router.get("/", requireAuth, roleController.getRoles);
router.post("/", requireAuth, checkRole(allowedRoles), roleController.createRole);
router.put("/:id", requireAuth, checkRole(allowedRoles), roleController.updateRole);
router.delete("/:id", requireAuth, checkRole(allowedRoles), roleController.deleteRole);

module.exports = router;
