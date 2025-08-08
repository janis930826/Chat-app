<template>
    <div class="contact-list">
        <div class="contact-list-header">
            <div class="tabs">
                <div class="tab active">
                    <span>Recent</span>
                    <q-badge
                        v-if="totalUnreadCount > 0"
                        color="red"
                        :label="totalUnreadCount.toString()"
                        class="tab-badge" />
                </div>
                <div class="tab">
                    <span>New</span>
                    <q-badge
                        v-if="newContactsCount > 0"
                        color="red"
                        :label="newContactsCount.toString()"
                        class="tab-badge" />
                </div>
            </div>
            <div class="connection-status">
                <q-icon
                    :name="isConnected ? 'wifi' : 'wifi_off'"
                    :color="isConnected ? 'green' : 'red'"
                    size="sm" />
                <span class="status-text">{{
                    isConnected ? "Connected" : "Disconnected"
                }}</span>
            </div>
        </div>

        <div class="contact-list-content">
            <div
                v-for="contact in contacts"
                :key="contact.name"
                class="contact-item"
                :class="{ active: selectedContact === contact.name }"
                @click="selectContact(contact.name)">
                <div class="contact-avatar">
                    <span v-if="contact.avatar" class="avatar-emoji">{{
                        contact.avatar
                    }}</span>
                    <span v-else class="avatar-placeholder">👤</span>
                    <span
                        v-if="contact.isOnline"
                        class="online-indicator"></span>
                </div>
                <div class="contact-info">
                    <div class="contact-name">{{ contact.name }}</div>
                    <div class="contact-message">
                        {{ contact.lastMessage || "No messages yet" }}
                    </div>
                </div>
                <div class="contact-meta">
                    <div class="contact-time">
                        {{ formatTime(contact.lastMessageTime) }}
                    </div>
                    <div v-if="contact.unreadCount > 0" class="unread-badge">
                        {{ contact.unreadCount }}
                    </div>
                </div>
            </div>

            <div v-if="contacts.length === 0" class="no-contacts">
                <q-icon name="chat" size="48px" color="grey-4" />
                <p>No contacts yet. Messages will appear here when received.</p>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useChatStore } from "@/stores/chat";
import { QIcon, QAvatar, QBadge } from "quasar";

const chatStore = useChatStore();

const contacts = computed(() => chatStore.contacts);
const selectedContact = computed(() => chatStore.selectedContact);
const isConnected = computed(() => chatStore.isConnected);
const totalUnreadCount = computed(() => chatStore.totalUnreadCount);
const newContactsCount = computed(() => chatStore.newContactsCount);

const selectContact = (contactName: string) => {
    chatStore.selectContact(contactName);
};

const formatTime = (date: Date): string => {
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
        return date.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        });
    } else if (diffInHours < 48) {
        return "Yesterday";
    } else {
        return date.toLocaleDateString("en-US", {
            month: "2-digit",
            day: "2-digit",
            year: "2-digit",
        });
    }
};
</script>

<style scoped>
.contact-list {
    height: 100%;
    display: flex;
    flex-direction: column;
}

.contact-list-header {
    padding: 16px;
    border-bottom: 1px solid #e0e0e0;
    background: white;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.tabs {
    display: flex;
    gap: 24px;
}

.tab {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: #666;
    cursor: pointer;
    padding: 4px 8px;
    border-radius: 4px;
    transition: color 0.2s;
}

.tab.active {
    color: #1976d2;
}

.tab:hover {
    color: #1976d2;
}

.tab-badge {
    font-size: 10px;
}

.connection-status {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #666;
}

.status-text {
    font-size: 12px;
}

.contact-list-content {
    flex: 1;
    overflow-y: auto;
}

.contact-item {
    display: flex;
    align-items: center;
    padding: 12px 16px;
    border-bottom: 1px solid #f0f0f0;
    cursor: pointer;
    transition: background-color 0.2s;
}

.contact-item:hover {
    background-color: #f5f5f5;
}

.contact-item.active {
    background-color: #e3f2fd;
}

.contact-avatar {
    margin-right: 12px;
    position: relative;
}

.avatar-emoji {
    font-size: 24px;
    line-height: 1;
}

.avatar-placeholder {
    font-size: 24px;
    line-height: 1;
}

.online-indicator {
    position: absolute;
    bottom: 0;
    right: 0;
    width: 10px;
    height: 10px;
    background-color: green;
    border-radius: 50%;
    border: 2px solid white;
}

.contact-info {
    flex: 1;
    min-width: 0;
}

.contact-name {
    font-weight: 600;
    color: #333;
    margin-bottom: 2px;
    font-size: 14px;
}

.contact-message {
    color: #666;
    font-size: 13px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-bottom: 2px;
}

.contact-meta {
    display: flex;
    align-items: center;
    gap: 8px;
    color: #999;
    font-size: 11px;
}

.contact-time {
    /* color: #999; */
    font-size: 11px;
}

.unread-badge {
    background-color: #1976d2;
    color: white;
    border-radius: 10px;
    padding: 2px 8px;
    font-size: 12px;
    font-weight: bold;
}

.no-contacts {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 200px;
    color: #999;
    text-align: center;
}

.no-contacts p {
    margin: 16px 0 0 0;
    font-size: 14px;
}
</style>
