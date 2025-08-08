import { createRouter, createWebHistory } from "vue-router";
import LandingPage from "../components/LandingPage.vue";
import ChatView from "../views/ChatView.vue";

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: "/",
            name: "landing",
            component: LandingPage,
        },
        {
            path: "/chat",
            name: "chat",
            component: ChatView,
        },
    ],
});

export default router;
