import { Card } from "@/components/ui/card";
import { Star, Quote } from "lucide-react";
import { safeJsonLd } from "@/lib/safeJsonLd";

const testimonials = [
  {
    name: "David Omondi",
    role: "Football Research Analyst, Nairobi",
    content: "PredictPro's statistical models have completely transformed how I study matches. The probability splits and Expected Goals breakdowns make tactical preparation clearer every day.",
    rating: 5,
    avatar: "DO",
  },
  {
    name: "Sarah Mwangi",
    role: "Sports Data Journalist, Mombasa",
    content: "The calibration tracking is transparent and insightful. Reviewing xG trends across three months has sharpened my match previews and league table coverage.",
    rating: 5,
    avatar: "SM",
  },
  {
    name: "James Kamau",
    role: "Tactical Football Reader, Kisumu",
    content: "I was skeptical at first, but the clear mathematical reasoning behind every Poisson breakdown won me over. It feels like having a research desk on hand.",
    rating: 5,
    avatar: "JK",
  },
];

export const Testimonials = () => {
  // Structured data for reviews
  const reviewsStructuredData = testimonials.map(t => ({
    "@context": "https://schema.org",
    "@type": "Review",
    "itemReviewed": { "@type": "WebApplication", "name": "PredictPro" },
    "author": { "@type": "Person", "name": t.name },
    "reviewRating": { "@type": "Rating", "ratingValue": t.rating.toString(), "bestRating": "5" },
    "reviewBody": t.content
  }));

  return (
    <>
      {reviewsStructuredData.map((data, i) => (
        <script key={i} type="application/ld+json">{safeJsonLd(data)}</script>
      ))}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Trusted by <span className="bg-gradient-hero bg-clip-text text-transparent">Thousands</span>
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              See what readers and football analysts say about PredictPro
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {testimonials.map((testimonial, index) => (
              <Card 
                key={index}
                className="p-8 hover:shadow-card transition-all duration-300 hover:-translate-y-1 group relative overflow-hidden"
              >
                {/* Quote Icon */}
                <div className="absolute top-4 right-4 opacity-10 group-hover:opacity-20 transition-opacity" aria-hidden="true">
                  <Quote className="w-16 h-16 text-primary" aria-hidden="true" />
                </div>

                {/* Rating */}
                <div className="flex gap-1 mb-4" aria-label={`${testimonial.rating} out of 5 stars`}>
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-primary text-primary" aria-hidden="true" />
                  ))}
                </div>

                {/* Content */}
                <p className="text-muted-foreground mb-6 leading-relaxed italic relative z-10">
                  "{testimonial.content}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-hero flex items-center justify-center" aria-hidden="true">
                    <span className="text-white font-bold">{testimonial.avatar}</span>
                  </div>
                  <div>
                    <div className="font-bold">{testimonial.name}</div>
                    <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Trust Badge */}
          <div className="text-center mt-12">
            <p className="text-sm text-muted-foreground">
              Explore <span className="text-primary font-semibold">transparent football data science</span> and match analytics
            </p>
          </div>
        </div>
      </section>
    </>
  );
};
