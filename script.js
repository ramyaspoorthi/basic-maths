
// BASIC MATHS - HOMEPAGE

async function displayAnnouncements() {
    const announcementList =
        document.getElementById("announcement-list");

    if (!announcementList) return;

    announcementList.innerHTML =
        "<p>Loading announcements...</p>";

    try {
        const { data, error } = await supabaseClient
            .from("announcements")
            .select("id, title, link, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        announcementList.innerHTML = "";

        if (!data || data.length === 0) {
            announcementList.innerHTML =
                '<p class="empty-message">No announcements available yet.</p>';
            return;
        }

        data.forEach(function(announcement) {
            const item = document.createElement("div");
            item.className = "announcement-item";

            const link = document.createElement("a");
            link.textContent = announcement.title;
            link.href = announcement.link;
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            item.appendChild(link);
            announcementList.appendChild(item);
        });

    } catch (error) {
        console.error("Announcement loading error:", error);

        announcementList.innerHTML =
            '<p class="empty-message">Unable to load announcements. Please try again later.</p>';
    }
}

displayAnnouncements();
