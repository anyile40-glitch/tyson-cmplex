import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Brain, ArrowRight, Camera, Sparkles, BookOpen, Image as ImageIcon, Loader2 } from "lucide-react";
import { subjects } from "@/lib/subjectData";
import ProblemInput from "@/components/ProblemInput";
import { streamSolution } from "@/lib/streamSolution";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const Index = () => {
  const [solution, setSolution] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [diagram, setDiagram] = useState<string | null>(null);
  const [diagramLoading, setDiagramLoading] = useState(false);

  const extractDiagramPrompt = (text: string): string | null => {
    const match = text.match(/## 📊 Diagram Suggestion\s*\n(.+)/);
    return match ? match[1].trim() : null;
  };

  const generateDiagram = async (prompt: string) => {
    setDiagramLoading(true);
    try {
      const resp = await fetch(`${SUPABASE_URL}/functions/v1/generate-diagram`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ prompt }),
      });
      if (!resp.ok) throw new Error("Failed");
      const data = await resp.json();
      if (data.imageUrl) setDiagram(data.imageUrl);
    } catch {
      toast.error("Could not generate diagram");
    } finally {
      setDiagramLoading(false);
    }
  };

  const handleSubmit = async (text: string, image?: string) => {
    setIsLoading(true);
    setSolution("");
    setDiagram(null);

    let fullSolution = "";
    await streamSolution({
      question: text,
      subject: "general",
      imageBase64: image,
      onDelta: (chunk) => {
        fullSolution += chunk;
        setSolution(fullSolution);
      },
      onDone: () => {
        setIsLoading(false);
        const diagramPrompt = extractDiagramPrompt(fullSolution);
        if (diagramPrompt) generateDiagram(diagramPrompt);
      },
      onError: (err) => {
        toast.error(err);
        setIsLoading(false);
      },
    });
  };

  const solutionWithoutDiagramSection = solution.replace(/## 📊 Diagram Suggestion\s*\n.+/g, "").trim();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 pb-12">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-10 space-y-4"
        >
          <div className="flex items-center justify-center gap-3">
            <div className="gradient-primary p-3.5 rounded-2xl glow-primary">
              <Brain size={32} className="text-primary-foreground" />
            </div>
          </div>
          <h1 className="font-heading text-4xl sm:text-5xl font-bold text-gradient-primary">
            SolveIt
          </h1>
          <p className="text-muted-foreground text-base max-w-lg mx-auto">
            Your AI-powered study companion. Snap a photo or type any question — get instant, step-by-step solutions with visual diagrams across every subject.
          </p>
          <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><Camera size={14} /> Snap to solve</span>
            <span className="flex items-center gap-1"><Sparkles size={14} /> AI-powered</span>
            <span className="flex items-center gap-1"><BookOpen size={14} /> {subjects.length} subjects</span>
          </div>
        </motion.div>

        {/* Quick Solve */}
        <div className="mb-8">
          <ProblemInput onSubmit={handleSubmit} isLoading={isLoading} />
        </div>

        {/* Solution */}
        {(solution || isLoading) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl p-6 mb-8 space-y-4"
          >
            <div className="flex items-center gap-2">
              <div className="gradient-accent p-1.5 rounded-lg">
                <Sparkles size={16} className="text-accent-foreground" />
              </div>
              <h3 className="font-heading font-semibold text-foreground">Solution</h3>
            </div>
            {isLoading && !solution ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-4 bg-muted rounded animate-pulse" style={{ width: `${90 - i * 15}%` }} />
                ))}
              </div>
            ) : (
              <div className="prose prose-invert prose-sm max-w-none prose-headings:font-heading prose-headings:text-foreground prose-p:text-secondary-foreground prose-strong:text-foreground prose-code:text-primary prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded">
                <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{solutionWithoutDiagramSection}</ReactMarkdown>
              </div>
            )}

            {/* Diagram */}
            {(diagramLoading || diagram) && (
              <div className="border-t border-border pt-4 mt-4">
                <div className="flex items-center gap-2 mb-3">
                  <ImageIcon size={16} className="text-primary" />
                  <span className="font-heading font-semibold text-sm text-foreground">Visual Diagram</span>
                </div>
                {diagramLoading ? (
                  <div className="flex items-center gap-2 text-muted-foreground text-sm">
                    <Loader2 size={16} className="animate-spin" />
                    Generating visual diagram...
                  </div>
                ) : diagram ? (
                  <img src={diagram} alt="Solution diagram" className="max-w-full rounded-xl border border-border" />
                ) : null}
              </div>
            )}
          </motion.div>
        )}

        {/* Subjects Grid */}
        <div>
          <h2 className="font-heading font-semibold text-xl text-foreground mb-4">
            Explore {subjects.length} Subjects
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {subjects.map((subject, i) => {
              const Icon = subject.icon;
              return (
                <motion.div
                  key={subject.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Link
                    to={`/subject/${subject.id}`}
                    className="group block p-4 rounded-xl border border-border bg-card hover:border-muted-foreground/30 transition-all duration-200 hover:glow-primary"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="p-2 rounded-lg" style={{ background: subject.gradient }}>
                        <Icon size={18} className="text-primary-foreground" />
                      </div>
                      <ArrowRight size={14} className="text-muted-foreground group-hover:text-foreground transition-colors mt-1" />
                    </div>
                    <h3 className="font-heading font-semibold text-sm text-foreground">{subject.label}</h3>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{subject.description}</p>
                    <div className="mt-2 text-[10px] text-muted-foreground">
                      {subject.topics.length} topics
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
