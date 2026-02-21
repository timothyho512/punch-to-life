import { motion } from "framer-motion";

const mockScreenshots = [
  { label: "Prompt Composer", gradient: "from-primary/20 to-accent/20" },
  { label: "World Generation", gradient: "from-accent/20 to-primary/20" },
  { label: "Live 3D Scene", gradient: "from-primary/20 to-secondary" },
];

export function DemoSection() {
  return (
    <section className="py-24">
      <div className="container">
        <h2 className="text-3xl md:text-4xl font-display font-bold text-center mb-4">
          See it in <span className="text-primary">action</span>
        </h2>
        <p className="text-center text-muted-foreground mb-16 max-w-xl mx-auto">
          From prompt to fully interactive 3D world in minutes.
        </p>
        <div className="grid md:grid-cols-3 gap-6">
          {mockScreenshots.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.5 }}
              className="glass rounded-xl overflow-hidden"
            >
              <div className={`aspect-video bg-gradient-to-br ${s.gradient} flex items-center justify-center`}>
                <span className="text-muted-foreground font-display font-medium">{s.label}</span>
              </div>
              <div className="p-4">
                <p className="text-sm font-medium">{s.label}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
