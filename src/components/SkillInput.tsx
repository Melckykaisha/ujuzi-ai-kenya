import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

// Common skills for autocomplete suggestions
const SKILL_SUGGESTIONS = [
  // Programming Languages
  "Python", "JavaScript", "TypeScript", "Java", "C++", "C#", "Ruby", "PHP", "Go", "Rust", "Swift", "Kotlin",
  // Web Development
  "HTML", "CSS", "React", "Angular", "Vue.js", "Node.js", "Express.js", "Django", "Flask", "Laravel", "Spring Boot",
  // Data & AI
  "Machine Learning", "Data Analysis", "Data Science", "TensorFlow", "PyTorch", "SQL", "NoSQL", "MongoDB", "PostgreSQL",
  "Power BI", "Tableau", "Excel", "R", "SPSS", "Pandas", "NumPy", "Scikit-learn",
  // Cloud & DevOps
  "AWS", "Azure", "Google Cloud", "Docker", "Kubernetes", "CI/CD", "Git", "GitHub", "Linux", "DevOps",
  // Mobile Development
  "Android Development", "iOS Development", "React Native", "Flutter", "Mobile App Development",
  // Design & Creative
  "UI/UX Design", "Figma", "Adobe Photoshop", "Adobe Illustrator", "Graphic Design", "Web Design",
  // Business & Soft Skills
  "Project Management", "Agile", "Scrum", "Leadership", "Communication", "Teamwork", "Problem Solving",
  "Critical Thinking", "Time Management", "Presentation Skills", "Negotiation", "Customer Service",
  // Marketing & Sales
  "Digital Marketing", "SEO", "Social Media Marketing", "Content Marketing", "Email Marketing", "Sales",
  // Finance & Accounting
  "Financial Analysis", "Accounting", "Budgeting", "Financial Modeling", "QuickBooks",
  // Other Technical
  "Cybersecurity", "Network Administration", "Technical Writing", "API Development", "Microservices",
];

export type SkillWithProficiency = {
  name: string;
  proficiency: "beginner" | "intermediate" | "advanced";
  score: number;
};

type ProficiencyLevel = "beginner" | "intermediate" | "advanced";

const PROFICIENCY_SCORES: Record<ProficiencyLevel, number> = {
  beginner: 40,
  intermediate: 65,
  advanced: 85,
};

const PROFICIENCY_LABELS: Record<ProficiencyLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

interface SkillInputProps {
  skills: SkillWithProficiency[];
  onSkillsChange: (skills: SkillWithProficiency[]) => void;
  minSkills?: number;
}

const SkillInput = ({ skills, onSkillsChange, minSkills = 3 }: SkillInputProps) => {
  const [inputValue, setInputValue] = useState("");
  const [selectedProficiency, setSelectedProficiency] = useState<ProficiencyLevel>("intermediate");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Filter suggestions based on input
  useEffect(() => {
    if (inputValue.trim().length > 0) {
      const existingSkillNames = skills.map(s => s.name.toLowerCase());
      const filtered = SKILL_SUGGESTIONS.filter(
        skill =>
          skill.toLowerCase().includes(inputValue.toLowerCase()) &&
          !existingSkillNames.includes(skill.toLowerCase())
      ).slice(0, 8);
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
      setHighlightedIndex(-1);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  }, [inputValue, skills]);

  // Close suggestions on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleAddSkill = (skillName?: string) => {
    const name = (skillName || inputValue).trim();
    if (name && !skills.some(s => s.name.toLowerCase() === name.toLowerCase())) {
      const newSkill: SkillWithProficiency = {
        name,
        proficiency: selectedProficiency,
        score: PROFICIENCY_SCORES[selectedProficiency],
      };
      onSkillsChange([...skills, newSkill]);
      setInputValue("");
      setShowSuggestions(false);
      setSelectedProficiency("intermediate");
    }
  };

  const handleRemoveSkill = (skillName: string) => {
    onSkillsChange(skills.filter(s => s.name !== skillName));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0 && suggestions[highlightedIndex]) {
        handleAddSkill(suggestions[highlightedIndex]);
      } else if (inputValue.trim()) {
        handleAddSkill();
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  const getProficiencyColor = (proficiency: ProficiencyLevel) => {
    switch (proficiency) {
      case "beginner":
        return "bg-amber-500/20 text-amber-700 border-amber-500/30";
      case "intermediate":
        return "bg-blue-500/20 text-blue-700 border-blue-500/30";
      case "advanced":
        return "bg-emerald-500/20 text-emerald-700 border-emerald-500/30";
    }
  };

  return (
    <div className="space-y-4">
      {/* Skill Input with Autocomplete */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Input
              ref={inputRef}
              placeholder="Start typing a skill (e.g., Python, Data Analysis)"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => inputValue.trim() && suggestions.length > 0 && setShowSuggestions(true)}
            />
            {/* Suggestions Dropdown */}
            {showSuggestions && (
              <div
                ref={suggestionsRef}
                className="absolute z-50 w-full mt-1 bg-popover border border-border rounded-md shadow-lg max-h-60 overflow-auto"
              >
                {suggestions.map((suggestion, index) => (
                  <button
                    key={suggestion}
                    type="button"
                    className={cn(
                      "w-full px-3 py-2 text-left text-sm hover:bg-accent transition-colors",
                      highlightedIndex === index && "bg-accent"
                    )}
                    onClick={() => handleAddSkill(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
          <Button type="button" onClick={() => handleAddSkill()} disabled={!inputValue.trim()}>
            <Plus className="w-4 h-4 mr-1" />
            Add
          </Button>
        </div>
      </div>

      {/* Proficiency Selection */}
      <div className="p-4 bg-muted/50 rounded-lg space-y-3">
        <Label className="text-sm font-medium">Select your proficiency level for the skill:</Label>
        <RadioGroup
          value={selectedProficiency}
          onValueChange={(value) => setSelectedProficiency(value as ProficiencyLevel)}
          className="flex flex-wrap gap-4"
        >
          {(Object.keys(PROFICIENCY_SCORES) as ProficiencyLevel[]).map((level) => (
            <div key={level} className="flex items-center space-x-2">
              <RadioGroupItem value={level} id={`proficiency-${level}`} />
              <Label htmlFor={`proficiency-${level}`} className="cursor-pointer flex items-center gap-2">
                {PROFICIENCY_LABELS[level]}
                <span className="text-xs text-muted-foreground">({PROFICIENCY_SCORES[level]}%)</span>
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>

      {/* Added Skills Display */}
      <div className="flex flex-wrap gap-2 min-h-[100px] p-4 border border-dashed border-border rounded-lg">
        {skills.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No skills added yet. Add at least {minSkills} skills to continue.
          </p>
        ) : (
          skills.map((skill) => (
            <Badge
              key={skill.name}
              variant="outline"
              className={cn(
                "text-sm py-1.5 px-3 flex items-center gap-2",
                getProficiencyColor(skill.proficiency)
              )}
            >
              <span>{skill.name}</span>
              <span className="text-xs opacity-75">• {PROFICIENCY_LABELS[skill.proficiency]}</span>
              <X
                className="w-3 h-3 cursor-pointer hover:text-destructive ml-1"
                onClick={() => handleRemoveSkill(skill.name)}
              />
            </Badge>
          ))
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        {skills.length} of {minSkills} minimum skills added
      </p>
    </div>
  );
};

export default SkillInput;
