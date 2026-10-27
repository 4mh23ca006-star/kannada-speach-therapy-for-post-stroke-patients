import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { NavHeader } from "@/components/NavHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Camera, Loader2, Save, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  age: z
    .union([z.number().int().min(1).max(120), z.nan()])
    .optional(),
  gender: z.string().max(20).optional(),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[+\d\s-]*$/, "Phone may contain digits, spaces, + and -")
    .optional(),
  condition: z.string().trim().max(200).optional(),
  address: z.string().trim().max(300).optional(),
  preferred_language: z.enum(["en", "kn"]).optional(),
});

interface ProfileForm {
  name: string;
  age: number | "";
  gender: string;
  phone: string;
  condition: string;
  address: string;
  preferred_language: "en" | "kn";
}

const empty: ProfileForm = {
  name: "",
  age: "",
  gender: "",
  phone: "",
  condition: "",
  address: "",
  preferred_language: "en",
};

export default function PatientProfile() {
  const { user } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [form, setForm] = useState<ProfileForm>(empty);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data, error } = await supabase
        .from("patients")
        .select(
          "name, age, gender, phone, condition, address, preferred_language, avatar_url"
        )
        .eq("id", user.id)
        .maybeSingle();
      if (error) {
        toast.error("Could not load profile");
      } else if (data) {
        setForm({
          name: data.name ?? "",
          age: data.age ?? "",
          gender: data.gender ?? "",
          phone: data.phone ?? "",
          condition: data.condition ?? "",
          address: data.address ?? "",
          preferred_language: (data.preferred_language as "en" | "kn") ?? "en",
        });
        setAvatarUrl(data.avatar_url ?? null);
      }
      setLoading(false);
    })();
  }, [user]);

  const handlePhoto = async (file: File) => {
    if (!user) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const url = data.publicUrl;
      const { error: dbErr } = await supabase
        .from("patients")
        .update({ avatar_url: url })
        .eq("id", user.id);
      if (dbErr) throw dbErr;
      setAvatarUrl(url);
      toast.success(language === "kn" ? "ಫೋಟೊ ಸೇರಿಸಲಾಗಿದೆ" : "Photo updated");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    const parsed = profileSchema.safeParse({
      ...form,
      age: form.age === "" ? undefined : Number(form.age),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Invalid input");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("patients")
      .update({
        name: form.name.trim(),
        age: form.age === "" ? null : Number(form.age),
        gender: form.gender || null,
        phone: form.phone.trim() || null,
        condition: form.condition.trim() || null,
        address: form.address.trim() || null,
        preferred_language: form.preferred_language,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(language === "kn" ? "ಉಳಿಸಲಾಗಿದೆ" : "Profile saved");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const initials = form.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "U";

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background to-secondary/20">
      <NavHeader
        title={language === "kn" ? "ನನ್ನ ಪ್ರೊಫೈಲ್" : "My Profile"}
        showBack
        backTo="/patient"
      />
      <main className="flex-1 container mx-auto px-4 py-6 max-w-xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Avatar card */}
          <Card className="border-2 bg-gradient-to-br from-card to-primary/5">
            <CardContent className="p-6 flex flex-col items-center gap-3">
              <div className="relative">
                <Avatar className="h-32 w-32 ring-4 ring-primary/20 shadow-lg">
                  {avatarUrl ? (
                    <AvatarImage src={avatarUrl} alt={form.name} />
                  ) : null}
                  <AvatarFallback className="text-3xl bg-gradient-to-br from-primary to-accent text-primary-foreground font-bold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <Button
                  type="button"
                  size="icon"
                  className="absolute bottom-0 right-0 rounded-full h-10 w-10 shadow-md"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  aria-label="Change photo"
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePhoto(f);
                    e.target.value = "";
                  }}
                />
              </div>
              <div className="text-center">
                <h2 className="font-extrabold font-heading text-xl">
                  {form.name || (language === "kn" ? "ರೋಗಿ" : "Patient")}
                </h2>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </CardContent>
          </Card>

          {/* Form */}
          <Card className="border-2">
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-primary" />
                <h3 className="font-bold font-heading">
                  {language === "kn" ? "ವೈಯಕ್ತಿಕ ವಿವರಗಳು" : "Personal Details"}
                </h3>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="name">
                    {language === "kn" ? "ಪೂರ್ಣ ಹೆಸರು" : "Full Name"}
                  </Label>
                  <Input
                    id="name"
                    value={form.name}
                    maxLength={100}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="age">
                    {language === "kn" ? "ವಯಸ್ಸು" : "Age"}
                  </Label>
                  <Input
                    id="age"
                    type="number"
                    min={1}
                    max={120}
                    value={form.age}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        age: e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>{language === "kn" ? "ಲಿಂಗ" : "Gender"}</Label>
                  <Select
                    value={form.gender}
                    onValueChange={(v) => setForm({ ...form, gender: v })}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={language === "kn" ? "ಆಯ್ಕೆಮಾಡಿ" : "Select"}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">
                        {language === "kn" ? "ಪುರುಷ" : "Male"}
                      </SelectItem>
                      <SelectItem value="female">
                        {language === "kn" ? "ಮಹಿಳೆ" : "Female"}
                      </SelectItem>
                      <SelectItem value="other">
                        {language === "kn" ? "ಇತರೆ" : "Other"}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">
                    {language === "kn" ? "ದೂರವಾಣಿ" : "Phone"}
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="+91 ..."
                    value={form.phone}
                    maxLength={20}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>
                    {language === "kn" ? "ಆದ್ಯತೆಯ ಭಾಷೆ" : "Preferred Language"}
                  </Label>
                  <Select
                    value={form.preferred_language}
                    onValueChange={(v: "en" | "kn") =>
                      setForm({ ...form, preferred_language: v })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="kn">ಕನ್ನಡ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="condition">
                    {language === "kn" ? "ಸ್ಥಿತಿ" : "Condition"}
                  </Label>
                  <Input
                    id="condition"
                    value={form.condition}
                    maxLength={200}
                    placeholder="Post-stroke aphasia"
                    onChange={(e) =>
                      setForm({ ...form, condition: e.target.value })
                    }
                  />
                </div>

                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="address">
                    {language === "kn" ? "ವಿಳಾಸ" : "Address"}
                  </Label>
                  <Textarea
                    id="address"
                    rows={2}
                    value={form.address}
                    maxLength={300}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                  />
                </div>
              </div>

              <Button
                onClick={handleSave}
                disabled={saving}
                className="w-full gap-2"
                size="lg"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {language === "kn" ? "ಉಳಿಸಿ" : "Save Profile"}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
