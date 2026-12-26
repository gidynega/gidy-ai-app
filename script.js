
/* =========================================================
   GIDY AI — COMPLETE FRONTEND JAVASCRIPT V5.0

   FEATURES:
   - Supabase Authentication
   - User Profile Dropdown
   - Conversation History
   - New Conversation
   - Mobile Sidebar Navigation
   - Real-Time AI Response Streaming
   - JSON Response Compatibility
   - Multiple File Upload
   - Image, PDF, Document, Audio and Video Selection
   - Markdown Rendering
   - Learning Suggestions
   - Attachment Preview
   ========================================================= */


// =========================================================
// 1. CONFIGURATION
// =========================================================

const GIDY_CONFIG = {
    API_URL:
        "https://bold-smoke-695fgidy-ai-backend.gidynega.workers.dev",

    SUPABASE_URL:
        "https://gdeekbojxavbrplxwwjd.supabase.co",

    SUPABASE_ANON_KEY:
        "sb_publishable_RNZ44Wp5_AKFk37YGH7poQ_WbYRkaJY",

    CHAT_ENDPOINT: "/chat",

    STREAM_ENDPOINT: "/chat-stream",

    HISTORY_ENDPOINT: "/history",

    MAX_FILES: 8,

    MAX_FILE_SIZE: 10 * 1024 * 1024,

    MAX_TOTAL_SIZE: 20 * 1024 * 1024
};

const API_URL = GIDY_CONFIG.API_URL;

const SUPABASE_URL = GIDY_CONFIG.SUPABASE_URL;

const SUPABASE_ANON_KEY =
    GIDY_CONFIG.SUPABASE_ANON_KEY;


// Initialize Supabase

const supabaseClient = window.supabase
    ? window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_ANON_KEY
    )
    : null;


// =========================================================
// 2. DOM ELEMENTS
// =========================================================

const $ = id => document.getElementById(id);


// Authentication

const profileMenuBtn = $("profileMenuBtn");
const authDropdown = $("authDropdown");
const authEmail = $("authEmail");
const authPassword = $("authPassword");

const signUpBtn = $("signUpBtn");
const signInBtn = $("signInBtn");
const signOutBtn = $("signOutBtn");
const resetPasswordBtn = $("resetPasswordBtn");

const authStatus = $("authStatus");
const authMessage = $("authMessage");
const authForms = $("authForms");
const userAvatarChar = $("userAvatarChar");


// Chat

const chatForm = $("chatForm");
const userInput = $("userInput");
const messages = $("messages");
const welcome = $("welcome");
const sendBtn = $("sendBtn");


// Sidebar

const sidebar = $("sidebar");
const menuBtn = $("menuBtn");
const sidebarCloseBtn = $("sidebarCloseBtn");

const newChat = $("newChat");
const clearChat = $("clearChat");
const historyList = $("historyList");


// Attachments

const attachmentButton = $("attachmentButton");
const attachmentOptions = $("attachmentOptions");
const attachmentPreview = $("attachmentPreview");

const imageInput = $("imageInput");
const pdfInput = $("pdfInput");
const documentInput = $("documentInput");
const audioInput = $("audioInput");
const videoInput = $("videoInput");

const chooseImage = $("chooseImage");
const chooseCamera = $("chooseCamera");
const choosePDF = $("choosePDF");
const chooseAudio = $("chooseAudio");
const chooseVideo = $("chooseVideo");


// Voice controls

const voiceButton = $("voiceButton");
const speakReplies = $("speakReplies");


// =========================================================
// 3. APPLICATION STATE
// =========================================================

let currentUser = null;

let conversationId =
    localStorage.getItem(
        "gidy_ai_current_conversation"
    ) || createId();

let attachments = [];

let isSending = false;

let activeStreamController = null;


// Generate unique conversation ID

function createId() {

    return "gidy-" +
        Date.now() +
        "-" +
        Math.random().toString(36).slice(2, 9);

}


// =========================================================
// GIDY AI — DEVICE & BROWSER BACK NAVIGATION
// =========================================================

