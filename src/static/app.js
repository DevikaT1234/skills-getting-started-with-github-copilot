document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const activityViews = new Map();

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activityViews.clear();

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p class="activity-availability"><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";

        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = "Participants";
        participantsSection.appendChild(participantsHeading);

        const participantsContent = document.createElement("div");
        participantsSection.appendChild(participantsContent);

        function renderParticipants() {
          participantsContent.replaceChildren();

          if (details.participants.length > 0) {
            const participantsList = document.createElement("ul");
            participantsList.className = "participants-list";

            details.participants.forEach((email) => {
              const participant = document.createElement("li");

              const participantEmail = document.createElement("span");
              participantEmail.className = "participant-email";
              participantEmail.textContent = email;
              participant.appendChild(participantEmail);

              const removeButton = document.createElement("button");
              removeButton.type = "button";
              removeButton.className = "participant-remove-button";
              removeButton.setAttribute("aria-label", `Unregister ${email} from ${name}`);
              removeButton.title = `Unregister ${email}`;

              const removeIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
              removeIcon.setAttribute("viewBox", "0 0 24 24");
              removeIcon.setAttribute("aria-hidden", "true");
              removeIcon.setAttribute("focusable", "false");
              const removeIconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
              removeIconPath.setAttribute(
                "d",
                "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6m5 5v5m4-5v5"
              );
              removeIcon.appendChild(removeIconPath);
              removeButton.appendChild(removeIcon);

              removeButton.addEventListener("click", async () => {
                participantsContent.querySelectorAll(".participant-remove-button").forEach(
                  (button) => {
                    button.disabled = true;
                  }
                );

                try {
                  const response = await fetch(
                    `/activities/${encodeURIComponent(name)}/signup?email=${encodeURIComponent(email)}`,
                    { method: "DELETE" }
                  );
                  const result = await response.json();

                  if (!response.ok) {
                    throw new Error(result.detail || "Failed to unregister participant");
                  }

                  details.participants = details.participants.filter(
                    (participantEmail) => participantEmail !== email
                  );
                  activityCard.querySelector(".activity-availability").innerHTML =
                    `<strong>Availability:</strong> ${details.max_participants - details.participants.length} spots left`;
                  renderParticipants();
                } catch (error) {
                  participantsContent.querySelectorAll(".participant-remove-button").forEach(
                    (button) => {
                      button.disabled = false;
                    }
                  );
                  messageDiv.textContent = error.message || "Failed to unregister participant";
                  messageDiv.className = "error";
                  messageDiv.classList.remove("hidden");
                  console.error("Error unregistering participant:", error);
                }
              });

              participant.appendChild(removeButton);
              participantsList.appendChild(participant);
            });

            participantsContent.appendChild(participantsList);
          } else {
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "participants-empty";
            emptyMessage.textContent = "No participants yet";
            participantsContent.appendChild(emptyMessage);
          }
        }

        renderParticipants();
        activityViews.set(name, { details, activityCard, renderParticipants });
        activityCard.appendChild(participantsSection);
        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        const activityView = activityViews.get(activity);
        if (activityView) {
          activityView.details.participants.push(email);
          activityView.activityCard.querySelector(".activity-availability").innerHTML =
            `<strong>Availability:</strong> ${activityView.details.max_participants - activityView.details.participants.length} spots left`;
          activityView.renderParticipants();
        }

        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
