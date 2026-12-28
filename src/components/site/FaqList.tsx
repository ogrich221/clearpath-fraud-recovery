import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FAQS } from "@/content/site";

export function FaqList({ limit }: { limit?: number }) {
  const items = limit ? FAQS.slice(0, limit) : FAQS;
  return (
    <Accordion type="single" collapsible className="rounded-2xl border bg-card px-6 shadow-soft">
      {items.map((faq, index) => (
        <AccordionItem key={faq.q} value={`faq-${index}`} className="last:border-b-0">
          <AccordionTrigger>{faq.q}</AccordionTrigger>
          <AccordionContent className="max-w-3xl text-muted-foreground">{faq.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
