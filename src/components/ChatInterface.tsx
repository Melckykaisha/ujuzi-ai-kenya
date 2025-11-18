import { useState, useEffect, useImperativeHandle, forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Sparkles, TrendingUp, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export interface ChatInterfaceRef {
  sendMessage: (message: string) => Promise<void>;
}

const ChatInterface = forwardRef<ChatInterfaceRef>((props, ref) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserAndProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
      
      if (user?.id) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();

        if (profile) {
          const nameParts = profile.full_name?.split(' ') || [];
          const lastName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : nameParts[0];
          
          let welcomeMessage = `Hello ${lastName}! I'm your AI career companion. `;
          
          if (profile.degree) {
            welcomeMessage += `From your profile, I see you have a ${profile.degree}`;
            if (profile.university) {
              welcomeMessage += ` from ${profile.university}`;
            }
            welcomeMessage += '. ';
          }
          
          if (profile.skills && profile.skills.length > 0) {
            welcomeMessage += `Your skills in ${profile.skills.slice(0, 3).join(', ')} are valuable. `;
          }
          
          if (profile.career_goal) {
            welcomeMessage += `I'm here to help you achieve your goal of ${profile.career_goal}. `;
          } else {
            welcomeMessage += `I'm here to help you navigate Kenya's job market and find the perfect career path. `;
          }
          
          welcomeMessage += `How can I assist you today?`;
          
          setMessages([{
            id: "1",
            role: "assistant",
            content: welcomeMessage,
            timestamp: new Date(),
          }]);
        } else {
          setMessages([{
            id: "1",
            role: "assistant",
            content: "Hello! I'm your AI career companion. Tell me about your academic background, skills, and career interests, and I'll help you navigate Kenya's job market.",
            timestamp: new Date(),
          }]);
        }
      } else {
        setMessages([{
          id: "1",
          role: "assistant",
          content: "Hello! I'm your AI career companion. Tell me about your academic background, skills, and career interests, and I'll help you navigate Kenya's job market.",
          timestamp: new Date(),
        }]);
      }
    };
    fetchUserAndProfile();
  }, []);

  const quickActions = [
    { icon: Sparkles, label: "Show career matches", action: "career_match" },
    { icon: TrendingUp, label: "Skill gaps", action: "skill_gaps" },
    { icon: BookOpen, label: "Learning path", action: "learning_path" },
  ];

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: messageText,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsTyping(true);

    try {
      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;
      
      const response = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: messages.concat(userMessage).map(m => ({
            role: m.role,
            content: m.content
          })),
          userId,
        }),
      });

      if (!response.ok) {
        if (response.status === 429) {
          toast({
            title: "Rate limit exceeded",
            description: "Please try again in a moment.",
            variant: "destructive",
          });
          setIsTyping(false);
          return;
        }
        if (response.status === 402) {
          toast({
            title: "Payment required",
            description: "Please add funds to continue using AI features.",
            variant: "destructive",
          });
          setIsTyping(false);
          return;
        }
        throw new Error("Failed to start stream");
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;
      let assistantContent = "";

      // Create initial assistant message
      const assistantId = (Date.now() + 1).toString();
      setMessages((prev) => [...prev, {
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
      }]);
      setIsTyping(false);

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantContent += content;
              setMessages((prev) => 
                prev.map((m) => 
                  m.id === assistantId 
                    ? { ...m, content: assistantContent }
                    : m
                )
              );
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }

      // Final flush
      if (textBuffer.trim()) {
        for (let raw of textBuffer.split("\n")) {
          if (!raw || raw.startsWith(":") || raw.trim() === "") continue;
          if (!raw.startsWith("data: ")) continue;
          const jsonStr = raw.slice(6).trim();
          if (jsonStr === "[DONE]") continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantContent += content;
              setMessages((prev) => 
                prev.map((m) => 
                  m.id === assistantId 
                    ? { ...m, content: assistantContent }
                    : m
                )
              );
            }
          } catch { /* ignore */ }
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
      setIsTyping(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    const message = input;
    setInput("");
    await sendMessage(message);
  };

  useImperativeHandle(ref, () => ({
    sendMessage
  }));

  const handleQuickAction = async (action: string) => {
    let prompt = "";
    
    // Fetch user profile and career recommendations for context
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user?.id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      const { data: careers } = await supabase.functions.invoke('recommend-careers', {
        body: { userId: user.id }
      });

      switch (action) {
        case "career_match":
          prompt = `Based on my profile, show me my top career matches in Kenya's job market. `;
          if (profile?.skills && profile.skills.length > 0) {
            prompt += `My skills include: ${profile.skills.join(', ')}. `;
          }
          if (profile?.career_goal) {
            prompt += `My career goal is: ${profile.career_goal}. `;
          }
          prompt += `Please provide specific career titles, match percentages, and explain why each career suits my background.`;
          break;

        case "skill_gaps":
          prompt = `Analyze the skill gaps between my current profile and my target career. `;
          if (profile?.skills && profile.skills.length > 0) {
            prompt += `I currently have skills in: ${profile.skills.join(', ')}. `;
          }
          if (profile?.career_goal) {
            prompt += `I'm aiming for a career in: ${profile.career_goal}. `;
          }
          if (careers?.recommendations && careers.recommendations.length > 0) {
            const topCareer = careers.recommendations[0];
            prompt += `My top career match is ${topCareer.title} which requires: ${topCareer.skills.join(', ')}. `;
          }
          prompt += `What specific skills do I need to develop? Prioritize them by importance and suggest how to acquire each skill.`;
          break;

        case "learning_path":
          prompt = `Create a personalized learning path for me to reach my career goals. `;
          if (profile?.degree) {
            prompt += `I have a ${profile.degree}`;
            if (profile.university) {
              prompt += ` from ${profile.university}`;
            }
            prompt += '. ';
          }
          if (profile?.skills && profile.skills.length > 0) {
            prompt += `My current skills: ${profile.skills.join(', ')}. `;
          }
          if (profile?.career_goal) {
            prompt += `Target career: ${profile.career_goal}. `;
          }
          if (profile?.timeframe) {
            prompt += `Timeline: ${profile.timeframe}. `;
          }
          prompt += `Provide a step-by-step learning path with specific courses, resources, projects, and estimated timeframes for each milestone.`;
          break;

        default:
          prompt = "How can I improve my career prospects?";
      }
    } else {
      // Generic prompts if user is not logged in
      switch (action) {
        case "career_match":
          prompt = "What are the most in-demand careers in Kenya right now?";
          break;
        case "skill_gaps":
          prompt = "What skills are most valued by employers in Kenya?";
          break;
        case "learning_path":
          prompt = "How can I create an effective career development plan?";
          break;
      }
    }

    await sendMessage(prompt);
  };

  return (
    <div className="flex flex-col h-full bg-card rounded-lg border border-border card-shadow">
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-semibold">Career Conversation</h2>
        <p className="text-sm text-muted-foreground">Your AI-powered career guide</p>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"} animate-slide-in`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-3 ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                <p className="text-sm">{message.content}</p>
                <span className="text-xs opacity-70 mt-1 block">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          ))}
          {isTyping && (
            <div className="flex justify-start animate-slide-in">
              <div className="bg-muted rounded-lg px-4 py-3">
                <div className="typing-indicator">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex gap-2 flex-wrap">
          {quickActions.map((action) => (
            <Button
              key={action.action}
              variant="outline"
              size="sm"
              onClick={() => handleQuickAction(action.action)}
              disabled={isTyping}
              className="btn-hover-lift"
            >
              <action.icon className="mr-2 h-4 w-4" />
              {action.label}
            </Button>
          ))}
        </div>

        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && !isTyping && handleSend()}
            placeholder="Ask about your career path..."
            className="flex-1"
            disabled={isTyping}
            data-chat-input
          />
          <Button 
            onClick={handleSend} 
            size="icon"
            className="bg-secondary hover:bg-secondary/90"
            disabled={isTyping || !input.trim()}
            data-chat-send
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
});

ChatInterface.displayName = "ChatInterface";

export default ChatInterface;
