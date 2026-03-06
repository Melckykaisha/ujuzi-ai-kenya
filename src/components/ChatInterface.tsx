import { useState, useEffect, useImperativeHandle, forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Sparkles, TrendingUp, BookOpen, Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/components/ui/use-toast";
import { useChat } from "@/contexts/ChatContext";
import ReactMarkdown from "react-markdown";

export interface ChatInterfaceRef {
  sendMessage: (message: string) => Promise<void>;
}

interface ChatInterfaceProps {
  isFullFocus?: boolean;
  onToggleFocus?: () => void;
}

const ChatInterface = forwardRef<ChatInterfaceRef, ChatInterfaceProps>(({ isFullFocus = false, onToggleFocus }, ref) => {
  const { toast } = useToast();
  const { messages, setMessages, addMessage, updateMessage, isInitialized, setIsInitialized, initializedForUser, setInitializedForUser, clearMessages } = useChat();
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const fetchUserAndProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const currentUserId = user?.id || null;
      setUserId(currentUserId);

      // If already initialized for the same user, skip
      if (isInitialized && initializedForUser === currentUserId) return;

      // If initialized for a different user, clear everything first
      if (isInitialized && initializedForUser !== currentUserId) {
        clearMessages();
      }
      
      if (currentUserId) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', currentUserId)
          .single();

        if (profile) {
          const firstName = profile.full_name?.split(' ')[0] || 'there';
          
          let welcomeMessage = `Hello ${firstName} 👋\n\n`;
          
          if (profile.degree || (profile.skills && profile.skills.length > 0)) {
            welcomeMessage += `I see you have `;
            if (profile.skills && profile.skills.length > 0) {
              welcomeMessage += `experience in **${profile.skills.slice(0, 4).join(', ')}**`;
            }
            if (profile.degree) {
              welcomeMessage += `${profile.skills?.length ? ' and' : ''} a background in **${profile.degree}**`;
              if (profile.university) {
                welcomeMessage += ` from ${profile.university}`;
              }
            }
            welcomeMessage += '.\n\n';
          }
          
          welcomeMessage += `Based on current demand in Kenya's job market, I can help you understand:\n`;
          welcomeMessage += `• 📊 Why certain careers align with your profile\n`;
          welcomeMessage += `• ⚠️ Skill gaps and how to address them\n`;
          welcomeMessage += `• 💰 Salary trends and growth outlook\n\n`;
          
          if (profile.career_goal) {
            welcomeMessage += `I see your goal is **${profile.career_goal}** — I'll keep that in focus. `;
          }
          
          welcomeMessage += `What would you like to explore?`;
          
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
      setIsInitialized(true);
      setInitializedForUser(currentUserId);
    };
    fetchUserAndProfile();
  }, [isInitialized, initializedForUser, setMessages, setIsInitialized, setInitializedForUser, clearMessages]);

  // Listen for auth state changes to reset chat on user switch
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      const newUserId = session?.user?.id || null;
      if (newUserId !== initializedForUser) {
        clearMessages();
      }
    });
    return () => subscription.unsubscribe();
  }, [initializedForUser, clearMessages]);

  const quickActions = [
    { icon: Sparkles, label: "Show career matches", action: "career_match" },
    { icon: TrendingUp, label: "Skill gaps", action: "skill_gaps" },
    { icon: BookOpen, label: "Learning path", action: "learning_path" },
  ];

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim()) return;

    const userMessage = {
      id: Date.now().toString(),
      role: "user" as const,
      content: messageText,
      timestamp: new Date(),
    };

    addMessage(userMessage);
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
      addMessage({
        id: assistantId,
        role: "assistant",
        content: "",
        timestamp: new Date(),
      });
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
              updateMessage(assistantId, assistantContent);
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
              updateMessage(assistantId, assistantContent);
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
          prompt = `Show my TOP 3 career matches briefly. Skills: ${profile?.skills?.join(', ') || 'N/A'}. Goal: ${profile?.career_goal || 'exploring'}. Format: 🎯 Top Matches (title + match %), 📊 Why each fits, 🚀 Quick next step per career.`;
          break;

        case "skill_gaps":
          prompt = `Identify my skill gaps concisely. Current: ${profile?.skills?.join(', ') || 'N/A'}. Target: ${profile?.career_goal || careers?.recommendations?.[0]?.title || 'top career match'}. Format: ⚠️ Critical Gaps (top 3), 💡 Nice-to-have, 🚀 How to fill each (1 resource per gap).`;
          break;

        case "learning_path":
          prompt = `Create a focused learning roadmap. Background: ${profile?.degree || 'N/A'}. Skills: ${profile?.skills?.join(', ') || 'N/A'}. Target: ${profile?.career_goal || 'career growth'}. Timeline: ${profile?.timeframe || '6 months'}. Format: 🎯 Goal, 📚 Phase 1-3 (skill + 1 resource each), 🚀 First action this week.`;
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
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Career Conversation</h2>
          <p className="text-sm text-muted-foreground">Your AI-powered career guide</p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => clearMessages()}
            className="hover:bg-muted"
            title="Reset conversation"
            disabled={isTyping}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
          {onToggleFocus && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleFocus}
              className="hover:bg-muted"
              title={isFullFocus ? "Exit full focus" : "Full focus mode"}
            >
              {isFullFocus ? (
                <Minimize2 className="h-5 w-5" />
              ) : (
                <Maximize2 className="h-5 w-5" />
              )}
            </Button>
          )}
        </div>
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
                {message.role === "assistant" ? (
                  <div className="text-sm prose prose-sm dark:prose-invert max-w-none prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5 prose-headings:my-2 prose-strong:text-foreground">
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-sm">{message.content}</p>
                )}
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
