"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Loader2,
  ShieldCheck,
  Plus,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { INDIAN_STATES, getCitiesForState } from "@/lib/locations";
import ImageUploader from "./ImageUploader";

export default function UserForm({ initialData = null, isEdit = false }) {
  const router = useRouter();

  const [name, setName] = useState(initialData?.name || "");
  const [email, setEmail] = useState(initialData?.email || "");
  const [phone, setPhone] = useState(initialData?.phone || "");
  const [userState, setUserState] = useState(initialData?.state || "");
  const [district, setDistrict] = useState(initialData?.district || "");
  const [customCityMode, setCustomCityMode] = useState(false);
  const [password, setPassword] = useState("");
  const initialEditorialRole =
    initialData?.role && !["admin", "superadmin"].includes(initialData.role)
      ? initialData.role
      : "editor";
  const [role, setRole] = useState(initialData ? initialEditorialRole : "reader");
  const [isAdmin, setIsAdmin] = useState(
    Boolean(initialData?.isAdmin || initialData?.isSuperAdmin || ["admin", "superadmin"].includes(initialData?.role))
  );
  const [isSuperAdmin, setIsSuperAdmin] = useState(
    Boolean(initialData?.isSuperAdmin || initialData?.role === "superadmin")
  );
  const [adminPermissions, setAdminPermissions] = useState(
    Array.isArray(initialData?.adminPermissions) ? initialData.adminPermissions : []
  );
  const [avatar, setAvatar] = useState(initialData?.avatar || "");
  const [bio, setBio] = useState(initialData?.bio || "");
  const [isVerifiedJournalist, setIsVerifiedJournalist] = useState(
    initialData ? initialData.isVerifiedJournalist !== false : true
  );
  const [isActive, setIsActive] = useState(
    initialData ? initialData.isActive !== false : true
  );

  const [customRoles, setCustomRoles] = useState([]);
  const [privilegeCatalog, setPrivilegeCatalog] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (initialData) {
      const st = initialData.state || "";
      const dist = initialData.district || "";
      const list = getCitiesForState(st);
      setCustomCityMode(Boolean(dist && st && !list.includes(dist)));
    }
  }, [initialData]);

  useEffect(() => {
    apiFetch("/api/roles")
      .then((res) => {
        if (res.success) {
          setCustomRoles(Array.isArray(res.roles) ? res.roles : []);
          setPrivilegeCatalog(Array.isArray(res.privilegeCatalog) ? res.privilegeCatalog : []);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim() || !email.trim()) {
      setError("कृपया नाम और ईमेल अवश्य दर्ज करें।");
      return;
    }
    if (!isEdit && !password) {
      setError("नए खाते के लिए पासवर्ड अनिवार्य है।");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        state: userState.trim(),
        district: district.trim(),
        role,
        isAdmin: Boolean(isAdmin || isSuperAdmin),
        isSuperAdmin: Boolean(isSuperAdmin),
        adminPermissions: isSuperAdmin ? [] : isAdmin ? adminPermissions : [],
        avatar,
        bio: bio.trim(),
        isVerifiedJournalist,
        isActive,
      };
      if (password) {
        payload.password = password;
      }

      if (isEdit && initialData?._id) {
        await apiFetch(`/api/users/${initialData._id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setSuccess("यूज़र प्रोफ़ाइल सफलतापूर्वक अपडेट हो गई!");
      } else {
        await apiFetch("/api/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setSuccess("नया यूज़र खाता सफलतापूर्वक बन गया!");
      }

      setTimeout(() => {
        router.push("/swar-media-admin/users");
      }, 700);
    } catch (err) {
      setError(err.message || "डेटा सेव करने में त्रुटि हुई।");
    } finally {
      setSaving(false);
    }
  };

  const cities = getCitiesForState(userState);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl mx-auto">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/swar-media-admin/users"
            className="p-2 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-red-600" />
              <span>{isEdit ? "यूज़र प्रोफ़ाइल संपादित करें (Edit User)" : "नया यूज़र जोड़ें (Create User)"}</span>
            </h1>
            <p className="text-xs text-slate-500">
              {isEdit ? `User ID: ${initialData?._id}` : "नए यूज़र या स्टाफ़ सदस्य का खाता बनाएं"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/swar-media-admin/users"
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
          >
            रद्द करें (Cancel)
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 text-xs font-black text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-md shadow-red-600/30 flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{isEdit ? "अपडेट करें (Update)" : "खाता बनाएं (Save User)"}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 text-xs text-red-700 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-2xl flex items-center gap-2 font-bold">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 text-xs text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-2xl flex items-center gap-2 font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Profile Details */}
        <div className="lg:col-span-2 p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                पूरा नाम (Full Name) *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="उदा. राजेश शर्मा / विकास शुक्ला"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                ईमेल पता (Email Address) *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@swarmedia.com"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                फ़ोन नंबर (Phone)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                {isEdit ? "नया पासवर्ड (बदलना न हो तो खाली छोड़ें)" : "पासवर्ड (Password) *"}
              </label>
              <input
                type="password"
                required={!isEdit}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {/* State & City/District Dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                राज्य (State)
              </label>
              <select
                value={userState}
                onChange={(e) => {
                  setUserState(e.target.value);
                  setDistrict("");
                  setCustomCityMode(false);
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white font-medium"
              >
                <option value="">-- राज्य चुनें (Select State) --</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st.code} value={st.nameHi}>
                    {st.nameHi} ({st.nameEn})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                शहर / ज़िला (City / District)
              </label>
              {cities.length > 0 && !customCityMode ? (
                <select
                  value={cities.includes(district) ? district : district ? "__custom__" : ""}
                  onChange={(e) => {
                    if (e.target.value === "__custom__") {
                      setCustomCityMode(true);
                      setDistrict("");
                    } else {
                      setDistrict(e.target.value);
                    }
                  }}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white font-medium"
                >
                  <option value="">-- शहर / ज़िला चुनें (Select City) --</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__custom__">+ अन्य शहर/कस्बा लिखें (Other)</option>
                </select>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder={userState ? "शहर / ज़िले का नाम लिखें..." : "पहले राज्य चुनें या शहर लिखें..."}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white font-medium"
                  />
                  {cities.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomCityMode(false);
                        setDistrict("");
                      }}
                      className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      &larr; सूची (Dropdown) से चुनें
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bio */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              संक्षिप्त परिचय (Bio)
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="यूज़र के बारे में विवरण..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white resize-y"
            />
          </div>
        </div>

        {/* Right Sidebar: Role, Status, Avatar */}
        <div className="space-y-6 text-xs">
          {/* Role & Privileges */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-slate-700 dark:text-slate-300">
                सिस्टम भूमिका (Role & Privileges)
              </label>
              <Link
                href="/swar-media-admin/users"
                className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" />
                <span>रोल प्रबंधन</span>
              </Link>
            </div>
            {initialData?.requestedRole && initialData.requestedRole !== role && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                  आवेदित पद: {initialData.requestedRole}
                </span>
                <button
                  type="button"
                  onClick={() => setRole(initialData.requestedRole)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-[10px] cursor-pointer shrink-0"
                >
                  स्वीकृत करें (Apply)
                </button>
              </div>
            )}
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2.5 font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-red-500 text-slate-900 dark:text-white"
            >
              <optgroup label="संपादकीय / पब्लिक भूमिकाएं (Editorial Roles)">
                <option value="reader">पाठक (Reader - सामान्य यूज़र)</option>
                <option value="reporter">रिपोर्टर / कंट्रीब्यूटर (Reporter)</option>
                <option value="editor">संपादक (Editor - खबरों की समीक्षा व प्रकाशन)</option>
              </optgroup>
              {customRoles.filter((cr) => !["admin", "superadmin"].includes(cr.slug)).length > 0 && (
                <optgroup label="कस्टम भूमिकाएं (Custom Designations)">
                  {customRoles
                    .filter((cr) => !["admin", "superadmin"].includes(cr.slug))
                    .map((cr) => (
                      <option key={cr._id} value={cr.slug}>
                        {cr.nameHi && cr.nameHi !== cr.name ? `${cr.nameHi} (${cr.name})` : cr.name}
                      </option>
                    ))}
                </optgroup>
              )}
            </select>
            <p className="text-[10px] text-slate-400">
              यूज़र (चाहे एडमिन ही क्यों न हो) की खबरें इसी चुनी हुई भूमिका/पद नाम से पब्लिश होंगी।
            </p>

            {(() => {
              const selectedCustom = customRoles.find((cr) => cr.slug === role);
              if (!selectedCustom) return null;
              return (
                <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 text-[11px] space-y-1">
                  <span className="font-bold text-indigo-800 dark:text-indigo-300 block">
                    चयनित रोल के अधिकार ({selectedCustom.privileges?.length || 0}):
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {(selectedCustom.privileges || []).map((pk) => {
                      const cat = privilegeCatalog.find((p) => p.key === pk);
                      return (
                        <span
                          key={pk}
                          className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-semibold text-[10px]"
                        >
                          {cat ? cat.labelHi : pk}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Separate Admin Access & Granular Permissions */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-3xl border border-red-200 dark:border-red-900/50 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-red-600" />
                <span>एडमिन पैनल एक्सेस व अनुमतियाँ (Admin Access)</span>
              </span>
            </div>

            <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div>
                <span className="font-bold text-slate-900 dark:text-white block text-xs">
                  एडमिन पैनल एक्सेस दें (Make Admin)
                </span>
                <span className="text-[10px] text-slate-400">
                  चालू करने पर यह यूज़र एडमिन पोर्टल में लॉगिन कर सकेगा
                </span>
              </div>
              <input
                type="checkbox"
                checked={isAdmin}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setIsAdmin(checked);
                  if (!checked) setIsSuperAdmin(false);
                }}
                className="w-4 h-4 accent-red-600 rounded cursor-pointer"
              />
            </label>

            {isAdmin && (
              <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                <div>
                  <span className="font-bold text-amber-900 dark:text-amber-300 block text-xs">
                    सुपर एडमिन (Full Superadmin Rights)
                  </span>
                  <span className="text-[10px] text-amber-700/80 dark:text-amber-400/80">
                    संपूर्ण वेबसाइट और सभी एडमिन अधिकार बिना किसी सीमा के
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={isSuperAdmin}
                  onChange={(e) => setIsSuperAdmin(e.target.checked)}
                  className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                />
              </label>
            )}

            {isAdmin && !isSuperAdmin && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    इस एडमिन की अनुमतियाँ चुनें ({adminPermissions.length}):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const allKeys = privilegeCatalog.map((p) => p.key).filter((k) => k !== "access_admin");
                      setAdminPermissions(adminPermissions.length === allKeys.length ? [] : allKeys);
                    }}
                    className="text-[10px] font-bold text-red-600 hover:underline cursor-pointer"
                  >
                    सभी चुनें / हटाएं
                  </button>
                </div>
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                  {privilegeCatalog
                    .filter((p) => p.key !== "access_admin")
                    .map((priv) => {
                      const checked = adminPermissions.includes(priv.key);
                      return (
                        <label
                          key={priv.key}
                          className={`flex items-start gap-2 p-2 rounded-xl border text-[11px] cursor-pointer transition-colors ${
                            checked
                              ? "bg-red-50/70 dark:bg-red-950/30 border-red-300 dark:border-red-800"
                              : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setAdminPermissions([...adminPermissions, priv.key]);
                              } else {
                                setAdminPermissions(adminPermissions.filter((k) => k !== priv.key));
                              }
                            }}
                            className="w-3.5 h-3.5 mt-0.5 accent-red-600 rounded cursor-pointer"
                          />
                          <div>
                            <span className="font-bold text-slate-800 dark:text-slate-200 block">{priv.labelHi}</span>
                            <span className="text-[10px] text-slate-400">{priv.label}</span>
                          </div>
                        </label>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Account Status & Verified */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <div>
                <span className="font-bold text-slate-900 dark:text-white block">खाता सक्रिय रखें (Active)</span>
                <span className="text-[10px] text-slate-400">निष्क्रिय करने पर यूज़र लॉगिन नहीं कर सकेगा</span>
              </div>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-red-600 rounded cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 cursor-pointer">
              <div>
                <span className="font-bold text-slate-900 dark:text-white block">सत्यापित खाता (Verified)</span>
                <span className="text-[10px] text-slate-400">नाम के आगे नीला सत्यापन बैज दिखेगा</span>
              </div>
              <input
                type="checkbox"
                checked={isVerifiedJournalist}
                onChange={(e) => setIsVerifiedJournalist(e.target.checked)}
                className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
              />
            </label>
          </div>

          {/* Avatar Upload */}
          <div className="p-5 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <ImageUploader value={avatar} onChange={setAvatar} label="प्रोफ़ाइल फ़ोटो (Avatar Photo)" />
          </div>
        </div>
      </div>
    </form>
  );
}
