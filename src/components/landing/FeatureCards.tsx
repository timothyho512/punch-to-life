import { motion } from "framer-motion";
import { Globe, Zap, GitBranch } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Globe,
    title: "Skybox AI Worlds",
    description: "Full 360° environments generated from your text. Photorealistic or stylized — your choice.",
  },
  {
    icon: Zap,
    title: "Spark Real-Time Interaction",
    description: "Step into your world with WebGL-powered 3D scenes. Walk, look, interact — all in the browser.",
  },
  {
    icon: GitBranch,
    title: "Branching Story",
    description: "Every choice matters. AI-driven narratives that adapt, branch, and respond to your decisions.",
  },
];

export function FeatureCards() {
  return (
    <section className="py-24">
      <div className="container">
        <h2 className="text-3xl md:text-4xl font-display font-bold text-center mb-4">
          What makes it <span className="text-primary">different</span>
        </h2>
        <p className="text-center text-muted-foreground mb-16 max-w-xl mx-auto">
          Three pillars that turn a simple prompt into a living, breathing experience.
        </p>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15, duration: 0.5 }}
            >
              <Card className="glass h-full hover:glow-primary transition-shadow duration-500">
                <CardContent className="p-8">
                  <div className="mb-4 inline-flex items-center justify-center rounded-xl bg-primary/10 p-3">
                    <f.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-display font-semibold mb-2">{f.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{f.description}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
