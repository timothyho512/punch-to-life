import { Header } from "@/components/Header";
import { PromptComposer } from "@/components/create/PromptComposer";
import { CreateSidebar } from "@/components/create/CreateSidebar";

export default function Home() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container pt-24 pb-12">
        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="w-full lg:w-64 shrink-0 order-2 lg:order-1">
            <CreateSidebar />
          </aside>
          <main className="flex-1 order-1 lg:order-2">
            <PromptComposer />
          </main>
        </div>
      </div>
    </div>
  );
}
