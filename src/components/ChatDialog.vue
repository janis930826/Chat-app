<template>
    <div class="chat-dialog">
        <!-- Header -->
        <div class="chat-header">
            <div class="header-left">
                <button
                    v-if="selectedContact && $q.screen.lt.md"
                    @click="goBack"
                    class="back-button">
                    ←
                </button>
                <div class="contact-info">
                    <div v-if="selectedContact" class="contact-header">
                        <div class="contact-avatar-container">
                            <span
                                v-if="getContactAvatar(selectedContact)"
                                class="contact-avatar">
                                {{ getContactAvatar(selectedContact) }}
                            </span>
                            <span
                                v-if="getContactStatus(selectedContact)"
                                class="online-indicator"></span>
                        </div>
                        <div class="contact-details">
                            <h3>{{ selectedContact }}</h3>
                        </div>
                    </div>
                    <h3 v-else>Select a contact</h3>
                </div>
            </div>
        </div>

        <!-- Messages Area -->
        <div class="messages-container" ref="messagesContainer">
            <div v-if="!selectedContact" class="no-contact-selected">
                <div class="no-contact-icon">💬</div>
                <h3>Select a contact to start chatting</h3>
                <p>Choose a contact from the list to view messages</p>
            </div>

            <div v-else class="messages-list">
                <template v-for="(group, date) in groupedMessages" :key="date">
                    <!-- Date Separator -->
                    <div class="date-separator">
                        <span class="date-text">{{ formatDate(date) }}</span>
                    </div>

                    <!-- Messages for this date -->
                    <div
                        v-for="(message, index) in group"
                        :key="`${date}-${index}`"
                        class="message-wrapper"
                        :class="{
                            'message-own': message.from === userStore.user.name,
                        }">
                        <div class="message-bubble">
                            <div class="message-header">
                                <span
                                    v-if="message.avatar"
                                    class="message-avatar"
                                    >{{ message.avatar }}</span
                                >
                                <span class="message-sender">{{
                                    message.from
                                }}</span>
                            </div>
                            <div class="message-text">
                                {{ message.message }}
                            </div>
                            <div class="message-time">
                                {{ formatMessageTime(message.timestamp) }}
                            </div>
                        </div>
                    </div>
                </template>
            </div>
        </div>

        <!-- Input Area -->
        <div class="input-area">
            <div class="input-container">
                <input
                    v-model="newMessage"
                    placeholder="Enter Message"
                    class="message-input"
                    @keyup.enter="selectedContact ? sendMessage() : null"
                    maxlength="200" />

                <button
                    @click="sendMessage"
                    :disabled="!newMessage.trim() || !selectedContact"
                    class="send-button">
                    Send
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from "vue";
import { useQuasar } from "quasar";
import { useChatStore } from "@/stores/chat";
import { useUserStore } from "@/stores/user";

const $q = useQuasar();
const chatStore = useChatStore();
const userStore = useUserStore();

const newMessage = ref("");
const messagesContainer = ref<HTMLElement>();

const selectedContact = computed(() => chatStore.selectedContact);
const messages = computed(() => chatStore.selectedContactMessages);
const isConnected = computed(() => chatStore.isConnected);
const contacts = computed(() => chatStore.contacts);

// Get contact avatar by name
const getContactAvatar = (contactName: string) => {
    const contact = contacts.value.find((c) => c.name === contactName);
    return contact?.avatar || null;
};

// Get contact status by name
const getContactStatus = (contactName: string) => {
    const contact = contacts.value.find((c) => c.name === contactName);
    return contact?.isOnline || false;
};

// Debug: Log messages when they change
watch(
    messages,
    (newMessages) => {
        console.log("Messages updated:", newMessages);
    },
    { deep: true }
);

// Group messages by date
const groupedMessages = computed(() => {
    const groups: Record<string, any[]> = {};

    messages.value.forEach((message) => {
        const date = message.timestamp.toDateString();
        if (!groups[date]) {
            groups[date] = [];
        }
        groups[date].push(message);
    });

    return groups;
});

const sendMessage = () => {
    console.log("sendMessage called");
    console.log("newMessage.value:", newMessage.value);
    console.log("selectedContact.value:", selectedContact.value);

    if (newMessage.value.trim()) {
        console.log("Message is not empty, processing...");

        if (selectedContact.value) {
            console.log("Contact selected, sending message...");

            // Send via WebSocket if connected
            if (isConnected.value) {
                console.log("Connected, sending via WebSocket...");
                const success = chatStore.sendMessageToContact(
                    newMessage.value
                );
                if (success) {
                    // Message was sent successfully, add to local store since it won't come back
                    console.log(
                        "Message sent via WebSocket, adding to local store"
                    );
                    chatStore.addLocalMessage(newMessage.value);
                } else {
                    console.log(
                        "Failed to send via WebSocket, storing locally only"
                    );
                    chatStore.addLocalMessage(newMessage.value);
                }
            } else {
                console.log("Not connected to WebSocket, storing locally only");
                chatStore.addLocalMessage(newMessage.value);
            }
        } else {
            console.log("No contact selected, storing locally only...");
            // Store message locally even without contact selected
            chatStore.addLocalMessage(newMessage.value);
        }

        console.log("Clearing input and scrolling...");
        newMessage.value = "";
        scrollToBottom();
    } else {
        console.log("Message is empty, not sending");
    }
};

