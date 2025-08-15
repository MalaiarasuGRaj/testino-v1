
'use client';
import { Quiz } from "@/ai/flows/quiz-generator-flow";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "./ui/separator";

interface QuizPreviewProps {
    quiz: Quiz;
}

export function QuizPreview({ quiz }: QuizPreviewProps) {
  return (
    <Card className="h-full overflow-auto">
      <CardHeader>
        <CardTitle className="text-2xl font-bold text-center">{quiz.title}</CardTitle>
      </CardHeader>
      <CardContent className="px-6 py-4">
        <div>
          <h2 className="text-xl font-semibold mb-4">Questions</h2>
          {quiz.questions.map((q, index) => (
            <div key={index} className="mb-4">
              <p className="font-medium">{index + 1}. {q.question}</p>
              {q.options && (
                <ul className="list-disc pl-5 mt-2 space-y-1">
                  {q.options.map((opt, i) => <li key={i}>{opt}</li>)}
                </ul>
              )}
            </div>
          ))}
        </div>
        <Separator className="my-6" />
        <div>
          <h2 className="text-xl font-semibold mb-4">Answer Key</h2>
          {quiz.answerKey.map((ans, index) => (
            <div key={index} className="mb-2">
              <p><span className="font-medium">{index + 1}.</span> {ans.answer}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
