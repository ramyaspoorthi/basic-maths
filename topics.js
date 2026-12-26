
// BASIC MATHS - PUBLIC TOPICS PAGE

const topicsGrid = document.getElementById("topics-grid");

async function displayTopics() {

    topicsGrid.innerHTML = `
        <p class="empty-message">Loading topics...</p>
    `;

    try {

        const { data: topics, error } = await supabaseClient
            .from("topics")
            .select("id, title, cover_image, status")
            .eq("status", "published")
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        topicsGrid.innerHTML = "";

        if (!topics || topics.length === 0) {
            topicsGrid.innerHTML = `
                <p class="empty-message">
                    No topics have been published yet.
                    Please check back later.
                </p>
            `;
            return;
        }

        topics.forEach(function(topic) {

            const card = document.createElement("a");

            card.className = "topic-card";
            card.href =
                "lesson.html?id=" + encodeURIComponent(topic.id);

            if (topic.cover_image) {

                const image = document.createElement("img");

                image.src = topic.cover_image;
                image.alt = topic.title;
                image.className = "topic-cover";

                card.appendChild(image);

            } else {

                const placeholder = document.createElement("div");

                placeholder.className = "topic-placeholder";
                placeholder.textContent = "∑";

                card.appendChild(placeholder);
            }

            const title = document.createElement("h3");

            title.textContent = topic.title;

            card.appendChild(title);
            topicsGrid.appendChild(card);

        });

    } catch (error) {

        console.error("Could not load topics:", error);

        topicsGrid.innerHTML = `
            <p class="empty-message">
                Unable to load topics. Please try again later.
            </p>
        `;
    }
}

displayTopics();
