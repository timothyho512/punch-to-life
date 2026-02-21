import { Sparkles } from "lucide-react";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border/50 py-12">
      <div className="container flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2 font-display font-semibold text-foreground">
          <Sparkles className="h-4 w-4 text-primary" />
          PromptWorld
        </div>
        <div className="flex gap-6">
          <Link href="/" className="hover:text-foreground transition-colors">
            Home
          </Link>
          <Link
            href="/create"
            className="hover:text-foreground transition-colors"
          >
            Create
          </Link>
          <a
            href="#how-it-works"
            className="hover:text-foreground transition-colors"
          >
            How it works
          </a>
        </div>
        <p>© 2026 PromptWorld. All rights reserved.</p>
      </div>
    </footer>
  );
}
