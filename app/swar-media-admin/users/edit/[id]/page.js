"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import UserForm from "@/components/admin/UserForm";
import { Loader2 } from "lucide-react";

export default function EditUserPage() {
  const params = useParams();
  const id = params?.id;
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    apiFetch(`/api/users/${id}`)
      .then((res) => {
        if (res.success && res.user) {
          setUser(res.user);
        } else {
          setError(res.message || "User not found");
        }
      })
      .catch((err) => setError(err.message || "Failed to load user"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
        <p className="text-xs text-slate-500">Loading user profile...</p>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="p-8 text-center text-red-600">
        <p className="font-bold">{error || "User could not be loaded."}</p>
      </div>
    );
  }

  return <UserForm initialData={user} isEdit={true} />;
}
