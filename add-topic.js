
// BASIC MATHS - SUPABASE TOPIC EDITOR

const DAD_USER_ID = "3c73b401-ce0b-4259-a3af-482e936bb750";
const STORAGE_BUCKET = "lesson-files";

const editor = document.getElementById("lesson-content");
const topicName = document.getElementById("topic-name");
const lessonHeading = document.getElementById("lesson-heading");
const coverInput = document.getElementById("cover-image");

const params = new URLSearchParams(window.location.search);
let currentTopicId = params.get("id");

let savedRange = null;
let coverFile = null;
let existingCoverImage = "";
let existingTopic = null;
let authorized = false;


// ---------- FILE HELPERS ----------

function safeFileName(name) {
    return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

async function uploadFile(file, folder, topicId) {

    const extension = file.name.includes(".")
        ? file.name.split(".").pop()
        : "file";

    const fileName =
        Date.now() + "-" +
        crypto.randomUUID() + "-" +
        safeFileName(file.name || "upload." + extension);

    const filePath =
        DAD_USER_ID + "/" +
        topicId + "/" +
        folder + "/" +
        fileName;

    const { error } = await supabaseClient
        .storage
        .from(STORAGE_BUCKET)
        .upload(filePath, file, {
            contentType: file.type,
            upsert: false
        });

    if (error) throw error;

    const { data } = supabaseClient
        .storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(filePath);

    return data.publicUrl;
}


// Convert an existing data URL into an uploaded online file
async function uploadDataUrl(dataUrl, folder, topicId, fileName) {

    const response = await fetch(dataUrl);
    const blob = await response.blob();

    const file = new File(
        [blob],
        fileName,
        { type: blob.type }
    );

    return await uploadFile(file, folder, topicId);
}


// ---------- ADMIN AUTHENTICATION ----------

async function checkEditorAccess() {

    try {

        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) throw error;

        const session = data.session;

        if (!session || session.user.id !== DAD_USER_ID) {

            await supabaseClient.auth.signOut();

            alert("Please log in using Dad's admin account.");

            window.location.href = "admin.html";
            return false;
        }

        authorized = true;
        return true;

    } catch (error) {

        console.error("Authentication error:", error);

        alert("Unable to verify admin access. Please try again.");

        window.location.href = "admin.html";
        return false;
    }
}


// ---------- LOAD EXISTING TOPIC ----------

async function loadExistingTopic() {

    if (!currentTopicId) return;

    try {

        const { data, error } = await supabaseClient
            .from("topics")
            .select("*")
            .eq("id", currentTopicId)
            .single();

        if (error) throw error;

        existingTopic = data;

        topicName.value = data.title || "";

        existingCoverImage = data.cover_image || "";

        const savedContent = data.content;

        if (savedContent && typeof savedContent === "object") {

            lessonHeading.value = savedContent.heading || data.title || "";
            editor.innerHTML = savedContent.html || "<p></p>";

        } else if (typeof savedContent === "string") {

            lessonHeading.value = data.title || "";
            editor.innerHTML = savedContent || "<p></p>";

        } else {

            lessonHeading.value = data.title || "";
            editor.innerHTML = "<p></p>";
        }

        document.querySelector(".editor-heading h1").textContent =
            "Edit Topic";

        document.querySelector(".publish-btn").textContent =
            "Update & Publish";

    } catch (error) {

        console.error("Topic loading error:", error);

        alert("Could not load this topic: " + error.message);

        window.location.href = "admin.html";
    }
}


// ---------- CURSOR POSITION ----------

function saveCursor() {

    const selection = window.getSelection();

    if (
        selection.rangeCount &&
        editor.contains(selection.anchorNode)
    ) {
        savedRange = selection.getRangeAt(0).cloneRange();
    }
}

editor.addEventListener("keyup", saveCursor);
editor.addEventListener("mouseup", saveCursor);
editor.addEventListener("input", saveCursor);


function restoreCursor() {

    editor.focus();

    if (
        savedRange &&
        editor.contains(savedRange.commonAncestorContainer)
    ) {

        const selection = window.getSelection();

        selection.removeAllRanges();
        selection.addRange(savedRange);

    } else {

        savedRange = null;
    }
}


function insertElement(element) {

    restoreCursor();

    if (savedRange) {

        savedRange.deleteContents();
        savedRange.insertNode(element);

        savedRange.setStartAfter(element);
        savedRange.collapse(true);

        const selection = window.getSelection();

        selection.removeAllRanges();
        selection.addRange(savedRange);

    } else {

        editor.appendChild(element);
    }

    saveCursor();
}


// ---------- INSERT TEXT ----------

document.getElementById("insert-text").onclick = function() {

    const paragraph = document.createElement("p");

    paragraph.textContent = "Write your explanation here...";

    insertElement(paragraph);
};


// ---------- INSERT IMAGE ----------

document.getElementById("insert-image").onclick = function() {

    saveCursor();

    document.getElementById("image-file").click();
};


