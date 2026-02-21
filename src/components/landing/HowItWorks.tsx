import { motion } from "framer-motion";
import { PenLine, Cpu, Box, Gamepad2 } from "lucide-react";

const steps = [
  { icon: PenLine, label: "Prompt", desc: "Describe your world in natural language" },
  { icon: Cpu, label: "Workflow", desc: "AI agents plan story, assets & scene" },
  { icon: Box, label: "Skybox AI", desc: "360° environment + 3D asset generation" },
  { icon: Gamepad2, label: "Spark Live", desc: "Enter & interact in real-time WebGL" },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 bg-muted/30">
      <div className="container">
        <h2 className="text-3xl md:text-4xl font-display font-bold text-center mb-16">
          How it <span className="text-accent">works</span>
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {steps.map((step, i) => (
            <motion.div
              key={step.label}
              className="relative text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
            >
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
                <step.icon className="h-7 w-7 text-primary" />
              </div>
              <div className="mb-1 text-sm font-semibold text-primary">Step {i + 1}</div>
              <h3 className="text-lg font-display font-semibold mb-1">{step.label}</h3>
              <p className="text-sm text-muted-foreground">{step.desc}</p>
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-[calc(50%+40px)] w-[calc(100%-80px)] border-t border-dashed border-primary/30" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