const goBack = () => {
    chatStore.selectContact(null);
};

const formatMessageTime = (date: Date): string => {
    return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
};

const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
        return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
        return "Yesterday";
    } else {
        return date.toLocaleDateString("en-US", {
            month: "2-digit",
            day: "2-digit",
            year: "2-digit",
        });
    }
};

const scrollToBottom = async () => {
    await nextTick();
    if (messagesContainer.value) {
        messagesContainer.value.scrollTop =
            messagesContainer.value.scrollHeight;
    }
};

// Auto-scroll to bottom when new messages arrive
watch(
    messages,
    () => {
        scrollToBottom();
    },
    { deep: true }
);

// Auto-scroll when contact changes
watch(selectedContact, () => {
    scrollToBottom();
});
</script>

<style scoped>
.chat-dialog {
    height: 100%;
    display: flex;
    flex-direction: column;
}

.chat-header {
    padding: 16px;
    border-bottom: 1px solid #e0e0e0;
    background: white;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.header-left {
    display: flex;
    align-items: center;
    gap: 12px;
}

.back-button {
    margin-right: 8px;
    background: #f0f0f0;
    border: 1px solid #ddd;
    font-size: 14px;
    cursor: pointer;
    padding: 8px 12px;
    border-radius: 4px;
    color: #333;
    font-weight: 500;
    transition: background-color 0.2s;
}

.back-button:hover {
    background: #e0e0e0;
}

.contact-info h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: #333;
}

.contact-header {
    display: flex;
    align-items: center;
    gap: 12px;
}

.contact-avatar-container {
    position: relative;
}

.contact-avatar {
    font-size: 24px;
    line-height: 1;
}

.online-indicator {
    position: absolute;
    bottom: -4px;
    right: -4px;
    width: 10px;
    height: 10px;
    background-color: #4caf50; /* Green for online */
    border-radius: 50%;
    border: 2px solid white;
    box-shadow: 0 0 2px rgba(0, 0, 0, 0.2);
}

.contact-details {
    display: flex;
    flex-direction: column;
}

.contact-status {
    font-size: 12px;
    color: #999;
    margin-top: 4px;
}

.messages-container {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
    background: #f0f8f0;
    max-height: calc(100vh - 200px);
    min-height: 200px;
}

.no-contact-selected {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    text-align: center;
    color: #999;
}

.no-contact-selected h3 {
    margin: 16px 0 8px 0;
    font-size: 18px;
    font-weight: 600;
}

.no-contact-selected p {
    margin: 0;
    font-size: 14px;
}

.messages-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.date-separator {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 16px 0 8px 0;
    position: relative;
}

.date-separator::before {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    top: 50%;
    height: 1px;
    background: #ddd;
    z-index: 1;
}

.date-text {
    background: #f0f8f0;
    padding: 0 12px;
    font-size: 12px;
    color: #666;
    font-weight: 500;
    z-index: 2;
    position: relative;
}

.message-wrapper {
    display: flex;
    justify-content: flex-start;
    margin-bottom: 8px;
}

.message-wrapper.message-own {
    justify-content: flex-end;
}

.message-bubble {
    max-width: 70%;
    padding: 12px 16px;
    border-radius: 18px;
    background: #e8f5e8;
    position: relative;
    word-wrap: break-word;
}

.message-own .message-bubble {
    background: #f0f0f0;
}

.message-header {
    display: flex;
    align-items: center;
    margin-bottom: 4px;
}

.message-avatar {
    font-size: 18px;
    margin-right: 8px;
    color: #666;
}

.message-sender {
    font-size: 12px;
    font-weight: 600;
    color: #333;
}

.message-text {
    font-size: 14px;
    line-height: 1.4;
    color: #333;
}

.message-time {
    font-size: 11px;
    color: #666;
    margin-top: 4px;
    text-align: right;
}

.message-own .message-time {
    color: #666;
}

.input-area {
    padding: 16px;
    border-top: 1px solid #e0e0e0;
    background: white;
    position: relative;
    z-index: 10;
    min-height: 80px; /* Fixed minimum height */
    display: flex;
    flex-direction: column;
    justify-content: center;
}

.input-container {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 48px; /* Fixed height for input container */
}

.message-input {
    flex: 1;
    padding: 8px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
    height: 36px; /* Fixed height for input */
    box-sizing: border-box;
}

.char-counter {
    font-size: 11px;
    color: #999;
    margin-right: 8px;
}

.send-button {
    padding: 8px 16px;
    background: #007bff;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    height: 36px; /* Fixed height for button */
    box-sizing: border-box;
    min-width: 60px; /* Minimum width for button */
}

.send-button:hover:not(:disabled) {
    background: #0056b3;
}

.send-button:disabled {
    background: #ccc;
    cursor: not-allowed;
}

.connection-warning {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: #ff9800;
    margin-top: 4px;
    padding: 4px 8px;
    background: #fff3e0;
    border-radius: 4px;
}

.no-contact-warning {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: #2196f3;
    margin-top: 4px;
    padding: 4px 8px;
    background: #e3f2fd;
    border-radius: 4px;
}

.no-contact-icon {
    font-size: 64px;
    margin-bottom: 16px;
}

.warning-icon,
.info-icon {
    margin-right: 4px;
    font-size: 14px;
}
</style>
