
'use client';
import { QuestionBank } from "@/ai/flows/question-bank-generator-flow";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "./ui/separator";

interface QuestionBankPreviewProps {
    questionBank: QuestionBank;
}

const Section = ({ title, questions }: { title: string, questions: { question: string; taxonomyLevel: string }[] }) => (
    <div>
        <h2 className="text-xl font-semibold mb-4 mt-6">{title}</h2>
        {questions.map((q, index) => (
        <div key={index} className="mb-4">
            <p className="font-medium">{index + 1}. {q.question} <span className="text-sm text-muted-foreground">{`[${q.taxonomyLevel}]`}</span></p>
        </div>
        ))}
    </div>
);

export function QuestionBankPreview({ questionBank }: QuestionBankPreviewProps) {
  return (
    <Card className="h-full overflow-auto">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-center">{questionBank.title}</CardTitle>
      </CardHeader>
      <CardContent className="px-6 py-4">
        <Section title="Section A – 2-Mark Questions" questions={questionBank.sectionA} />
        <Separator className="my-6" />
        <Section title="Section B – 5-Mark Questions" questions={questionBank.sectionB} />
        <Separator className="my-6" />
        <Section title="Section C – 12-Mark Questions" questions={questionBank.sectionC} />
      </CardContent>
    </Card>
  );
}