document.getElementById("image-file").onchange = function(event) {

    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        alert("Please select an image.");

        event.target.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function() {

        const image = document.createElement("img");

        image.src = reader.result;
        image.alt = "Lesson illustration";
        image.style.maxWidth = "100%";
        image.style.height = "auto";
        image.style.display = "block";
        image.style.margin = "20px 0";

        insertElement(image);

        event.target.value = "";
    };

    reader.readAsDataURL(file);
};


// ---------- INSERT YOUTUBE VIDEO ----------

document.getElementById("insert-video").onclick = function() {

    saveCursor();

    const url = prompt("Paste your YouTube video URL:");

    if (!url) return;

    try {

        const parsed = new URL(url);

        let videoId = "";

        if (parsed.hostname === "youtu.be") {

            videoId = parsed.pathname.slice(1);

        } else if (
            ["youtube.com", "www.youtube.com", "m.youtube.com"]
                .includes(parsed.hostname)
        ) {

            videoId = parsed.searchParams.get("v") || "";

            if (parsed.pathname.startsWith("/embed/")) {
                videoId = parsed.pathname.split("/")[2];
            }

        }

        if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
            throw new Error("Invalid video");
        }

        const iframe = document.createElement("iframe");

        iframe.src = "https://www.youtube.com/embed/" + videoId;
        iframe.width = "560";
        iframe.height = "315";
        iframe.style.maxWidth = "100%";
        iframe.style.display = "block";
        iframe.style.margin = "20px 0";
        iframe.allowFullscreen = true;
        iframe.title = "Lesson video";

        insertElement(iframe);

    } catch {

        alert("Please enter a valid YouTube URL.");
    }
};


// ---------- INSERT PDF ----------

document.getElementById("insert-pdf").onclick = function() {

    saveCursor();

    document.getElementById("pdf-file").click();
};


