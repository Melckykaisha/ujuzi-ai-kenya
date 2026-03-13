import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  expires_at: string;
  last_message?: string;
}

export interface ConversationMessage {
  id: string;
  conversation_id: string;
  sender: "user" | "ai";
  message_text: string;
  created_at: string;
}

export function useConversations(userId: string | null) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchConversations = useCallback(async () => {
    if (!userId) return;
    setLoading(true);

    // Delete expired first
    try { await supabase.rpc("delete_expired_conversations"); } catch { /* ignore */ }

    const { data } = await supabase
      .from("conversations")
      .select("*")
      .eq("user_id", userId)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (data) {
      // Fetch last message for each conversation
      const withPreviews = await Promise.all(
        data.map(async (conv: any) => {
          const { data: msgs } = await supabase
            .from("conversation_messages")
            .select("message_text")
            .eq("conversation_id", conv.id)
            .order("created_at", { ascending: false })
            .limit(1);
          return {
            ...conv,
            last_message: msgs?.[0]?.message_text || "",
          } as Conversation;
        })
      );
      setConversations(withPreviews);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const createConversation = useCallback(
    async (title: string): Promise<string | null> => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("conversations")
        .insert({ user_id: userId, title: title.slice(0, 80) || "New Conversation" })
        .select("id")
        .single();
      if (error || !data) return null;
      await fetchConversations();
      return data.id;
    },
    [userId, fetchConversations]
  );

  const saveMessage = useCallback(
    async (conversationId: string, sender: "user" | "ai", messageText: string) => {
      await supabase.from("conversation_messages").insert({
        conversation_id: conversationId,
        sender,
        message_text: messageText,
      });
    },
    []
  );

  const loadMessages = useCallback(
    async (conversationId: string): Promise<ConversationMessage[]> => {
      const { data } = await supabase
        .from("conversation_messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      return (data as ConversationMessage[]) || [];
    },
    []
  );

  const deleteConversation = useCallback(
    async (conversationId: string) => {
      await supabase.from("conversations").delete().eq("id", conversationId);
      await fetchConversations();
    },
    [fetchConversations]
  );

  return {
    conversations,
    loading,
    fetchConversations,
    createConversation,
    saveMessage,
    loadMessages,
    deleteConversation,
  };
}
