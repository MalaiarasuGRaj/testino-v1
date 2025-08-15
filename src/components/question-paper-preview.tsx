
'use client';
import { QuestionPaper } from "@/ai/flows/question-paper-generator-flow";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "./ui/separator";

interface QuestionPaperPreviewProps {
    questionPaper: QuestionPaper;
}

const Section = ({ title, questions }: { title: string, questions: string[] }) => (
    <div>
        <h2 className="text-xl font-semibold mb-4 mt-6">{title}</h2>
        {questions.map((q, index) => (
            <div key={index} className="mb-4">
                <p className="font-medium">{index + 1}. {q}</p>
            </div>
        ))}
    </div>
);

const SectionC = ({ title, questions }: { title: string, questions: QuestionPaper['sectionC'] }) => (
    <div>
        <h2 className="text-xl font-semibold mb-4 mt-6">{title}</h2>
        {questions.map((q, index) => (
            <div key={index} className="mb-6">
                <p className="font-semibold mb-2">{index + 1}.</p>
                <div className="ml-4">
                    <p>a) {q.question.partA} (8 marks)</p>
                    <p>b) {q.question.partB} (4 marks)</p>
                    <p className="text-center font-bold my-2">OR</p>
                    <p>a) {q.choice.partA} (8 marks)</p>
                    <p>b) {q.choice.partB} (4 marks)</p>
                </div>
            </div>
        ))}
    </div>
);


export function QuestionPaperPreview({ questionPaper }: QuestionPaperPreviewProps) {
  return (
    <Card className="h-full overflow-auto">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl font-bold">{questionPaper.title}</CardTitle>
        <p className="text-lg font-medium">Total Marks: {questionPaper.totalMarks}</p>
        <p className="text-sm text-muted-foreground px-4 pt-2">Instructions: Answer all questions. All questions carry equal marks. Use neat and legible handwriting.</p>
      </CardHeader>
      <CardContent className="px-6 py-4">
        <Section title="Section A – 2-Mark Questions" questions={questionPaper.sectionA} />
        <Separator className="my-6" />
        <Section title="Section B – 5-Mark Questions" questions={questionPaper.sectionB} />
        <Separator className="my-6" />
        <SectionC title="Section C – 12-Mark Questions" questions={questionPaper.sectionC} />
      </CardContent>
    </Card>
  );
}
