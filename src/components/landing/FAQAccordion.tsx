import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "What is Skybox AI?",
    a: "Skybox AI generates full 360° panoramic environments from text descriptions. Combined with 3D asset generation, it creates complete, immersive worlds ready for exploration.",
  },
  {
    q: "What is Spark and how does it render scenes?",
    a: "Spark is a WebGL-based real-time rendering engine that loads AI-generated assets and scene specs into an interactive 3D experience — all running in your browser, no downloads needed.",
  },
  {
    q: "Can I upload my own reference images?",
    a: "Yes! You can upload scene references (to guide the environment style) and character references (to influence character appearance). The AI uses these as creative guidance.",
  },
  {
    q: "How does the branching story work?",
    a: "Each world comes with an AI-generated story state machine. You progress by choosing from multiple-choice options or typing freeform actions. The narrative adapts in real time, and the 3D scene updates to match.",
  },
  {
    q: "Is it free to use?",
    a: "We offer a free tier with limited generations. Premium plans unlock higher-quality outputs, more complex worlds, and longer story sessions.",
  },
];

export function FAQAccordion() {
  return (
    <section className="py-24 bg-muted/30">
      <div className="container max-w-3xl">
        <h2 className="text-3xl md:text-4xl font-display font-bold text-center mb-12">
          Frequently asked <span className="text-primary">questions</span>
        </h2>
        <Accordion type="single" collapsible className="space-y-2">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="glass rounded-lg px-6 border-0">
              <AccordionTrigger className="text-left font-display font-medium hover:no-underline">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