const GIDY_NAV = {
    initialized: false
};

// Open an overlay and create a browser history entry
function openGidyOverlay(name) {

    if (
        history.state?.gidyAI &&
        history.state.overlay === name
    ) return;

    history.pushState(
        {
            gidyAI: true,
            screen: "chat",
            overlay: name
        },
        "",
        location.href
    );

}

// Close an overlay using browser history
function closeGidyOverlay(name) {

    if (
        history.state?.gidyAI &&
        history.state.overlay === name
    ) {

        history.back();

    }

}

// Synchronize menus with the current history state
function syncGidyNavigation() {

    const overlay = history.state?.gidyAI
        ? history.state.overlay
        : null;

    if (sidebar) {
        sidebar.classList.toggle(
            "open",
            overlay === "sidebar"
        );
    }

    if (authDropdown) {
        authDropdown.hidden =
            overlay !== "profile";
    }

    if (attachmentOptions) {
        attachmentOptions.hidden =
            overlay !== "attachment";
    }

}

// Initialize navigation
function initGidyNavigation() {

    if (GIDY_NAV.initialized) return;

    GIDY_NAV.initialized = true;

    if (!history.state?.gidyAI) {

        history.replaceState(
            {
                gidyAI: true,
                screen: "chat",
                overlay: null
            },
            "",
            location.href
        );

    }

    window.addEventListener("popstate", () => {

        syncGidyNavigation();

    });

}

initGidyNavigation();

// =========================================================
// 4. SIDEBAR NAVIGATION
// =========================================================

function openSidebar() {

    if (sidebar?.classList.contains("open")) return;

    openGidyOverlay("sidebar");

    sidebar?.classList.add("open");

}

function closeSidebar() {

    if (!sidebar?.classList.contains("open")) return;

    if (history.state?.overlay === "sidebar") {

        closeGidyOverlay("sidebar");

    } else {

        sidebar.classList.remove("open");

    }

}

function toggleSidebar() {

    if (sidebar?.classList.contains("open")) {

        closeSidebar();

    } else {

        openSidebar();

    }

}

// Open sidebar
menuBtn?.addEventListener("click", e => {

    e.stopPropagation();

    toggleSidebar();

});

// Close sidebar
sidebarCloseBtn?.addEventListener("click", e => {

    e.stopPropagation();

    closeSidebar();

});

// Close sidebar outside
document.addEventListener("click", e => {

    if (
        sidebar?.classList.contains("open") &&
        !sidebar.contains(e.target) &&
        !menuBtn?.contains(e.target)
    ) {

        closeSidebar();

    }

});


// =========================================================
// 5. SUPABASE AUTHENTICATION
// =========================================================

function showAuthMessage(message, isError = false) {

    if (!authMessage) return;

    authMessage.textContent = message;

    authMessage.style.color = isError
        ? "#ff6b6b"
        : "#65eee4";

}


// Update account interface

function updateAccountInterface(user) {

    currentUser = user || null;

    if (authStatus) {

        authStatus.textContent = user
            ? "Signed in: " + user.email
            : "Not signed in";

    }

    if (userAvatarChar) {

        userAvatarChar.textContent = user
            ? user.email.charAt(0).toUpperCase()
            : "👤";

    }

    if (authForms) {

        authForms.hidden = !!user;

    }

    if (signOutBtn) {

        signOutBtn.hidden = !user;

    }

}

// =========================================================
// PROFILE MENU — BACK NAVIGATION
// =========================================================

// Open and close profile menu
profileMenuBtn?.addEventListener("click", e => {

    e.stopPropagation();

    if (!authDropdown) return;

    if (authDropdown.hidden) {

        openGidyOverlay("profile");

        authDropdown.hidden = false;

    } else {

        closeGidyOverlay("profile");

    }

});

// Close profile menu outside
document.addEventListener("click", e => {

    if (
        authDropdown &&
        !authDropdown.hidden &&
        !authDropdown.contains(e.target) &&
        !profileMenuBtn?.contains(e.target)
    ) {

        closeGidyOverlay("profile");

    }

});


