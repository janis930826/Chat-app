import { defineStore } from "pinia";
import { ref } from "vue";

export interface User {
    name: string;
    avatar: string;
    isSetup: boolean;
}

export const useUserStore = defineStore("user", () => {
    const user = ref<User>({
        name: "",
        avatar: "",
        isSetup: false,
    });

    const avatars = [
        "👨‍💼",
        "👩‍💼",
        "👨‍🎨",
        "👩‍🎨",
        "👨‍🔬",
        "👩‍🔬",
        "👨‍⚕️",
        "👩‍⚕️",
        "👨‍🏫",
        "👩‍🏫",
        "👨‍💻",
        "👩‍💻",
        "👨‍🚀",
        "👩‍🚀",
        "👨‍🎭",
        "👩‍🎭",
        "👨‍🎪",
        "👩‍🎪",
        "👨‍🎧",
        "👩‍🎧",
        "👨‍🎤",
        "👩‍🎤",
    ];

    const setupUser = (name: string, avatar: string) => {
        user.value = {
            name: name.trim(),
            avatar: avatar,
            isSetup: true,
        };

        // Save to localStorage
        localStorage.setItem("chat-user", JSON.stringify(user.value));
    };

    const loadUser = () => {
        const saved = localStorage.getItem("chat-user");
        if (saved) {
            user.value = JSON.parse(saved);
        }
    };

    const clearUser = () => {
        user.value = {
            name: "",
            avatar: "",
            isSetup: false,
        };
        localStorage.removeItem("chat-user");
    };

    return {
        user,
        avatars,
        setupUser,
        loadUser,
        clearUser,
    };
});