document.getElementById("pdf-file").onchange = function(event) {

    const file = event.target.files[0];

    if (!file) return;

    if (file.type !== "application/pdf") {

        alert("Please select a PDF file.");

        event.target.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function() {

        const link = document.createElement("a");

        link.href = reader.result;
        link.textContent = "📄 " + file.name;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.style.display = "block";
        link.style.margin = "20px 0";

        insertElement(link);

        event.target.value = "";
    };

    reader.readAsDataURL(file);
};


// ---------- INSERT EXTERNAL LINK ----------

document.getElementById("insert-link").onclick = function() {

    saveCursor();

    const url = prompt("Enter website URL:");

    if (!url) return;

    try {

        const parsed = new URL(url);

        if (!["http:", "https:"].includes(parsed.protocol)) {
            throw new Error("Invalid URL");
        }

        const link = document.createElement("a");

        link.href = parsed.href;
        link.textContent =
            prompt("Enter link text:") || parsed.hostname;

        link.target = "_blank";
        link.rel = "noopener noreferrer";

        insertElement(link);

    } catch {

        alert("Please enter a valid website URL.");
    }
};


// ---------- FORMATTING TOOLBAR ----------

document.querySelectorAll("[data-command]").forEach(function(button) {

    button.addEventListener("mousedown", function(event) {

        event.preventDefault();

        restoreCursor();

        document.execCommand(
            button.dataset.command,
            false,
            null
        );

        saveCursor();
    });
});


document.getElementById("text-format")
    .addEventListener("change", function() {

        restoreCursor();

        document.execCommand(
            "formatBlock",
            false,
            this.value
        );

        saveCursor();
    });


// ---------- COVER IMAGE ----------

coverInput.addEventListener("change", function() {

    const file = this.files[0];

    if (!file) {
        coverFile = null;
        return;
    }

    if (!file.type.startsWith("image/")) {

        alert("Please choose an image file.");

        this.value = "";
        coverFile = null;

        return;
    }

    coverFile = file;
});


// ---------- PREPARE LESSON FILES FOR ONLINE STORAGE ----------

async function prepareLessonContent(topicId) {

    const contentCopy = editor.cloneNode(true);

    // Upload lesson images
    const images = contentCopy.querySelectorAll("img");

    for (const image of images) {

        const source = image.getAttribute("src");

        if (source && source.startsWith("data:image/")) {

            image.src = await uploadDataUrl(
                source,
                "images",
                topicId,
                "lesson-image.png"
            );
        }
    }

    // Upload lesson PDFs
    const links = contentCopy.querySelectorAll("a");

    for (const link of links) {

        const source = link.getAttribute("href");

        if (source && source.startsWith("data:application/pdf")) {

            link.href = await uploadDataUrl(
                source,
                "pdfs",
                topicId,
                "lesson-notes.pdf"
            );
        }
    }

    return contentCopy.innerHTML;
}


// ---------- SAVE OR UPDATE TOPIC ----------

async function saveTopic(status) {

    if (!authorized) {

        alert("Please log in as Dad first.");
        return;
    }

    const title = topicName.value.trim();

    if (!title) {

        alert("Please enter a topic name.");

        topicName.focus();
        return;
    }

    if (status === "published" && !editor.innerHTML.trim()) {

        alert("Please add lesson content before publishing.");

        editor.focus();
        return;
    }

    const draftButton = document.querySelector(".draft-btn");
    const publishButton = document.querySelector(".publish-btn");

    draftButton.disabled = true;
    publishButton.disabled = true;

    const originalDraftText = draftButton.textContent;
    const originalPublishText = publishButton.textContent;

    draftButton.textContent = "Saving...";
    publishButton.textContent = "Saving...";

    try {

        const topicId = currentTopicId || crypto.randomUUID();

        // Upload cover image if a new one was selected
        let coverImageUrl = existingCoverImage;

        if (coverFile) {

            coverImageUrl = await uploadFile(
                coverFile,
                "covers",
                topicId
            );
        }

        // Upload lesson images and PDFs
        const htmlContent = await prepareLessonContent(topicId);

        const topicData = {

            title: title,

            cover_image: coverImageUrl || null,

            content: {
                heading: lessonHeading.value.trim() || title,
                html: htmlContent
            },

            status: status,

            updated_at: new Date().toISOString()
        };

        let result;

        if (currentTopicId) {

            result = await supabaseClient
                .from("topics")
                .update(topicData)
                .eq("id", currentTopicId);

        } else {

            result = await supabaseClient
                .from("topics")
                .insert({
                    id: topicId,
                    ...topicData
                });
        }

        if (result.error) throw result.error;

        currentTopicId = topicId;
        existingCoverImage = coverImageUrl || "";
        coverFile = null;
        existingTopic = topicData;

        coverInput.value = "";

        alert(
            status === "published"
                ? "Topic published successfully!"
                : "Draft saved successfully!"
        );

    } catch (error) {

        console.error("Topic saving error:", error);

        alert("Unable to save topic: " + error.message);

    } finally {

        draftButton.disabled = false;
        publishButton.disabled = false;

        draftButton.textContent = originalDraftText;
        publishButton.textContent =
            currentTopicId ? "Update & Publish" : originalPublishText;
    }
}


// ---------- BUTTON ACTIONS ----------

document.querySelector(".publish-btn").addEventListener("click", function() {

    saveTopic("published");
});


document.querySelector(".draft-btn").addEventListener("click", function() {

    saveTopic("draft");
});


// ---------- START EDITOR ----------

async function startEditor() {

    const hasAccess = await checkEditorAccess();

    if (!hasAccess) return;

    await loadExistingTopic();
}

startEditor();

// ---------- UPLOAD VIDEO FROM COMPUTER ----------

document.getElementById("insert-upload-video").onclick = function() {

    saveCursor();

    document.getElementById("video-file").click();
};


document.getElementById("video-file").onchange = function(event) {

    const file = event.target.files[0];

    if (!file) return;

    if (!["video/mp4", "video/webm"].includes(file.type)) {

        alert("Please select an MP4 or WebM video.");

        event.target.value = "";
        return;
    }

    // Keep uploads within a practical size for the free storage tier.
    if (file.size > 50 * 1024 * 1024) {

        alert("Please choose a video smaller than 50 MB.");

        event.target.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function() {

        const video = document.createElement("video");

        video.src = reader.result;
        video.controls = true;
        video.preload = "metadata";
        video.style.width = "100%";
        video.style.maxWidth = "650px";
        video.style.display = "block";
        video.style.margin = "20px 0";

        insertElement(video);

        event.target.value = "";
    };

    reader.readAsDataURL(file);
};


// ---------- SAVE VIDEO FILES TO SUPABASE ----------
// This replaces the earlier prepareLessonContent function.

async function prepareLessonContent(topicId) {

    const contentCopy = editor.cloneNode(true);

    // Upload lesson images
    const images = contentCopy.querySelectorAll("img");

    for (const image of images) {

        const source = image.getAttribute("src");

        if (source && source.startsWith("data:image/")) {

            image.src = await uploadDataUrl(
                source,
                "images",
                topicId,
                "lesson-image.png"
            );
        }
    }

    // Upload lesson PDFs
    const links = contentCopy.querySelectorAll("a");

    for (const link of links) {

        const source = link.getAttribute("href");

        if (source && source.startsWith("data:application/pdf")) {

            link.href = await uploadDataUrl(
                source,
                "pdfs",
                topicId,
                "lesson-notes.pdf"
            );
        }
    }

    // Upload computer video files
    const videos = contentCopy.querySelectorAll("video");

    for (const video of videos) {

        const source = video.getAttribute("src");

        if (source && source.startsWith("data:video/")) {

            const extension =
                source.startsWith("data:video/webm")
                    ? "webm"
                    : "mp4";

            video.src = await uploadDataUrl(
                source,
                "videos",
                topicId,
                "lesson-video." + extension
            );

            video.setAttribute("controls", "");
            video.setAttribute("preload", "metadata");
            video.style.maxWidth = "100%";
        }
    }

    return contentCopy.innerHTML;
}