// CREATE ACCOUNT

signUpBtn?.addEventListener("click", async () => {

    if (!supabaseClient) {

        return showAuthMessage(
            "Supabase is not loaded.",
            true
        );

    }

    const email = authEmail?.value.trim();

    const password = authPassword?.value;

    if (!email || !password) {

        return showAuthMessage(
            "Enter your email and password.",
            true
        );

    }

    try {

        const { data, error } =
            await supabaseClient.auth.signUp({
                email,
                password
            });

        if (error) throw error;

        if (data.session) {

            updateAccountInterface(data.user);

            showAuthMessage(
                "Account created successfully!"
            );

        } else {

            showAuthMessage(
                "Account created. Check your email to confirm your account."
            );

        }

    } catch (error) {

        showAuthMessage(error.message, true);

    }

});


// LOGIN

signInBtn?.addEventListener("click", async () => {

    if (!supabaseClient) {

        return showAuthMessage(
            "Supabase is not loaded.",
            true
        );

    }

    const email = authEmail?.value.trim();

    const password = authPassword?.value;

    if (!email || !password) {

        return showAuthMessage(
            "Enter your email and password.",
            true
        );

    }

    try {

        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        updateAccountInterface(data.user);

        showAuthMessage("Welcome back!");

        if (authDropdown) {

            authDropdown.hidden = true;

        }

    } catch (error) {

        showAuthMessage(error.message, true);

    }

});


// LOGOUT

signOutBtn?.addEventListener("click", async () => {

    if (!supabaseClient) return;

    try {

        const { error } =
            await supabaseClient.auth.signOut();

        if (error) throw error;

        updateAccountInterface(null);

        showAuthMessage(
            "Signed out successfully."
        );

    } catch (error) {

        showAuthMessage(error.message, true);

    }

});


// PASSWORD RESET

resetPasswordBtn?.addEventListener("click", async () => {

    if (!supabaseClient) {

        return showAuthMessage(
            "Supabase is not loaded.",
            true
        );

    }

    const email = authEmail?.value.trim();

    if (!email) {

        return showAuthMessage(
            "Enter your email first.",
            true
        );

    }

    try {

        const { error } =
            await supabaseClient.auth.resetPasswordForEmail(
                email
            );

        if (error) throw error;

        showAuthMessage(
            "Password reset instructions have been sent if the account exists."
        );

    } catch (error) {

        showAuthMessage(error.message, true);

    }

});


// INITIALIZE AUTHENTICATION

async function initializeAuthentication() {

    if (!supabaseClient) return;

    try {

        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) throw error;

        updateAccountInterface(
            data.session?.user || null
        );

        supabaseClient.auth.onAuthStateChange(
            (_, session) => {

                updateAccountInterface(
                    session?.user || null
                );

            }
        );

    } catch (error) {

        console.error(
            "Authentication error:",
            error
        );

    }

}


// =========================================================
// 6. CONVERSATION HISTORY
// =========================================================

function getStoredHistory() {

    try {

        return JSON.parse(
            localStorage.getItem("gidy_ai_sessions") || "[]"
        );

    } catch (error) {

        console.error("History error:", error);

        return [];

    }

}


// SAVE CONVERSATION

function saveConversationToHistory(id, title) {

    const sessions = getStoredHistory();

    const existingIndex =
        sessions.findIndex(session => session.id === id);

    if (existingIndex > -1) {

        sessions[existingIndex].title =
            title || sessions[existingIndex].title;

        sessions[existingIndex].timestamp = Date.now();

    } else {

        sessions.unshift({

            id,

            title: title || "New Chat",

            timestamp: Date.now()

        });

    }

    localStorage.setItem(
        "gidy_ai_sessions",
        JSON.stringify(sessions)
    );

    renderSidebarHistory();

}


// DISPLAY CONVERSATION HISTORY

