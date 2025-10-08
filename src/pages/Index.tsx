import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ChatInterface from "@/components/ChatInterface";
import RecommendationsDashboard from "@/components/RecommendationsDashboard";

const Index = () => {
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
            <div className="lg:col-span-2 h-[calc(100vh-280px)]">
              <ChatInterface />
            </div>

            {/* Recommendations Dashboard - 60% */}
            <div className="lg:col-span-3 h-[calc(100vh-280px)] overflow-y-auto pr-2">
              <RecommendationsDashboard />
            </div>
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Index;
