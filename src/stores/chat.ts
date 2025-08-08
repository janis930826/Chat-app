import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { useUserStore } from "./user";

export interface Contact {
    name: string;
    lastMessage: string;
    unreadCount: number;
    lastMessageTime: Date;
    avatar?: string;
    isOnline: boolean;
}

export interface Message {
    from: string;
    message: string;
    timestamp: Date;
    avatar?: string;
}

export const useChatStore = defineStore("chat", () => {
    const contacts = ref<Contact[]>([]);
    const messages = ref<Message[]>([]);
    const selectedContact = ref<string | null>(null);
    const ws = ref<WebSocket | null>(null);
    const isConnected = ref(false);

    const userStore = useUserStore();

    // Computed: sorted contacts by most recent message
    const sortedContacts = computed(() => {
        return [...contacts.value].sort(
            (a, b) => b.lastMessageTime.getTime() - a.lastMessageTime.getTime()
        );
    });

    // Computed: messages for selected contact
    const selectedContactMessages = computed(() => {
        if (!selectedContact.value) {
            // When no contact is selected, show all messages
            return messages.value;
        }
        return messages.value.filter((msg) => {
            // Show messages from the selected contact
            if (msg.from === selectedContact.value) return true;
            // Show messages from current user (sent messages)
            if (msg.from === userStore.user.name) return true;
            return false;
        });
    });

    // Computed: total unread count for "Recent" tab
    const totalUnreadCount = computed(() => {
        return contacts.value.reduce(
            (total, contact) => total + contact.unreadCount,
            0
        );
    });

    // Computed: new contacts count (contacts with no messages yet)
    const newContactsCount = computed(() => {
        return contacts.value.filter((contact) => !contact.lastMessage).length;
    });

    // Add or update a contact
    const addOrUpdateContact = (
        name: string,
        avatar?: string,
        isOnline: boolean = true
    ) => {
        const existingContact = contacts.value.find(
            (contact) => contact.name === name
        );

        if (existingContact) {
            // Update existing contact
            existingContact.avatar = avatar || existingContact.avatar;
            existingContact.isOnline = isOnline;
        } else {
            // Create new contact
            contacts.value.push({
                name,
                lastMessage: "",
                unreadCount: 0,
                lastMessageTime: new Date(),
                avatar,
                isOnline,
            });
        }
    };

    // Update contact's last message
    const updateContactLastMessage = (
        contactName: string,
        message: string,
        timestamp: Date
    ) => {
        const contact = contacts.value.find((c) => c.name === contactName);
        if (contact) {
            contact.lastMessage = message;
            contact.lastMessageTime = timestamp;
        }
    };

    // Connect to WebSocket
    const connectWebSocket = () => {
        try {
            console.log("Attempting to connect to WebSocket...");

            // Close existing connection if any
            if (ws.value) {
                ws.value.close();
            }

            ws.value = new WebSocket("ws://localhost:8181");

            ws.value.onopen = () => {
                isConnected.value = true;
                console.log("WebSocket connected successfully");

                // Send user join notification
                if (userStore.user.isSetup) {
                    sendUserJoin();
                }
            };

            ws.value.onmessage = (event) => {
                try {
                    const data = JSON.parse(event.data);
                    console.log("Received WebSocket message:", data);

                    if (data.message) {
                        handleNewMessage(data.message);
                    } else if (data.userJoin) {
                        handleUserJoin(data.userJoin);
                    } else if (data.userLeave) {
                        console.log(
                            "Received userLeave message:",
                            data.userLeave
                        );
                        handleUserLeave(data.userLeave);
                    } else if (data.existingUsers) {
                        handleExistingUsers(data.existingUsers);
                    }
                } catch (error) {
                    console.error("Error parsing WebSocket message:", error);
                }
            };

            ws.value.onclose = (event) => {
                isConnected.value = false;
                console.log("WebSocket disconnected", event.code, event.reason);
                // No automatic reconnection - connection stays closed until user refreshes
            };

            ws.value.onerror = (error) => {
                console.error("WebSocket error:", error);
                isConnected.value = false;
                // No automatic reconnection - connection stays closed until user refreshes
            };
        } catch (error) {
            console.error("Failed to connect to WebSocket:", error);
            isConnected.value = false;
            // No automatic reconnection - connection stays closed until user refreshes
        }
    };

    // Send user join notification
    const sendUserJoin = () => {
        if (!ws.value || ws.value.readyState !== 1) return;

        try {
            const joinData = {
                userJoin: {
                    name: userStore.user.name,
                    avatar: userStore.user.avatar,
                },
            };
            ws.value.send(JSON.stringify(joinData));
        } catch (error) {
            console.error("Error sending user join:", error);
        }
    };

    // Handle user join
    const handleUserJoin = (userData: { name: string; avatar?: string }) => {
        const { name, avatar } = userData;

        // Don't add yourself to the contact list
        if (name === userStore.user.name) return;

        addOrUpdateContact(name, avatar, true);
    };

    // Handle user leave
    const handleUserLeave = (userData: { name: string }) => {
        const { name } = userData;
        console.log("Handling user leave:", name);

        const contact = contacts.value.find((c) => c.name === name);
        if (contact) {
            console.log("Found contact, setting offline:", name);
            contact.isOnline = false;
        } else {
            console.log("Contact not found for user leave:", name);
        }
    };

    // Handle existing users (when new user joins)
    const handleExistingUsers = (
        usersData: { name: string; avatar?: string }[]
    ) => {
        usersData.forEach((userData) => {
            const { name, avatar } = userData;

            // Don't add yourself to the contact list
            if (name === userStore.user.name) return;

            addOrUpdateContact(name, avatar, true);
        });
    };

    // Handle new message from WebSocket
    const handleNewMessage = (messageData: {
        from: string;
        message: string;
        avatar?: string;
    }) => {
        const { from, message, avatar } = messageData;
        const timestamp = new Date();

        // Check if this message already exists (prevent duplicates)
        const messageExists = messages.value.some(
            (msg) =>
                msg.from === from &&
                msg.message === message &&
                Math.abs(msg.timestamp.getTime() - timestamp.getTime()) < 2000 // Within 2 seconds
        );

        if (messageExists) {
            console.log("Skipping duplicate message:", message);
            return;
        }

        // Add message to messages array
        messages.value.push({
            from,
            message,
            timestamp,
            avatar,
        });

        // Update or create contact
        const existingContact = contacts.value.find(
            (contact) => contact.name === from
        );

        if (existingContact) {
            // Update existing contact
            updateContactLastMessage(from, message, timestamp);
            // Only increment unread count if the chat is not currently selected
            if (selectedContact.value !== from) {
                existingContact.unreadCount++;
            }
            existingContact.avatar = avatar || existingContact.avatar;
        } else {
            // Create new contact
            contacts.value.push({
                name: from,
                lastMessage: message,
                unreadCount: selectedContact.value === from ? 0 : 1,
                lastMessageTime: timestamp,
                avatar,
                isOnline: true,
            });
        }
    };

    // Select a contact
    const selectContact = (contactName: string | null) => {
        selectedContact.value = contactName;

        // Reset unread count for selected contact
        if (contactName) {
            const contact = contacts.value.find((c) => c.name === contactName);
            if (contact) {
                contact.unreadCount = 0;
            }
        }
    };

    // Send message via WebSocket
    const sendMessage = (message: string, toContact: string) => {
        if (!ws.value || ws.value.readyState !== 1) {
            console.error("WebSocket not connected");
            return false;
        }

        try {
            const messageData = {
                message: {
                    from: userStore.user.name,
                    to: toContact,
                    message: message.trim(),
                    avatar: userStore.user.avatar,
                },
            };

            ws.value.send(JSON.stringify(messageData));
            console.log("Message sent via WebSocket:", messageData);
            return true;
        } catch (error) {
            console.error("Error sending message:", error);
            return false;
        }
    };

    // Add a local message (for input field)
    const addLocalMessage = (message: string) => {
        if (!userStore.user.isSetup || !message.trim()) return;

        const timestamp = new Date();

        // Add message to messages array
        messages.value.push({
            from: userStore.user.name,
            message: message.trim(),
            timestamp,
            avatar: userStore.user.avatar,
        });

        // Update contact's last message if a contact is selected
        if (selectedContact.value) {
            updateContactLastMessage(
                selectedContact.value,
                message.trim(),
                timestamp
            );
        }
    };

    // Send message to selected contact (WebSocket only, local storage handled in component)
    const sendMessageToContact = (message: string) => {
        if (!selectedContact.value || !message.trim()) return false;

        // Send via WebSocket only
        const success = sendMessage(message, selectedContact.value);

        // If WebSocket send fails, we'll handle it in the component
        return success;
    };

    // Disconnect WebSocket
    const disconnectWebSocket = () => {
        if (ws.value) {
            // Send user leave notification
            if (userStore.user.isSetup) {
                try {
                    const leaveData = {
                        userLeave: {
                            name: userStore.user.name,
                        },
                    };
                    ws.value.send(JSON.stringify(leaveData));
                } catch (error) {
                    console.error("Error sending user leave:", error);
                }
            }

            ws.value.close();
            ws.value = null;
        }
        isConnected.value = false;
    };

    return {
        contacts: sortedContacts,
        messages,
        selectedContact,
        isConnected,
        selectedContactMessages,
        totalUnreadCount,
        newContactsCount,
        connectWebSocket,
        disconnectWebSocket,
        selectContact,
        addLocalMessage,
        sendMessage,
        sendMessageToContact,
        addOrUpdateContact,
        updateContactLastMessage,
    };
});
