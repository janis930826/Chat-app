<template>
    <div class="chat-container">
        <!-- Large screen layout: side by side -->
        <div class="chat-layout-large" v-if="$q.screen.gt.sm">
            <div class="contact-panel">
                <ContactList />
            </div>
            <div class="chat-panel">
                <ChatDialog />
            </div>
        </div>

        <!-- Small screen layout: stacked -->
        <div class="chat-layout-small" v-else>
            <div v-if="!selectedContact" class="contact-panel-full">
                <ContactList />
            </div>
            <div v-else class="chat-panel-full">
                <ChatDialog />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, computed, watch } from "vue";
import { useQuasar } from "quasar";
import { useRouter } from "vue-router";
import { useChatStore } from "@/stores/chat";
import { useUserStore } from "@/stores/user";
import ContactList from "@/components/ContactList.vue";
import ChatDialog from "@/components/ChatDialog.vue";

const $q = useQuasar();
const router = useRouter();
const chatStore = useChatStore();
const userStore = useUserStore();

// Computed property to check if a contact is selected
const selectedContact = computed(() => chatStore.selectedContact);

// Check if user is set up
watch(
    () => userStore.user.isSetup,
    (isSetup) => {
        if (!isSetup) {
            router.push("/");
        }
    },
    { immediate: true }
);

// Connect to WebSocket on mount
onMounted(() => {
    // Load user from localStorage
    userStore.loadUser();

    // Check if user is set up
    if (!userStore.user.isSetup) {
        router.push("/");
        return;
    }

    chatStore.connectWebSocket();
});

// Disconnect on unmount
onUnmounted(() => {
    chatStore.disconnectWebSocket();
});
</script>

<style scoped>
.chat-container {
    height: 100vh;
    width: 100vw;
    overflow: hidden;
}

.chat-layout-large {
    display: flex;
    height: 100%;
}

.contact-panel {
    width: 350px;
    border-right: 1px solid #e0e0e0;
    background: #f8f9fa;
}

.chat-panel {
    flex: 1;
    background: white;
}

.chat-layout-small {
    height: 100%;
}

.contact-panel-full {
    height: 100%;
    background: #f8f9fa;
}

.chat-panel-full {
    height: 100%;
    background: white;
}
</style>