function renderSidebarHistory() {

    if (!historyList) return;

    historyList.innerHTML = "";

    const sessions = getStoredHistory();

    if (sessions.length === 0) {

        const empty = document.createElement("p");

        empty.textContent = "No chat history";

        empty.style.cssText =
            "font-size:11px;color:var(--muted);padding:4px 8px;";

        historyList.appendChild(empty);

        return;

    }

    sessions.forEach(session => {

        const item = document.createElement("button");

        item.type = "button";

        item.className =
            "history-item " +
            (
                session.id === conversationId
                    ? "active"
                    : ""
            );

        const titleSpan = document.createElement("span");

        titleSpan.className = "history-title";

        titleSpan.textContent =
            session.title || "New Chat";

        const deleteBtn = document.createElement("button");

        deleteBtn.type = "button";

        deleteBtn.className = "history-delete";

        deleteBtn.textContent = "×";

        deleteBtn.setAttribute(
            "aria-label",
            "Delete conversation"
        );

        deleteBtn.addEventListener("click", e => {

            e.stopPropagation();

            deleteConversationSession(session.id);

        });

        item.appendChild(titleSpan);

        item.appendChild(deleteBtn);

        item.addEventListener("click", () => {

            loadConversationSession(session.id);

        });

        historyList.appendChild(item);

    });

}


// DELETE CONVERSATION

function deleteConversationSession(id) {

    const sessions = getStoredHistory().filter(
        session => session.id !== id
    );

    localStorage.setItem(
        "gidy_ai_sessions",
        JSON.stringify(sessions)
    );

    if (conversationId === id) {

        startNewConversation();

    } else {

        renderSidebarHistory();

    }

}


// LOAD CONVERSATION

function loadConversationSession(id) {

    if (isSending) {

        alert("Please wait until the current response finishes.");

        return;

    }

    conversationId = id;

    localStorage.setItem(
        "gidy_ai_current_conversation",
        conversationId
    );

    renderSidebarHistory();

    closeSidebar();

    loadHistory();

}


// =========================================================
// 7. NEW CONVERSATION & CLEAR CHAT
// =========================================================

function startNewConversation() {

    // Stop any previous streaming request

    if (activeStreamController) {

        activeStreamController.abort();

        activeStreamController = null;

    }

    // New conversation ID

    conversationId = createId();

    localStorage.setItem(
        "gidy_ai_current_conversation",
        conversationId
    );

    // Clear messages

    if (messages) {

        messages.innerHTML = "";

    }

    // Reset attachments

    attachments = [];

    if (attachmentPreview) {

        attachmentPreview.innerHTML = "";

    }

    if (attachmentOptions) {

        attachmentOptions.hidden = true;

    }

    // Show welcome

    if (welcome) {

        welcome.style.display = "block";

    }

    // Reset input

    if (userInput) {

        userInput.value = "";

    }

    // Update history

    renderSidebarHistory();

    closeSidebar();

}


// NEW CHAT

newChat?.addEventListener("click", () => {

    if (isSending) {

        alert("Please wait until the current response finishes.");

        return;

    }

    startNewConversation();

});


// CLEAR CHAT

clearChat?.addEventListener("click", () => {

    if (confirm("Clear current conversation?")) {

        if (isSending) {

            alert("Please wait until the current response finishes.");

            return;

        }

        startNewConversation();

    }

});


// =========================================================
// 8. LEARNING AREA & SUGGESTION BUTTONS
// =========================================================

document.querySelectorAll(
    ".subject-btn, .suggestion"
).forEach(button => {

    button.addEventListener("click", () => {

        const prompt =
            button.getAttribute("data-prompt");

        if (prompt && userInput) {

            userInput.value = prompt;

            userInput.focus();

        }

        closeSidebar();

    });

});


// =========================================================
// 9. MESSAGE RENDERING
// =========================================================

function renderMessageText(content) {

    const value = String(content || "");

    if (window.marked && window.DOMPurify) {

        return window.DOMPurify.sanitize(
            window.marked.parse(value)
        );

    }

    const safeText = document.createElement("div");

    safeText.textContent = value;

    return safeText.innerHTML.replace(
        /\n/g,
        "<br>"
    );

}


