import { useRef, useState } from "react";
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
  const [isFullFocus, setIsFullFocus] = useState(false);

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
    
    // Switch to full focus mode and scroll to chat
    setIsFullFocus(true);
    const chatElement = document.querySelector('[data-chat-interface]');
    if (chatElement) {
      chatElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    
    // Send message through ref
    setTimeout(() => {
      chatRef.current?.sendMessage(prompt);
    }, 500);
  };

  const toggleFocusMode = () => {
    setIsFullFocus(!isFullFocus);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      
      <main className="pt-20 sm:pt-24 pb-8 px-3 sm:px-4 flex-grow">
        <div className="container mx-auto">
          {/* Welcome Section */}
          <div className={`mb-6 sm:mb-8 text-center transition-all duration-300 ${isFullFocus ? 'hidden' : ''}`}>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold mb-3 sm:mb-4">
              Your AI Career Companion for <span className="gradient-text">Kenya's Job Market</span>
            </h1>
            <p className="text-sm sm:text-lg text-muted-foreground max-w-2xl mx-auto">
              Get personalized career guidance, skill assessments, and learning recommendations tailored to Kenya's growing opportunities.
            </p>
          </div>

          {/* Main Content */}
          <div className={`grid gap-6 transition-all duration-300 ${
            isFullFocus 
              ? 'grid-cols-1' 
              : 'grid-cols-1 lg:grid-cols-5'
          }`}>
            {/* Chat Interface */}
            <div 
              className={`transition-all duration-300 ${
              isFullFocus 
                ? 'col-span-1 h-[calc(100vh-120px)] sm:h-[calc(100vh-140px)]' 
                : 'lg:col-span-2 h-[60vh] sm:h-[calc(100vh-280px)]'
              }`} 
              data-chat-interface
            >
              <ChatInterface 
                ref={chatRef} 
                isFullFocus={isFullFocus}
                onToggleFocus={toggleFocusMode}
              />
            </div>

            {/* Recommendations Dashboard */}
            {!isFullFocus && (
              <div className="lg:col-span-3 max-h-[60vh] sm:h-[calc(100vh-280px)] overflow-y-auto pr-2 animate-fade-in">
                <RecommendationsDashboard onExploreCareer={handleExploreCareer} />
              </div>
            )}
          </div>
        </div>
      </main>
      
      {!isFullFocus && <Footer />}
    </div>
  );
};

export default Index;
