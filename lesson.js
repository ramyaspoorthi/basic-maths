
// BASIC MATHS - SECURE LESSON DISPLAY

const lessonTitle = document.getElementById("lesson-title");
const lessonDisplay = document.getElementById("lesson-display");

const params = new URLSearchParams(window.location.search);
const topicId = params.get("id");

async function displayLesson() {

    if (!topicId) {
        showNotFound();
        return;
    }

    lessonTitle.textContent = "Loading lesson...";
    lessonDisplay.textContent = "Please wait...";

    try {

        const { data: topic, error } = await supabaseClient
            .from("topics")
            .select("id, title, content, status")
            .eq("id", topicId)
            .eq("status", "published")
            .single();

        if (error) throw error;

        if (!topic) {
            showNotFound();
            return;
        }

        document.title = topic.title + " | Basic Maths";

        const content = topic.content;

        let heading = topic.title;
        let html = "";

        if (content && typeof content === "object") {

            heading = content.heading || topic.title;
            html = content.html || "";

        } else if (typeof content === "string") {

            html = content;
        }

        lessonTitle.textContent = heading;

        // Sanitize lesson HTML before displaying it.
        if (typeof DOMPurify === "undefined") {
            throw new Error("Security library could not load.");
        }

        const cleanHTML = DOMPurify.sanitize(html, {

            USE_PROFILES: {
                html: true
            },

            ADD_TAGS: [
                "iframe",
                "video",
                "source"
            ],

            ADD_ATTR: [
                "allow",
                "allowfullscreen",
                "frameborder",
                "scrolling",
                "controls",
                "preload",
                "playsinline",
                "target"
            ],

            FORBID_TAGS: [
                "script",
                "object",
                "embed",
                "form",
                "input"
            ],

            FORBID_ATTR: [
                "onerror",
                "onload",
                "onclick"
            ]
        });

        lessonDisplay.innerHTML = cleanHTML;

        // Responsive lesson images
        lessonDisplay.querySelectorAll("img").forEach(function(image) {

            image.style.maxWidth = "100%";
            image.style.height = "auto";
        });

        // Responsive lesson videos
        lessonDisplay.querySelectorAll("video").forEach(function(video) {

            video.style.width = "100%";
            video.style.maxWidth = "650px";
            video.controls = true;
        });

        // Responsive YouTube videos
        lessonDisplay.querySelectorAll("iframe").forEach(function(frame) {

            const videoURL = new URL(frame.src);

            if (
                videoURL.hostname !== "www.youtube.com" &&
                videoURL.hostname !== "youtube.com"
            ) {
                frame.remove();
                return;
            }

            frame.style.maxWidth = "100%";
            frame.allowFullscreen = true;
        });

        // Safe external links
        lessonDisplay.querySelectorAll("a").forEach(function(link) {

            link.target = "_blank";
            link.rel = "noopener noreferrer";
        });

    } catch (error) {

        console.error("Lesson loading error:", error);

        lessonTitle.textContent = "Unable to load lesson";

        lessonDisplay.textContent =
            "Something went wrong while loading this lesson.";

        const backLink = document.createElement("a");

        backLink.href = "topics.html";
        backLink.textContent = "Return to topics";

        lessonDisplay.appendChild(backLink);
    }
}


function showNotFound() {

    lessonTitle.textContent = "Topic not found";

    lessonDisplay.textContent =
        "This lesson is unavailable or has not been published.";

    const backLink = document.createElement("a");

    backLink.href = "topics.html";
    backLink.textContent = "Return to topics";

    lessonDisplay.appendChild(backLink);
}


displayLesson();
