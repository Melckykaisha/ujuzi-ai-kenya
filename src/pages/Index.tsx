import { useRef } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ChatInterface, { ChatInterfaceRef } from "@/components/ChatInterface";
import RecommendationsDashboard from "@/components/RecommendationsDashboard";

interface CareerMatch {
  id: string;
  title: string;
  match: number;
  skills: string[];
  salary: string;
}

const Index = () => {
  const chatRef = useRef<ChatInterfaceRef>(null);

  const handleExploreCareer = async (career: CareerMatch) => {
    const prompt = `Tell me more about the ${career.title} career path in Kenya. I want to understand:
    
1. Typical job responsibilities and day-to-day work
2. Growth opportunities and career progression
3. Current demand in Kenya's job market
4. Salary expectations (the match shows ${career.salary}/month)
5. Companies in Kenya hiring for this role
6. Specific steps I should take to pursue this career given my current profile

The role requires skills in: ${career.skills.join(', ')}.

Please provide detailed, actionable advice tailored to my background.`;
    
    // Scroll to chat
    const chatElement = document.querySelector('[data-chat-interface]');
    if (chatElement) {
      chatElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    
    // Send message through ref
    setTimeout(() => {
      chatRef.current?.sendMessage(prompt);
    }, 500);
  };
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="pt-24 pb-8 px-4 flex-grow">
        <div className="container mx-auto">
          {/* Welcome Section */}
          <div className="mb-8 text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Your AI Career Companion for <span className="gradient-text">Kenya's Job Market</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Get personalized career guidance, skill assessments, and learning recommendations tailored to Kenya's growing opportunities.
            </p>
          </div>

          {/* Main Content: Split View */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Chat Interface - 40% */}
            <div className="lg:col-span-2 h-[calc(100vh-280px)]" data-chat-interface>
              <ChatInterface ref={chatRef} />
            </div>

            {/* Recommendations Dashboard - 60% */}
            <div className="lg:col-span-3 h-[calc(100vh-280px)] overflow-y-auto pr-2">
              <RecommendationsDashboard onExploreCareer={handleExploreCareer} />
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Index;