// SCROLL CHAT TO BOTTOM

function scrollToBottom() {

    const area = $("chatArea");

    if (area) {

        area.scrollTop = area.scrollHeight;

    }

}


// ADD MESSAGE

function addMessage(role, content) {

    if (!messages) return null;

    const message = document.createElement("div");

    message.className =
        "message " +
        (
            role === "user"
                ? "user-message"
                : "ai-message"
        );

    const avatar = document.createElement("div");

    avatar.className = "avatar";

    avatar.textContent =
        role === "user"
            ? "👤"
            : "🤖";

    const contentBox = document.createElement("div");

    contentBox.className = "message-content";

    const name = document.createElement("div");

    name.className = "message-name";

    name.textContent =
        role === "user"
            ? "You"
            : "Gidy AI";

    const text = document.createElement("div");

    text.className = "message-text";

    text.innerHTML = renderMessageText(content);

    contentBox.appendChild(name);

    contentBox.appendChild(text);

    message.appendChild(avatar);

    message.appendChild(contentBox);

    messages.appendChild(message);

    if (welcome) {

        welcome.style.display = "none";

    }

    scrollToBottom();

    return text;

}


// =========================================================
// 10. RESPONSE DISPLAY
// =========================================================

// Display a complete response

function displayCompleteResponse(fullText) {

    return addMessage(
        "assistant",
        fullText
    );

}


// Compatibility helper for older code

async function streamTextResponse(fullText) {

    return displayCompleteResponse(fullText);

}


// =========================================================
// 11. BACKEND API CONNECTION
// =========================================================

async function apiRequest(path, options = {}) {

    const response = await fetch(
        API_URL + path,
        options
    );

    let data;

    try {

        data = await response.json();

    } catch (error) {

        throw new Error(
            "The server returned an invalid response."
        );

    }

    if (!response.ok || data.success === false) {

        throw new Error(
            data.error ||
            "Server error: " + response.status
        );

    }

    return data;

}


// =========================================================
// 12. LOAD CONVERSATION HISTORY FROM BACKEND
// =========================================================

async function loadHistory() {

    try {

        const data = await apiRequest(
            GIDY_CONFIG.HISTORY_ENDPOINT +
            "?conversationId=" +
            encodeURIComponent(conversationId)
        );

        if (!messages) return;

        messages.innerHTML = "";

        if (!data.success || !data.messages?.length) {

            if (welcome) {

                welcome.style.display = "block";

            }

            return;

        }

        if (welcome) {

            welcome.style.display = "none";

        }

        data.messages.forEach(item => {

            addMessage(
                item.role,
                item.content
            );

        });

    } catch (error) {

        console.warn(
            "No active history found:",
            error
        );

    }

}


// =========================================================
// 13. REAL-TIME STREAMING ENGINE
// =========================================================

// Extract text from different SSE event formats

function extractStreamText(payload, eventName = "") {

    if (typeof payload === "string") {

        return payload;

    }

    if (!payload || typeof payload !== "object") {

        return "";

    }

    const type = String(
        payload.type ||
        payload.event ||
        eventName ||
        ""
    ).toLowerCase();

    // Error events

    if (
        type.includes("error") ||
        payload.error
    ) {

        const errorMessage =
            typeof payload.error === "string"
                ? payload.error
                : payload.error?.message ||
                  payload.message ||
                  "AI streaming failed.";

        throw new Error(errorMessage);

    }

    // Completed events do not contain new text

    if (
        type.includes("completed") ||
        type === "done"
    ) {

        return "";

    }

    // Gemini step.delta format

    if (
        type.includes("step.delta") ||
        payload.delta?.text
    ) {

        return payload.delta?.text || "";

    }

    // Generic backend delta format

    if (
        type.includes("delta") ||
        type.includes("text")
    ) {

        return (
            payload.text ||
            payload.delta?.text ||
            ""
        );

    }

    // Generic text response

    if (typeof payload.text === "string") {

        return payload.text;

    }

    return "";

}


