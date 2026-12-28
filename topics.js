
// BASIC MATHS - PUBLIC TOPICS PAGE + SMART SEARCH

const topicsGrid = document.getElementById("topics-grid");
const searchInput = document.getElementById("topics-search");
const searchMessage = document.getElementById("search-message");

let allTopics = [];

// Calculate spelling difference between two words
function editDistance(a, b) {

    const matrix = [];

    for (let i = 0; i <= a.length; i++) {
        matrix[i] = [i];
    }

    for (let j = 0; j <= b.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= a.length; i++) {

        for (let j = 1; j <= b.length; j++) {

            const cost = a[i - 1] === b[j - 1] ? 0 : 1;

            matrix[i][j] = Math.min(
                matrix[i - 1][j] + 1,
                matrix[i][j - 1] + 1,
                matrix[i - 1][j - 1] + cost
            );
        }
    }

    return matrix[a.length][b.length];
}


// Check whether a word is close to another word
function wordsMatch(searchWord, topicWord) {

    if (topicWord.includes(searchWord) ||
        searchWord.includes(topicWord)) {
        return true;
    }

    const difference = editDistance(searchWord, topicWord);

    let allowedMistakes = 1;

    if (searchWord.length >= 7) {
        allowedMistakes = 2;
    }

    return difference <= allowedMistakes;
}


// Smart topic matching
function topicMatches(title, query) {

    const cleanTitle = title.toLowerCase().trim();
    const cleanQuery = query.toLowerCase().trim();

    if (cleanTitle.includes(cleanQuery)) {
        return true;
    }

    const searchWords = cleanQuery.split(/\s+/);
    const topicWords = cleanTitle.split(/\s+/);

    return searchWords.every(function(searchWord) {

        return topicWords.some(function(topicWord) {

            return wordsMatch(searchWord, topicWord);

        });

    });
}


// Create a topic card
function createTopicCard(topic) {

    const card = document.createElement("a");

    card.className = "topic-card";
    card.href = "lesson.html?id=" + encodeURIComponent(topic.id);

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

    return card;
}


// Display matching topics
function renderTopics(topics) {

    topicsGrid.innerHTML = "";

    if (topics.length === 0) {

        topicsGrid.innerHTML = `
            <p class="empty-message">
                No matching topics found. Try another spelling or keyword.
            </p>
        `;

        return;
    }

    topics.forEach(function(topic) {

        topicsGrid.appendChild(createTopicCard(topic));

    });
}


// Search topics while typing
function searchTopics() {

    const query = searchInput.value.trim();

    if (query === "") {

        searchMessage.textContent = "";

        renderTopics(allTopics);

        return;
    }

    const matchingTopics = allTopics.filter(function(topic) {

        return topicMatches(topic.title, query);

    });

    searchMessage.textContent =
        matchingTopics.length + " topic(s) found";

    renderTopics(matchingTopics);
}


// Load published topics from Supabase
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

        allTopics = topics || [];

        if (allTopics.length === 0) {

            topicsGrid.innerHTML = `
                <p class="empty-message">
                    No topics have been published yet.
                    Please check back later.
                </p>
            `;

            return;
        }

        renderTopics(allTopics);

    } catch (error) {

        console.error("Could not load topics:", error);

        topicsGrid.innerHTML = `
            <p class="empty-message">
                Unable to load topics. Please try again later.
            </p>
        `;
    }
}


// Listen for typing
if (searchInput) {
    searchInput.addEventListener("input", searchTopics);
}

displayTopics();
