import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 8181 });

console.log("WebSocket server started on port 8181");

// Store connected users with their WebSocket connections
const connectedUsers = new Map(); // userName -> WebSocket

// Broadcast message to all connected clients
function broadcastMessage(message, excludeClient = null) {
    wss.clients.forEach((client) => {
        if (client.readyState === 1 && client !== excludeClient) {
            // WebSocket.OPEN = 1
            client.send(JSON.stringify(message));
        }
    });
}

// Send message to specific client by name
function sendToUser(userName, message) {
    const userWs = connectedUsers.get(userName);
    if (userWs && userWs.readyState === 1) {
        userWs.send(JSON.stringify(message));
    }
}

// Get current connected users for debugging
function getConnectedUsers() {
    return Array.from(connectedUsers.keys());
}

// Send existing users list to a new user
function sendExistingUsersToNewUser(ws, newUserName) {
    const existingUsers = [];

    connectedUsers.forEach((userWs, userName) => {
        // Only include users that are connected and not the new user
        if (userWs.readyState === 1 && userName !== newUserName) {
            existingUsers.push({
                name: userName,
                avatar: userWs.userAvatar,
            });
        }
    });

    if (existingUsers.length > 0) {
        const existingUsersMessage = {
            existingUsers: existingUsers,
        };
        ws.send(JSON.stringify(existingUsersMessage));
        console.log("Sent existing users to new user:", existingUsers);
        console.log("Current connected users:", getConnectedUsers());
    } else {
        console.log("No existing users to send to new user");
    }
}

wss.on("connection", function connection(ws) {
    console.log("Client connected");

    // Handle incoming messages from clients
    ws.on("message", function incoming(data) {
        try {
            const messageData = JSON.parse(data);
            console.log("Received from client:", messageData);

            if (messageData.message) {
                // Check if this is a direct message (has 'to' field)
                if (messageData.message.to) {
                    // Direct message - send only to the specified recipient
                    const directMessage = {
                        message: {
                            from: messageData.message.from,
                            message: messageData.message.message,
                            avatar: messageData.message.avatar,
                        },
                    };

                    // Send only to the recipient, not back to sender
                    sendToUser(messageData.message.to, directMessage);

                    console.log(
                        "Sent direct message from",
                        messageData.message.from,
                        "to",
                        messageData.message.to
                    );
                } else {
                    // Broadcast message to all other clients
                    const broadcastData = {
                        message: {
                            from: messageData.message.from,
                            message: messageData.message.message,
                            avatar: messageData.message.avatar,
                        },
                    };

                    broadcastMessage(broadcastData, ws);
                    console.log("Broadcasted message:", broadcastData);
                }
            } else if (messageData.userJoin) {
                const userName = messageData.userJoin.name;
                const userAvatar = messageData.userJoin.avatar;

                // Store the user's name and avatar with their connection
                ws.userName = userName;
                ws.userAvatar = userAvatar;

                // Add to connected users map
                connectedUsers.set(userName, ws);

                // Send existing users to the new user
                sendExistingUsersToNewUser(ws, userName);

                // Broadcast user join to all other clients
                const broadcastData = {
                    userJoin: {
                        name: userName,
                        avatar: userAvatar,
                    },
                };

                broadcastMessage(broadcastData, ws);
                console.log("Broadcasted user join:", broadcastData);
                console.log("Current connected users:", getConnectedUsers());
            } else if (messageData.userLeave) {
                // Broadcast user leave to all other clients
                const broadcastData = {
                    userLeave: {
                        name: messageData.userLeave.name,
                    },
                };

                broadcastMessage(broadcastData, ws);
                console.log("Broadcasted user leave:", broadcastData);
            }
        } catch (error) {
            console.error("Error processing incoming message:", error);
        }
    });

    ws.on("close", function close() {
        console.log("Client disconnected");
        console.log("Disconnected client userName:", ws.userName);
        console.log("Total connected clients:", wss.clients.size);

        // If the disconnected client had a username, notify other clients
        if (ws.userName) {
            const disconnectData = {
                userLeave: {
                    name: ws.userName,
                },
            };

            broadcastMessage(disconnectData);
            console.log("Broadcasted user disconnect:", ws.userName);

            // Remove from connected users map
            connectedUsers.delete(ws.userName);

            // Clean up the user data
            ws.userName = null;
            ws.userAvatar = null;

            console.log(
                "Current connected users after disconnect:",
                getConnectedUsers()
            );
        } else {
            console.log("Disconnected client had no userName");
        }
    });

    ws.on("error", function error(err) {
        console.error("WebSocket error:", err);
        console.log("Error client userName:", ws.userName);

        // Also handle disconnection on error
        if (ws.userName) {
            const disconnectData = {
                userLeave: {
                    name: ws.userName,
                },
            };

            broadcastMessage(disconnectData);
            console.log("Broadcasted user disconnect on error:", ws.userName);

            // Remove from connected users map
            connectedUsers.delete(ws.userName);

            // Clean up the user data
            ws.userName = null;
            ws.userAvatar = null;
        }
    });
});

console.log("WebSocket server is ready to accept connections");
