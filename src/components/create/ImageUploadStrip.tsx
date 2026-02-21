import { useRef } from "react";
import { ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { UploadedImage } from "@/lib/types";

interface Props {
  images: UploadedImage[];
  onImagesChange: (images: UploadedImage[]) => void;
}

export function ImageUploadStrip({ images, onImagesChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (images.length + files.length > 4) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        onImagesChange([
          ...images,
          {
            id: crypto.randomUUID(),
            type: "scene",
            dataUrl: reader.result as string,
            name: file.name,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    if (inputRef.current) inputRef.current.value = "";
  };

  const toggleType = (id: string) => {
    onImagesChange(
      images.map((img) =>
        img.id === id ? { ...img, type: img.type === "scene" ? "character" : "scene" } : img
      )
    );
  };

  const removeImage = (id: string) => {
    onImagesChange(images.filter((img) => img.id !== id));
  };

  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground mb-2 block">
        Reference images (optional, max 4)
      </label>
      <div className="flex flex-wrap gap-3">
        {images.map((img) => (
          <div key={img.id} className="relative group">
            <img
              src={img.dataUrl}
              alt={img.name}
              className="h-20 w-20 rounded-lg object-cover border border-border"
            />
            <Badge
              variant="secondary"
              className="absolute bottom-1 left-1 text-[10px] cursor-pointer select-none"
              onClick={() => toggleType(img.id)}
            >
              {img.type === "scene" ? "Scene" : "Char"}
            </Badge>
            <button
              onClick={() => removeImage(img.id)}
              className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {images.length < 4 && (
          <button
            onClick={() => inputRef.current?.click()}
            className="h-20 w-20 rounded-lg border-2 border-dashed border-border hover:border-primary/50 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors"
          >
            <ImagePlus className="h-5 w-5" />
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFiles}
      />
    </div>
  );
}
