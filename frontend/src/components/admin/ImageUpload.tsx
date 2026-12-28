"use client";

import { useState } from "react";
import Image from "next/image";
import { uploadAdminImage } from "@/lib/admin-upload";
import { IMAGE_TYPES } from "@/lib/upload-policy.mjs";

type Props = {
  value: string;
  onChange: (url: string) => void;
  previewClassName?: string;
  previewFit?: "cover" | "contain";
  previewSizes?: string;
};

export default function ImageUpload({ value, onChange, previewClassName = "w-full aspect-video", previewFit = "cover", previewSizes = "100vw" }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError("");

    try {
      onChange(await uploadAdminImage(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir la imagen");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      {value && (
        <div className={`relative ${previewClassName} rounded-xl overflow-hidden border border-gray-700`}>
          <Image src={value} alt="Vista previa de la imagen" fill sizes={previewSizes} className={previewFit === "contain" ? "object-contain" : "object-cover"} />
        </div>
      )}
      <div className="flex gap-3 items-center">
        <label className="relative cursor-pointer px-4 py-2 border border-gray-700 hover:border-violet-400 text-gray-400 hover:text-violet-400 text-sm rounded-xl transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-500">
          {loading ? "Subiendo..." : value ? "Cambiar imagen" : "Subir imagen"}
          <input type="file" accept={IMAGE_TYPES.join(",")} onChange={handleUpload} disabled={loading} aria-label="Seleccionar imagen" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
        </label>
        {value && (
          <button type="button" onClick={() => onChange("")} className="text-gray-600 hover:text-red-400 text-sm transition-colors">
            Quitar imagen
          </button>
        )}
      </div>
      {error && <p className="text-red-400 text-xs">{error}</p>}
    </div>
  );
}
