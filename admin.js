
// BASIC MATHS - SUPABASE ADMIN DASHBOARD

const DAD_USER_ID = "3c73b401-ce0b-4259-a3af-482e936bb750";
const STORAGE_BUCKET = "lesson-files";

const loginSection = document.getElementById("admin-login-section");
const dashboard = document.getElementById("admin-dashboard");

const loginForm = document.getElementById("admin-login-form");
const loginMessage = document.getElementById("login-message");
const logoutButton = document.getElementById("admin-logout-button");

const announcementForm = document.getElementById("announcement-form");
const announcementList = document.getElementById("admin-announcements-list");

let editingAnnouncementId = null;


// ---------- LOGIN AND DASHBOARD ----------

function showLogin(message = "") {
    loginSection.hidden = false;
    dashboard.hidden = true;
    loginMessage.textContent = message;
}

function showDashboard() {
    loginSection.hidden = true;
    dashboard.hidden = false;

    displayTopics();
    displayAnnouncements();
}


// ---------- CHECK ADMIN SESSION ----------

async function checkAdminSession() {

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        showLogin("Unable to check login. Please try again.");
        return;
    }

    const session = data.session;

    if (!session) {
        showLogin();
        return;
    }

    if (session.user.id !== DAD_USER_ID) {
        await supabaseClient.auth.signOut();
        showLogin("This account does not have admin access.");
        return;
    }

    showDashboard();
}


// ---------- ADMIN LOGIN ----------

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("admin-email").value.trim();
    const password = document.getElementById("admin-password").value;

    const loginButton = loginForm.querySelector('button[type="submit"]');

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";
    loginMessage.textContent = "";

    try {

        const { data, error } = await supabaseClient.auth.signInWithPassword({
            email: email,
            password: password
        });

        if (error) throw error;

        if (data.user.id !== DAD_USER_ID) {
            await supabaseClient.auth.signOut();
            throw new Error("This account does not have admin access.");
        }

        loginForm.reset();
        showDashboard();

    } catch (error) {

        loginMessage.textContent = error.message;

    } finally {

        loginButton.disabled = false;
        loginButton.textContent = "Login";
    }
});


// ---------- ADMIN LOGOUT ----------

logoutButton.addEventListener("click", async function() {

    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert("Logout failed: " + error.message);
        return;
    }

    showLogin("You have logged out successfully.");
});


// ---------- TOPIC MANAGEMENT FROM SUPABASE ----------

