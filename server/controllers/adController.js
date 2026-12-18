const Ad = require("../models/Ad");
const AdRequest = require("../models/AdRequest");
const { logActivity } = require("../utils/activity");

// GET /api/ads/slot/:slot (Public)
exports.getAdBySlot = async (req, res) => {
  try {
    const { slot } = req.params;
    const now = new Date();

    const sortOrder = slot === "popup" ? { popupPriority: 1, updatedAt: -1 } : "-updatedAt";

    const ads = await Ad.find({
      $and: [
        { $or: [{ slot }, { slots: slot }] },
        { $or: [{ startDate: { $lte: now }, endDate: { $gte: now } }, { endDate: null }] },
      ],
      isActive: true,
    }).sort(sortOrder);

    const ad = ads[0] || null;

    return res.json({ success: true, ad, ads });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ads/:id/click (Public track click)
exports.trackClick = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);
    if (ad) {
      ad.clicks += 1;
      await ad.save();
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/ads (Admin list)
exports.getAdminAds = async (req, res) => {
  try {
    const ads = await Ad.find().sort("-createdAt").lean();
    return res.json({ success: true, ads });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ads (Admin create)
exports.createAd = async (req, res) => {
  try {
    const {
      name,
      slot,
      slots,
      type,
      imageUrl,
      targetUrl,
      scriptCode,
      isActive,
      startDate,
      endDate,
      popupTrigger,
      popupDelaySeconds,
      popupPriority,
      popupFrequency,
      popupTagline,
      customHeight,
      customWidth,
      objectFit,
    } = req.body;
    const normalizedSlots = Array.isArray(slots) && slots.length > 0 ? Array.from(new Set(slots)) : slot ? [slot] : [];
    const primarySlot = normalizedSlots[0] || slot;
    if (!name || !primarySlot) {
      return res.status(400).json({ success: false, message: "Name and at least one ad slot are required." });
    }

    const ad = new Ad({
      name,
      slot: primarySlot,
      slots: normalizedSlots,
      type: type || "image",
      imageUrl: imageUrl || "",
      targetUrl: targetUrl || "",
      scriptCode: scriptCode || "",
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      startDate: startDate ? new Date(startDate) : new Date(),
      endDate: endDate ? new Date(endDate) : null,
      popupTrigger: popupTrigger || "on_load",
      popupDelaySeconds: Number(popupDelaySeconds ?? 5),
      popupPriority: Number(popupPriority ?? 1),
      popupFrequency: popupFrequency || "once_per_session",
      popupTagline: popupTagline || "",
      customHeight: customHeight || "",
      customWidth: customWidth || "",
      objectFit: objectFit || "cover",
    });

    await ad.save();
    await logActivity(req, "CREATE_AD", "ad", `Created ad banner: "${name}" for slot ${slot}`);

    return res.status(201).json({ success: true, ad, message: "Ad banner created successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/ads/:id
exports.updateAd = async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: "Ad not found" });
    }

    const {
      name,
      slot,
      slots,
      type,
      imageUrl,
      targetUrl,
      scriptCode,
      isActive,
      startDate,
      endDate,
      popupTrigger,
      popupDelaySeconds,
      popupPriority,
      popupFrequency,
      popupTagline,
      customHeight,
      customWidth,
      objectFit,
    } = req.body;
    if (name !== undefined) ad.name = name;
    if (Array.isArray(slots) && slots.length > 0) {
      const normalizedSlots = Array.from(new Set(slots));
      ad.slots = normalizedSlots;
      ad.slot = normalizedSlots[0];
    } else if (slot !== undefined) {
      ad.slot = slot;
      ad.slots = [slot];
    }
    if (type !== undefined) ad.type = type;
    if (imageUrl !== undefined) ad.imageUrl = imageUrl;
    if (targetUrl !== undefined) ad.targetUrl = targetUrl;
    if (scriptCode !== undefined) ad.scriptCode = scriptCode;
    if (isActive !== undefined) ad.isActive = Boolean(isActive);
    if (startDate !== undefined) ad.startDate = startDate ? new Date(startDate) : new Date();
    if (endDate !== undefined) ad.endDate = endDate ? new Date(endDate) : null;
    if (popupTrigger !== undefined) ad.popupTrigger = popupTrigger;
    if (popupDelaySeconds !== undefined) ad.popupDelaySeconds = Number(popupDelaySeconds);
    if (popupPriority !== undefined) ad.popupPriority = Number(popupPriority);
    if (popupFrequency !== undefined) ad.popupFrequency = popupFrequency;
    if (popupTagline !== undefined) ad.popupTagline = popupTagline;
    if (customHeight !== undefined) ad.customHeight = customHeight;
    if (customWidth !== undefined) ad.customWidth = customWidth;
    if (objectFit !== undefined) ad.objectFit = objectFit;

    await ad.save();
    await logActivity(req, "UPDATE_AD", "ad", `Updated ad: "${ad.name}"`);

    return res.json({ success: true, ad, message: "Ad updated successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/ads/:id
exports.deleteAd = async (req, res) => {
  try {
    const ad = await Ad.findByIdAndDelete(req.params.id);
    if (!ad) {
      return res.status(404).json({ success: false, message: "Ad not found" });
    }

    await logActivity(req, "DELETE_AD", "ad", `Deleted ad: "${ad.name}"`);
    return res.json({ success: true, message: "Ad deleted successfully" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/ads/requests (Public advertisement inquiry form)
exports.createAdRequest = async (req, res) => {
  try {
    const { name, businessName, phone, email, city, adType, purpose } = req.body;
    if (!name || !name.trim() || !phone || !phone.trim()) {
      return res.status(400).json({
        success: false,
        message: "कृपया नाम और मोबाइल/व्हाट्सएप नंबर अवश्य भरें।",
      });
    }

    const request = await AdRequest.create({
      name: name.trim(),
      businessName: (businessName || "").trim(),
      phone: phone.trim(),
      email: (email || "").trim().toLowerCase(),
      city: (city || "").trim(),
      adType: (adType || "होमपेज बैनर विज्ञापन").trim(),
      purpose: (purpose || "").trim(),
      status: "new",
    });

    try {
      await logActivity(
        req,
        "NEW_AD_REQUEST",
        "ad",
        `New ad inquiry from ${request.name} (${request.phone}) - ${request.adType}`
      );
    } catch {}

    return res.status(201).json({
      success: true,
      request,
      message: "आपका विज्ञापन अनुरोध सफलतापूर्वक दर्ज हो गया है!",
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/ads/requests (Admin)
exports.getAdRequests = async (req, res) => {
  try {
    const requests = await AdRequest.find().sort("-createdAt").limit(100).lean();
    return res.json({ success: true, requests });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/ads/requests/:id (Admin)
exports.updateAdRequestStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const request = await AdRequest.findByIdAndUpdate(
      req.params.id,
      { status: ["new", "contacted", "closed"].includes(status) ? status : "new" },
      { new: true }
    );
    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }
    return res.json({ success: true, request });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/ads/requests/:id (Admin)
exports.deleteAdRequest = async (req, res) => {
  try {
    const request = await AdRequest.findByIdAndDelete(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: "Request not found" });
    }
    return res.json({ success: true, message: "Ad request deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
