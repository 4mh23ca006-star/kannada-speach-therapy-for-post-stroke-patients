import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Phone, ExternalLink, Building2, Navigation } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export function AiishMysoreMap() {
  const { language } = useLanguage();
  const isKn = language === "kn";

  const googleMapsDirectionsUrl = "https://www.google.com/maps/dir/?api=1&destination=All+India+Institute+of+Speech+and+Hearing+Manasagangothri+Mysuru+Karnataka+570006";

  return (
    <Card className="border-2 border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 shadow-lg overflow-hidden">
      <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="font-heading font-bold text-base sm:text-lg">
                {isKn
                  ? "ಅಖಿಲ ಭಾರತ ವಾಕ್ ಮತ್ತು ಶ್ರವಣ ಸಂಸ್ಥೆ (AIISH) ಮೈಸೂರು"
                  : "All India Institute of Speech and Hearing (AIISH) Mysore"}
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {isKn ? "ಪ್ರೀಮಿಯರ್ ಸ್ಪೀಚ್ & ಹಿಯರಿಂಗ್ ಸೆಂಟರ್" : "Premier Speech & Hearing Institute"}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-xs self-start sm:self-auto border-primary/30 hover:bg-primary/10"
            onClick={() => window.open(googleMapsDirectionsUrl, "_blank")}
          >
            <Navigation className="h-3.5 w-3.5 text-primary" />
            {isKn ? "ದಾರಿ ನೋಡಿ" : "Get Directions"}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Contact info strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-background/60 border border-border/50">
            <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block text-foreground">
                {isKn ? "ವಿಳಾಸ:" : "Address:"}
              </span>
              <span className="text-muted-foreground">
                Manasagangothri, Mysuru, Karnataka 570006, India
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-background/60 border border-border/50">
            <Phone className="h-4 w-4 text-success shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block text-foreground">
                {isKn ? "ಸಂಪರ್ಕ ಸಂಖ್ಯೆ:" : "Contact / Helpline:"}
              </span>
              <span className="text-muted-foreground font-mono">
                +91 821 251 4412 / 251 5499
              </span>
            </div>
          </div>
        </div>

        {/* Embedded Interactive Google Map */}
        <div className="relative w-full h-[260px] sm:h-[320px] rounded-xl overflow-hidden border-2 border-border shadow-inner">
          <iframe
            title="AIISH Mysore Location Map"
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3898.118942629471!2d76.6190248!3d12.3072709!2m2!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3baf7a86847bc06b%3A0xbca12a8740cfa3c!2sAll%20India%20Institute%20of%20Speech%20and%20Hearing!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="w-full h-full"
          />
        </div>

        <div className="flex justify-between items-center text-[11px] text-muted-foreground pt-1">
          <span>{isKn ? "ಸ್ಥಳ: ಮಾನಸಗಂಗೋತ್ರಿ, ಮೈಸೂರು" : "Location: Manasagangothri, Mysuru"}</span>
          <a
            href="https://aiishmysore.in"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline flex items-center gap-1 font-medium"
          >
            aiishmysore.in <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
