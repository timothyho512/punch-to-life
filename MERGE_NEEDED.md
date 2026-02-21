# 🔧 Manual Merge Required

The following files need manual merging. Your originals are backed up in the `backup-*` folder.

## 1. package.json ⚠️ IMPORTANT

**Location:** `package.json`

Add these dependencies to your existing ones (don't replace):

```json
"dependencies": {
  "@radix-ui/react-accordion": "^1.2.11",
  "@radix-ui/react-alert-dialog": "^1.1.14",
  "@radix-ui/react-aspect-ratio": "^1.1.7",
  "@radix-ui/react-avatar": "^1.1.10",
  "@radix-ui/react-checkbox": "^1.3.2",
  "@radix-ui/react-collapsible": "^1.1.11",
  "@radix-ui/react-context-menu": "^2.2.15",
  "@radix-ui/react-dialog": "^1.1.14",
  "@radix-ui/react-dropdown-menu": "^2.1.15",
  "@radix-ui/react-hover-card": "^1.1.14",
  "@radix-ui/react-label": "^2.1.7",
  "@radix-ui/react-menubar": "^1.1.15",
  "@radix-ui/react-navigation-menu": "^1.2.13",
  "@radix-ui/react-popover": "^1.1.14",
  "@radix-ui/react-progress": "^1.1.7",
  "@radix-ui/react-radio-group": "^1.3.7",
  "@radix-ui/react-scroll-area": "^1.2.9",
  "@radix-ui/react-select": "^2.2.5",
  "@radix-ui/react-separator": "^1.1.7",
  "@radix-ui/react-slider": "^1.3.5",
  "@radix-ui/react-slot": "^1.2.3",
  "@radix-ui/react-switch": "^1.2.5",
  "@radix-ui/react-tabs": "^1.1.12",
  "@radix-ui/react-toast": "^1.2.14",
  "@radix-ui/react-toggle": "^1.1.9",
  "@radix-ui/react-toggle-group": "^1.1.10",
  "@radix-ui/react-tooltip": "^1.2.7",
  "@tanstack/react-query": "^5.83.0",
  "@types/three": "^0.160.0",
  "class-variance-authority": "^0.7.1",
  "cmdk": "^1.1.1",
  "embla-carousel-react": "^8.6.0",
  "framer-motion": "^12.34.3",
  "input-otp": "^1.4.2",
  "next-themes": "^0.3.0",
  "react-day-picker": "^8.10.1",
  "react-hook-form": "^7.61.1",
  "@hookform/resolvers": "^3.10.0",
  "react-resizable-panels": "^2.1.9",
  "recharts": "^2.15.4",
  "sonner": "^1.7.4",
  "tailwind-merge": "^2.6.0",
  "tailwindcss-animate": "^1.0.7",
  "three": "^0.160.1",
  "vaul": "^0.9.9",
  "zod": "^3.25.76",
  "zustand": "^5.0.11"
}
```

Then run: `npm install`

---

## 2. src/app/layout.tsx ⚠️ IMPORTANT

**Location:** `src/app/layout.tsx`

Add these providers to your existing layout (keep your current structure):

```tsx
import { QueryProvider } from "@/components/providers/QueryProvider";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

// Inside your <body>, wrap children with:
<QueryProvider>
  <TooltipProvider>
    {children}
    <Toaster />
    <Sonner />
  </TooltipProvider>
</QueryProvider>
```

---

## 3. src/app/globals.css

**Location:** `src/app/globals.css`

Add these CSS variables to your `:root` and `.dark` sections:

```css
@layer base {
  :root {
    /* Add these custom properties */
    --glow-primary: 16 80% 60%;
    --glow-accent: 38 90% 58%;
    --surface-glass: 30 15% 96% / 0.8;
  }

  .dark {
    /* Dark mode variants */
    --glow-primary: 16 80% 60%;
    --glow-accent: 38 90% 58%;
    --surface-glass: 20 15% 8% / 0.8;
  }
}

/* Add these utility classes */
.glass {
  @apply bg-surface-glass backdrop-blur-md border border-border/50;
}

.glass-strong {
  @apply bg-background/95 backdrop-blur-md border-b border-border/50;
}

.text-glow {
  text-shadow: 0 0 30px hsl(var(--glow-primary) / 0.5);
}

.glow-primary {
  box-shadow: 0 0 20px hsl(var(--glow-primary) / 0.3);
}
```

---

## 4. tailwind.config.ts

**Location:** `tailwind.config.ts`

Add to your existing config:

```ts
// In content array, add:
"./src/components/**/*.{js,ts,jsx,tsx,mdx}",
"./src/app/**/*.{js,ts,jsx,tsx,mdx}",

// In theme.extend, add:
fontFamily: {
  display: ['var(--font-space-grotesk)', 'sans-serif'],
  sans: ['var(--font-inter)', 'sans-serif'],
},
```

---

## 5. src/app/page.tsx (OPTIONAL)

**Location:** `src/app/page.tsx`

If you want to use the new homepage:
- Backup your current `src/app/page.tsx`
- Copy from `app/page.tsx` in source repo
- Or manually integrate the components

---

## 6. tsconfig.json

Verify this path mapping exists:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

---

## ✅ After Merging

1. Run: `npm install`
2. Run: `npm run dev`
3. Test your pages:
   - Homepage: `http://localhost:3000`
   - World view: `http://localhost:3000/world/[id]`
4. Check console for any errors

---

## 📦 What Was Auto-Copied

✓ src/components/ (all UI components)
✓ src/lib/ (types, API, utils)
✓ src/stores/ (Zustand store)
✓ src/hooks/ (custom hooks)
✓ src/app/world/[worldId]/ (dynamic route)
✓ src/app/not-found.tsx
✓ public/ assets (new files only)
✓ postcss.config.js

---

## 🔙 Backups

Your original files are backed up in: `backup-TIMESTAMP/`

If anything goes wrong, you can restore from there.