async function displayTopics() {

    const topicList = document.getElementById("admin-topics-list");

    topicList.innerHTML = "<p>Loading topics...</p>";

    try {

        const { data: topics, error } = await supabaseClient
            .from("topics")
            .select("id, title, cover_image, status, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        topicList.innerHTML = "";

        if (!topics || topics.length === 0) {
            topicList.innerHTML = "<p>No topics added yet.</p>";
            return;
        }

        const grid = document.createElement("div");
        grid.className = "admin-topics-grid";

        topics.forEach(function(topic) {

            const card = document.createElement("div");
            card.className = "admin-topic-card";

            if (topic.cover_image) {

                const image = document.createElement("img");

                image.src = topic.cover_image;
                image.alt = topic.title;
                image.className = "admin-topic-cover";

                card.appendChild(image);

            } else {

                const placeholder = document.createElement("div");

                placeholder.className = "admin-topic-placeholder";
                placeholder.textContent = "∑";

                card.appendChild(placeholder);
            }

            const title = document.createElement("h3");
            title.textContent = topic.title;

            card.appendChild(title);

            const status = document.createElement("p");

            status.textContent =
                topic.status === "published" ? "Published" : "Draft";

            status.className = "admin-topic-status";

            card.appendChild(status);

            const actions = document.createElement("div");
            actions.className = "admin-topic-actions";

            // EDIT BUTTON
            const editButton = document.createElement("button");

            editButton.type = "button";
            editButton.textContent = "Edit";

            editButton.onclick = function() {

                window.location.href =
                    "add-topic.html?id=" + encodeURIComponent(topic.id);
            };

            // DELETE BUTTON
            const deleteButton = document.createElement("button");

            deleteButton.type = "button";
            deleteButton.textContent = "Delete";
            deleteButton.className = "delete-topic-button";

            deleteButton.onclick = async function() {

                if (!confirm("Are you sure you want to delete this topic?")) {
                    return;
                }

                deleteButton.disabled = true;

                try {

                    const { error } = await supabaseClient
                        .from("topics")
                        .delete()
                        .eq("id", topic.id);

                    if (error) throw error;

                    alert("Topic deleted successfully!");

                    displayTopics();

                } catch (error) {

                    alert("Unable to delete topic: " + error.message);
                    deleteButton.disabled = false;
                }
            };

            actions.appendChild(editButton);
            actions.appendChild(deleteButton);

            card.appendChild(actions);
            grid.appendChild(card);
        });

        topicList.appendChild(grid);

    } catch (error) {

        console.error("Topic loading error:", error);

        topicList.textContent =
            "Unable to load topics: " + error.message;
    }
}


// ---------- ANNOUNCEMENT MANAGEMENT ----------

async function displayAnnouncements() {

    announcementList.innerHTML = "<p>Loading announcements...</p>";

    const { data, error } = await supabaseClient
        .from("announcements")
        .select("id, title, link, created_at")
        .order("created_at", { ascending: false });

    if (error) {

        announcementList.textContent =
            "Unable to load announcements: " + error.message;

        return;
    }

    announcementList.innerHTML = "";

    if (!data || data.length === 0) {

        announcementList.innerHTML =
            "<p>No announcements added yet.</p>";

        return;
    }

    data.forEach(function(announcement) {

        const card = document.createElement("div");
        card.className = "admin-announcement-card";

        const title = document.createElement("h3");
        title.textContent = announcement.title;

        const editButton = document.createElement("button");

        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.onclick = function() {

            document.getElementById("announcement-title").value =
                announcement.title;

            document.getElementById("announcement-link").value =
                announcement.link;

            editingAnnouncementId = announcement.id;

            announcementForm.querySelector(
                'button[type="submit"]'
            ).textContent = "Update Announcement";

            announcementForm.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
        };

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-topic-button";

        deleteButton.onclick = async function() {

            if (!confirm("Delete this announcement?")) return;

            const { error } = await supabaseClient
                .from("announcements")
                .delete()
                .eq("id", announcement.id);

            if (error) {
                alert("Unable to delete: " + error.message);
                return;
            }

            displayAnnouncements();
        };

        card.appendChild(title);
        card.appendChild(editButton);
        card.appendChild(deleteButton);

        announcementList.appendChild(card);
    });
}


// ---------- PUBLISH OR UPDATE ANNOUNCEMENT ----------

announcementForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const title = document
        .getElementById("announcement-title")
        .value.trim();

    const link = document
        .getElementById("announcement-link")
        .value.trim();

    const submitButton = announcementForm.querySelector(
        'button[type="submit"]'
    );

    if (!title || !link) {
        alert("Please enter the title and destination link.");
        return;
    }

    let parsedLink;

    try {

        parsedLink = new URL(link);

        if (!["http:", "https:"].includes(parsedLink.protocol)) {
            throw new Error("Invalid link");
        }

    } catch {

        alert("Please enter a valid website link.");
        return;
    }

    submitButton.disabled = true;

    try {

        let result;

        if (editingAnnouncementId) {

            result = await supabaseClient
                .from("announcements")
                .update({
                    title: title,
                    link: parsedLink.href
                })
                .eq("id", editingAnnouncementId);

        } else {

            result = await supabaseClient
                .from("announcements")
                .insert({
                    title: title,
                    link: parsedLink.href
                });
        }

        if (result.error) throw result.error;

        editingAnnouncementId = null;

        announcementForm.reset();

        submitButton.textContent = "Publish Announcement";

        await displayAnnouncements();

        alert("Announcement saved successfully!");

    } catch (error) {

        alert("Unable to save announcement: " + error.message);

    } finally {

        submitButton.disabled = false;
    }
});


// ---------- START ADMIN DASHBOARD ----------

checkAdminSession();