// Process one SSE block

function processSSEBlock(block, onText) {

    if (!block.trim()) return;

    const lines = block.split(/\r?\n/);

    let eventName = "";

    const dataLines = [];

    lines.forEach(line => {

        if (line.startsWith("event:")) {

            eventName = line
                .slice(6)
                .trim();

        }

        if (line.startsWith("data:")) {

            dataLines.push(
                line.slice(5).trim()
            );

        }

    });

    if (dataLines.length === 0) return;

    const rawData = dataLines.join("\n");

    if (rawData === "[DONE]") return;

    let payload;

    try {

        payload = JSON.parse(rawData);

    } catch (error) {

        // Support plain-text delta events

        if (
            eventName.includes("delta") ||
            eventName.includes("text")
        ) {

            onText(rawData);

        }

        return;

    }

    const textChunk = extractStreamText(
        payload,
        eventName
    );

    if (textChunk) {

        onText(textChunk);

    }

}


// READ REAL-TIME STREAM

async function readAIStream(response, onText) {

    if (!response.body) {

        throw new Error(
            "Your browser does not support response streaming."
        );

    }

    const reader = response.body.getReader();

    const decoder = new TextDecoder();

    let buffer = "";

    let completeText = "";

    try {

        while (true) {

            const { value, done } = await reader.read();

            if (done) break;

            buffer += decoder.decode(
                value,
                { stream: true }
            );

            // SSE uses blank lines to separate events

            const blocks = buffer.split(/\r?\n\r?\n/);

            buffer = blocks.pop() || "";

            for (const block of blocks) {

                processSSEBlock(block, chunk => {

                    completeText += chunk;

                    onText(chunk);

                });

            }

        }

        // Process any remaining bytes

        buffer += decoder.decode();

        if (buffer.trim()) {

            processSSEBlock(buffer, chunk => {

                completeText += chunk;

                onText(chunk);

            });

        }

    } catch (error) {

        try {

            await reader.cancel();

        } catch (_) {}

        throw error;

    }

    return completeText;

}


// =========================================================
// 14. SEND MESSAGE USING REAL-TIME STREAMING
// =========================================================

