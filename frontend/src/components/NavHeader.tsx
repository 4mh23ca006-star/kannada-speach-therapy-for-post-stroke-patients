import React from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import aiishLogo from "@/assets/aiish-logo.png";

interface NavHeaderProps {
  showBack?: boolean;
  backTo?: string;
  title?: string;
}

export function NavHeader({ showBack, backTo, title }: NavHeaderProps) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container mx-auto flex items-center gap-3 px-4 py-3">
        {showBack && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <img
          src={aiishLogo}
          alt="AIISH logo"
          width={64}
          height={64}
          className="h-12 w-12 md:h-14 md:w-14 object-contain drop-shadow-md"
        />
        {title && <h1 className="text-lg md:text-xl font-bold font-heading">{title}</h1>}
      </div>
    </header>
  );
}
