<template>
    <div class="landing-page">
        <div class="landing-container">
            <div class="header">
                <h1>Welcome to Chat Room</h1>
                <p>Choose your avatar and enter your name to start chatting</p>
            </div>

            <div class="setup-form">
                <div class="avatar-section">
                    <h3>Select Your Avatar</h3>
                    <div class="avatar-grid">
                        <div
                            v-for="avatar in avatars"
                            :key="avatar"
                            class="avatar-option"
                            :class="{ selected: selectedAvatar === avatar }"
                            @click="selectedAvatar = avatar">
                            <span class="avatar-emoji">{{ avatar }}</span>
                        </div>
                    </div>
                </div>

                <div class="name-section">
                    <h3>Enter Your Name</h3>
                    <input
                        v-model="userName"
                        type="text"
                        placeholder="Enter your name"
                        class="name-input"
                        maxlength="20"
                        @keyup.enter="setupUser" />
                </div>

                <button
                    @click="setupUser"
                    :disabled="!selectedAvatar || !userName.trim()"
                    class="start-button">
                    Start Chatting
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useUserStore } from "@/stores/user";

const router = useRouter();
const userStore = useUserStore();

const selectedAvatar = ref("");
const userName = ref("");

const avatars = userStore.avatars;

const setupUser = () => {
    if (selectedAvatar.value && userName.value.trim()) {
        userStore.setupUser(userName.value, selectedAvatar.value);
        router.push("/chat");
    }
};
</script>

<style scoped>
.landing-page {
    min-height: 100vh;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
}

.landing-container {
    background: white;
    border-radius: 16px;
    padding: 40px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
    max-width: 500px;
    width: 100%;
}

.header {
    text-align: center;
    margin-bottom: 40px;
}

.header h1 {
    color: #333;
    font-size: 28px;
    margin-bottom: 8px;
}

.header p {
    color: #666;
    font-size: 16px;
}

.setup-form {
    display: flex;
    flex-direction: column;
    gap: 30px;
}

.avatar-section h3,
.name-section h3 {
    color: #333;
    font-size: 18px;
    margin-bottom: 16px;
    text-align: center;
}

.avatar-grid {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 12px;
    margin-bottom: 20px;
}

.avatar-option {
    width: 50px;
    height: 50px;
    border: 2px solid #e0e0e0;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    background: white;
}

.avatar-option:hover {
    border-color: #667eea;
    transform: scale(1.05);
}

.avatar-option.selected {
    border-color: #667eea;
    background: #f0f4ff;
    transform: scale(1.1);
}

.avatar-emoji {
    font-size: 24px;
}

.name-input {
    width: 100%;
    padding: 12px 16px;
    border: 2px solid #e0e0e0;
    border-radius: 8px;
    font-size: 16px;
    transition: border-color 0.2s;
}

.name-input:focus {
    outline: none;
    border-color: #667eea;
}

.start-button {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    border: none;
    padding: 16px 32px;
    border-radius: 8px;
    font-size: 18px;
    font-weight: 600;
    cursor: pointer;
    transition: transform 0.2s;
}

.start-button:hover:not(:disabled) {
    transform: translateY(-2px);
}

.start-button:disabled {
    background: #ccc;
    cursor: not-allowed;
    transform: none;
}
</style>