async function sendMessage(e) {

    if (e) {

        e.preventDefault();

    }

    if (isSending) return;

    if (!userInput) return;

    const text = userInput.value.trim();

    // Empty message check

    if (!text && attachments.length === 0) {

        return;

    }

    // Maximum file count

    if (attachments.length > GIDY_CONFIG.MAX_FILES) {

        alert(
            "You can upload a maximum of 8 files."
        );

        return;

    }

    // Maximum individual file size

    const oversizedFile = attachments.find(
        file => file.size > GIDY_CONFIG.MAX_FILE_SIZE
    );

    if (oversizedFile) {

        alert(
            oversizedFile.name +
            " exceeds the 10 MB file limit."
        );

        return;

    }

    // Maximum total file size

    const totalSize = attachments.reduce(
        (total, file) => total + file.size,
        0
    );

    if (totalSize > GIDY_CONFIG.MAX_TOTAL_SIZE) {

        alert(
            "Total attachment size exceeds 20 MB."
        );

        return;

    }

    // Preserve files and message for retry

    const selectedFiles = [...attachments];

    const submittedText = text;

    const submittedConversationId = conversationId;

    isSending = true;

    if (sendBtn) {

        sendBtn.disabled = true;

        sendBtn.textContent = "…";

    }

    // Display user message

    const fileNames = selectedFiles.map(
        file => "📎 " + file.name
    );

    const displayMessage = [

        text || "Please analyze my uploaded files.",

        ...fileNames

    ].join("\n\n");

    addMessage(
        "user",
        displayMessage
    );

    userInput.value = "";

    // Save conversation title

    const sessions = getStoredHistory();

    if (!sessions.some(
        session => session.id === submittedConversationId
    )) {

        const title = text
            ? text.slice(0, 24) +
              (text.length > 24 ? "..." : "")
            : selectedFiles[0]?.name ||
              "File conversation";

        saveConversationToHistory(
            submittedConversationId,
            title
        );

    }

    // Create streaming controller

    activeStreamController = new AbortController();

    let responseElement = null;

    try {

        // Create multipart request

        const formData = new FormData();

        formData.append(
            "message",
            submittedText
        );

        formData.append(
            "conversationId",
            submittedConversationId
        );

        // Attach all selected files

        selectedFiles.forEach(file => {

            formData.append(
                "files",
                file,
                file.name
            );

        });

        // Request real-time streaming

        const response = await fetch(
            API_URL + GIDY_CONFIG.STREAM_ENDPOINT,
            {

                method: "POST",

                body: formData,

                signal: activeStreamController.signal,

                headers: {

                    "Accept": "text/event-stream"

                }

            }
        );

        // Handle unsuccessful response

        if (!response.ok) {

            let errorMessage =
                "Server error: " + response.status;

            try {

                const errorData = await response.json();

                errorMessage =
                    errorData.error || errorMessage;

            } catch (_) {}

            throw new Error(errorMessage);

        }

        // Create assistant message area

        responseElement = addMessage(
            "assistant",
            ""
        );

        if (!responseElement) {

            throw new Error(
                "Unable to display the AI response."
            );

        }

        responseElement.classList.add(
            "streaming-cursor"
        );

        let streamedText = "";

        const contentType =
            response.headers.get("content-type") || "";

        // Support JSON response for compatibility

        if (
            contentType.includes("application/json")
        ) {

            const data = await response.json();

            if (data.success === false) {

                throw new Error(
                    data.error || "AI request failed."
                );

            }

            streamedText =
                data.reply ||
                data.response ||
                "";

            if (!streamedText) {

                throw new Error(
                    "No response received from Gidy AI."
                );

            }

            responseElement.innerHTML =
                renderMessageText(streamedText);

        } else {

            // REAL-TIME SSE STREAMING

            streamedText = await readAIStream(
                response,
                chunk => {

                    responseElement.dataset.rawText =
                        (responseElement.dataset.rawText || "") +
                        chunk;

                    responseElement.innerHTML =
                        renderMessageText(
                            responseElement.dataset.rawText
                        );

                    scrollToBottom();

                }
            );

        }

        responseElement.classList.remove(
            "streaming-cursor"
        );

        if (!streamedText.trim()) {

            throw new Error(
                "Gidy AI returned an empty response."
            );

        }

        // Clear attachments only after success

        attachments = [];

        if (attachmentPreview) {

            attachmentPreview.innerHTML = "";

        }

        // Unsupported files warning

        // SSE responses may not contain this metadata.
        // The JSON compatibility response can contain it.

        if (
            typeof data !== "undefined" &&
            data.unsupported &&
            data.unsupported.length > 0
        ) {

            addMessage(
                "assistant",
                "⚠️ These files were not processed: " +
                data.unsupported.join(", ")
            );

        }

    } catch (error) {

        console.error(
            "Gidy AI streaming error:",
            error
        );

        if (responseElement) {

            responseElement.classList.remove(
                "streaming-cursor"
            );

            if (
                responseElement.dataset.rawText
            ) {

                responseElement.innerHTML =
                    renderMessageText(
                        responseElement.dataset.rawText
                    );

            } else {

                responseElement.innerHTML =
                    renderMessageText(
                        "⚠️ " + error.message
                    );

            }

        } else {

            addMessage(
                "assistant",
                "⚠️ " + error.message
            );

        }

        // Restore the user's text for retry

        if (
            userInput &&
            !userInput.value.trim()
        ) {

            userInput.value = submittedText;

        }

    } finally {

        isSending = false;

        activeStreamController = null;

        if (sendBtn) {

            sendBtn.disabled = false;

            sendBtn.hidden = false;

            sendBtn.textContent = "➤";

        }

    }

}


