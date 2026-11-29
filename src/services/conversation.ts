import AsyncStorage from "@react-native-async-storage/async-storage";

const CONVERSATION_PREFIX = "shram_saathi_conversation:";

function getStorageKey(workerId: string): string {
  return `${CONVERSATION_PREFIX}${workerId}`;
}

// Retrieve existing conversation ID
export async function getConversationId(
  workerId: string,
): Promise<string | null> {
  return AsyncStorage.getItem(getStorageKey(workerId));
}

// Save conversation ID
export async function saveConversationId(
  workerId: string,
  conversationId: string,
): Promise<void> {
  if (!workerId || !conversationId) {
    throw new Error("Invalid conversation details");
  }

  await AsyncStorage.setItem(getStorageKey(workerId), conversationId);
}

// Clear current conversation
export async function clearConversation(workerId: string): Promise<void> {
  await AsyncStorage.removeItem(getStorageKey(workerId));
}
