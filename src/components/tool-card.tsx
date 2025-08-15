
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type React from 'react';

type ToolCardProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  buttonLabel: string;
};

export function ToolCard({ icon, title, description, buttonLabel }: ToolCardProps) {
  return (
    <Card className="flex flex-col overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 h-full rounded-lg">
      <CardHeader className="flex flex-row items-start gap-4 space-y-0 pb-4">
        <div className="flex-shrink-0 pt-1">{icon}</div>
        <div className="flex-1">
          <CardTitle className="font-headline text-xl font-bold">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex-grow">
        <CardDescription className="leading-relaxed">
          {description}
        </CardDescription>
      </CardContent>
      <CardFooter>
        <Button className="w-full" size="lg" tabIndex={-1}>
          {buttonLabel}
        </Button>
      </CardFooter>
    </Card>
  );
}