// =========================================================
// 15. CHAT FORM EVENTS
// =========================================================

chatForm?.addEventListener(
    "submit",
    sendMessage
);


// Press Enter to send

userInput?.addEventListener("keydown", e => {

    if (
        e.key === "Enter" &&
        !e.shiftKey
    ) {

        e.preventDefault();

        sendMessage();

    }

});


// =========================================================
// 16. ATTACHMENT MENU
// =========================================================

// Open and close attachment menu

attachmentButton?.addEventListener("click", e => {

    e.preventDefault();

    e.stopPropagation();

    if (!attachmentOptions) return;

    attachmentOptions.hidden =
        !attachmentOptions.hidden;

});


// Close attachment menu outside

document.addEventListener("click", e => {

    if (
        attachmentOptions &&
        !attachmentOptions.hidden &&
        !attachmentOptions.contains(e.target) &&
        !attachmentButton?.contains(e.target)
    ) {

        attachmentOptions.hidden = true;

    }

});


// =========================================================
// 17. OPEN FILE PICKERS
// =========================================================

chooseImage?.addEventListener("click", () => {

    if (attachmentOptions) {

        attachmentOptions.hidden = true;

    }

    imageInput?.click();

});


chooseCamera?.addEventListener("click", () => {

    if (attachmentOptions) {

        attachmentOptions.hidden = true;

    }

    if (imageInput) {

        imageInput.setAttribute(
            "capture",
            "environment"
        );

        imageInput.click();

    }

});


choosePDF?.addEventListener("click", () => {

    if (attachmentOptions) {

        attachmentOptions.hidden = true;

    }

    pdfInput?.click();

});


chooseAudio?.addEventListener("click", () => {

    if (attachmentOptions) {

        attachmentOptions.hidden = true;

    }

    audioInput?.click();

});


chooseVideo?.addEventListener("click", () => {

    if (attachmentOptions) {

        attachmentOptions.hidden = true;

    }

    videoInput?.click();

});


// =========================================================
// 18. FILE SELECTION & PREVIEW
// =========================================================

function handleFileSelection(inputElement) {

    if (!inputElement) return;

    inputElement.addEventListener("change", () => {

        const files = Array.from(
            inputElement.files || []
        );

        files.forEach(file => {

            // Prevent exceeding file count

            if (
                attachments.length >= GIDY_CONFIG.MAX_FILES
            ) {

                alert(
                    "You can upload a maximum of 8 files."
                );

                return;

            }

            // Prevent duplicate file selection

            const alreadySelected = attachments.some(
                existing =>
                    existing.name === file.name &&
                    existing.size === file.size &&
                    existing.lastModified === file.lastModified
            );

            if (alreadySelected) return;

            attachments.push(file);

            // Display preview

            if (attachmentPreview) {

                const chip =
                    document.createElement("span");

                chip.className = "attachment-chip";

                chip.textContent =
                    "📎 " + file.name;

                attachmentPreview.appendChild(chip);

            }

        });

        // Reset input

        inputElement.value = "";

        // Reset camera capture

        inputElement.removeAttribute("capture");

    });

}


// Connect all file inputs

[
    imageInput,
    pdfInput,
    documentInput,
    audioInput,
    videoInput

].forEach(handleFileSelection);


// =========================================================
// 19. INITIALIZE APPLICATION
// =========================================================

function initializeGidyAI() {

    // Render local conversation history

    renderSidebarHistory();

    // Load current conversation

    loadHistory();

    // Initialize Supabase

    initializeAuthentication();

    // Close attachment menu initially

    if (attachmentOptions) {

        attachmentOptions.hidden = true;

    }

    // Enable send button

    if (sendBtn) {

        sendBtn.hidden = false;

        sendBtn.disabled = false;

        sendBtn.textContent = "➤";

    }

}


// =========================================================
// 20. START APPLICATION
// =========================================================

initializeGidyAI();


// =========================================================
// END OF GIDY AI FRONTEND JAVASCRIPT V5.0
// =========================================================
