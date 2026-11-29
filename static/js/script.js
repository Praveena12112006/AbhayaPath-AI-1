
// ==========================================
// ABHAYAPATH AI - MAIN JAVASCRIPT
// ==========================================


// ==========================================
// 1. GLOBAL VARIABLES
// ==========================================

let map = null;

let currentLatitude = null;
let currentLongitude = null;

let userMarker = null;
let accuracyCircle = null;

let nearbyMarkers = [];

let sosPreviousFocus = null;

const CONTACT_STORAGE_KEY = "abhayapath_emergency_contacts";
const SEARCH_RADIUS = 25000;


// ==========================================
// 2. SAFETY SCORE CALCULATOR
// ==========================================

function calculateScore() {

    const lighting = document.getElementById("lighting");
    const crowd = document.getElementById("crowd");
    const police = document.getElementById("police");
    const result = document.getElementById("result");

    if (!lighting || !crowd || !police || !result) return;

    const totalScore =
        Number(lighting.value) +
        Number(crowd.value) +
        Number(police.value);

    const percentage = Math.round((totalScore / 15) * 100);

    let message = "";

    if (percentage >= 80) {
        message = "Higher Indicative Score";
    } else if (percentage >= 50) {
        message = "Moderate Indicative Score";
    } else {
        message = "Lower Indicative Score";
    }

    result.textContent =
        `Your Score: ${percentage}% - ${message}`;
}


// ==========================================
// 3. SOS EMERGENCY MODAL
// ==========================================

function activateSOS() {

    const modal = document.getElementById("sos-modal");

    if (!modal) {
        console.error("SOS modal element was not found.");
        return;
    }

    const contactCount = document.getElementById("sos-contact-count");

    const contacts = getEmergencyContacts();

    if (contactCount) {

        if (contacts.length > 0) {
            contactCount.textContent =
                `${contacts.length} emergency contact(s) saved in this browser.`;
        } else {
            contactCount.textContent =
                "No emergency contacts have been saved yet.";
        }

    }

    sosPreviousFocus = document.activeElement;

    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");

    document.body.classList.add("sos-modal-open");

    const closeButton = modal.querySelector(".sos-modal-close");

    if (closeButton) {
        closeButton.focus();
    }

}


// ==========================================
// 4. CLOSE SOS MODAL
// ==========================================

function closeSOSModal() {

    const modal = document.getElementById("sos-modal");

    if (!modal) return;

    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");

    document.body.classList.remove("sos-modal-open");

    if (
        sosPreviousFocus &&
        typeof sosPreviousFocus.focus === "function"
    ) {
        sosPreviousFocus.focus();
    }

    sosPreviousFocus = null;

}


// ==========================================
// 5. INITIALIZE SOS MODAL EVENTS
// ==========================================

function initializeSOSModal() {

    const modal = document.getElementById("sos-modal");

    if (!modal) return;

    // Close when clicking the dark background
    modal.addEventListener("click", function (event) {

        if (event.target === modal) {
            closeSOSModal();
        }

    });

    // Close when pressing Escape
    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape" && !modal.hidden) {
            closeSOSModal();
        }

    });

}


// ==========================================
// 6. INITIALIZE LEAFLET MAP
// ==========================================

function initializeMap() {

    const mapElement = document.getElementById("map");

    if (!mapElement) return;

    if (typeof L === "undefined") {

        const status = document.getElementById("location-status");

        if (status) {
            status.textContent =
                "Map library could not be loaded. Check your internet connection.";
        }

        return;
    }

    if (map !== null) return;

    map = L.map("map").setView([20.5937, 78.9629], 5);

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution:
                '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
            maxZoom: 19
        }
    ).addTo(map);

}


// ==========================================
// 7. SHOW CURRENT LOCATION
// ==========================================

function showMyLocation() {

    const status = document.getElementById("location-status");

    if (!navigator.geolocation) {

        if (status) {
            status.textContent =
                "Geolocation is not supported by this browser.";
        }

        return;
    }

    if (!map) initializeMap();

    if (!map) return;

    if (status) {
        status.textContent =
            "Requesting your location permission...";
    }

    navigator.geolocation.getCurrentPosition(

        function (position) {

            currentLatitude = position.coords.latitude;
            currentLongitude = position.coords.longitude;

            const accuracy = position.coords.accuracy;

            const userLocation = [
                currentLatitude,
                currentLongitude
            ];

            map.setView(userLocation, 14);

            if (userMarker) {
                map.removeLayer(userMarker);
            }

            if (accuracyCircle) {
                map.removeLayer(accuracyCircle);
            }

            userMarker = L.marker(userLocation)
                .addTo(map)
                .bindPopup("<b>Your Current Location</b>")
                .openPopup();

            accuracyCircle = L.circle(userLocation, {
                radius: accuracy,
                color: "#0D9488",
                fillColor: "#5EEAD4",
                fillOpacity: 0.15
            }).addTo(map);

            if (status) {

                status.textContent =
                    "Your location detected successfully. Accuracy: approximately " +
                    Math.round(accuracy) +
                    " metres.";

            }

        },

        function (error) {

            let errorMessage =
                "Unable to detect your location.";

            switch (error.code) {

                case error.PERMISSION_DENIED:

                    errorMessage =
                        "Location permission was denied. Allow location access in your browser settings.";

                    break;

                case error.POSITION_UNAVAILABLE:

                    errorMessage =
                        "Your location is currently unavailable.";

                    break;

                case error.TIMEOUT:

                    errorMessage =
                        "Location request timed out. Please try again.";

                    break;

            }

            if (status) {
                status.textContent = errorMessage;
            }

        },

        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }

    );

}


// ==========================================
// 8. CALCULATE DISTANCE
// ==========================================

function calculateDistance(lat1, lon1, lat2, lon2) {

    const earthRadius = 6371;

    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) *
        Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
    );

    return earthRadius * c;

}


// ==========================================
// 9. OVERPASS API SERVERS
// ==========================================

const overpassServers = [

    "https://overpass-api.de/api/interpreter",

    "https://overpass.kumi.systems/api/interpreter",

    "https://overpass.private.coffee/api/interpreter"

];


// ==========================================
// 10. FETCH NEARBY PLACES
// ==========================================

async function fetchNearbyPlaces(query) {

    let lastError = null;

    for (const server of overpassServers) {

        const controller = new AbortController();

        const timeout = setTimeout(function () {
            controller.abort();
        }, 20000);

        try {

            const response = await fetch(server, {

                method: "POST",

                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },

                body: "data=" + encodeURIComponent(query),

                signal: controller.signal

            });

            if (!response.ok) {
                throw new Error("Server response: " + response.status);
            }

            const data = await response.json();

            return data.elements || [];

        } catch (error) {

            lastError = error;

            console.warn(
                "Overpass server failed:",
                server,
                error
            );

        } finally {

            clearTimeout(timeout);

        }

    }

    throw lastError ||
        new Error("All map servers are unavailable.");

}


// ==========================================
// 11. CLEAR OLD NEARBY MARKERS
// ==========================================

function clearNearbyMarkers() {

    if (!map) return;

    nearbyMarkers.forEach(function (marker) {
        map.removeLayer(marker);
    });

    nearbyMarkers = [];

}


// ==========================================
// 12. FIND NEARBY POLICE / HOSPITALS
// ==========================================

async function findNearbyPlaces(type) {

    const status = document.getElementById("nearby-status");

    const resultsContainer =
        document.getElementById("nearby-results");

    if (!status || !resultsContainer) return;

    if (!map) initializeMap();

    if (!map) {
        status.textContent = "Map is not available.";
        return;
    }

    if (
        currentLatitude === null ||
        currentLongitude === null
    ) {

        status.textContent =
            "Please click Show My Location first and allow location permission.";

        return;
    }

    if (type !== "police" && type !== "hospital") return;

    clearNearbyMarkers();

    resultsContainer.replaceChildren();

    status.textContent =
        "Searching nearby places... Please wait.";

    const placeName = type === "police"
        ? "Police Stations"
        : "Hospitals";

    const osmTag = type === "police"
        ? '["amenity"="police"]'
        : '["amenity"="hospital"]';

    const query = `
        [out:json][timeout:25];
        (
            node${osmTag}(around:${SEARCH_RADIUS},${currentLatitude},${currentLongitude});
            way${osmTag}(around:${SEARCH_RADIUS},${currentLatitude},${currentLongitude});
            relation${osmTag}(around:${SEARCH_RADIUS},${currentLatitude},${currentLongitude});
        );
        out center tags;
    `;

    try {

        const elements = await fetchNearbyPlaces(query);

        const places = [];

        elements.forEach(function (element) {

            let latitude = element.lat;
            let longitude = element.lon;

            if (element.center) {
                latitude = element.center.lat;
                longitude = element.center.lon;
            }

            if (
                typeof latitude !== "number" ||
                typeof longitude !== "number"
            ) {
                return;
            }

            const distance = calculateDistance(
                currentLatitude,
                currentLongitude,
                latitude,
                longitude
            );

            const tags = element.tags || {};

            const name =
                tags.name ||
                tags["name:en"] ||
                (type === "police"
                    ? "Police Station"
                    : "Hospital");

            const phone =
                tags.phone ||
                tags["contact:phone"] ||
                tags["phone:mobile"] ||
                "";

            places.push({

                id: element.id,
                name: name,
                latitude: latitude,
                longitude: longitude,
                distance: distance,
                phone: phone

            });

        });

        places.sort(function (a, b) {
            return a.distance - b.distance;
        });

        if (places.length === 0) {

            status.textContent =
                "No mapped " + placeName +
                " found within 25 km. OpenStreetMap information may be incomplete.";

            return;
        }

        status.textContent =
            places.length + " mapped " + placeName +
            " found within 25 km.";

        displayNearbyPlaces(places, type);

    } catch (error) {

        console.error("Nearby search error:", error);

        status.textContent =
            "Unable to load nearby places right now. Please check your internet connection and try again.";

    }

}


// ==========================================
// 13. DISPLAY NEARBY PLACES
// ==========================================

function displayNearbyPlaces(places, type) {

    const resultsContainer =
        document.getElementById("nearby-results");

    if (!resultsContainer) return;

    resultsContainer.replaceChildren();

    places.forEach(function (place, index) {

        const card = document.createElement("div");

        card.className = "nearby-card";

        const heading = document.createElement("h3");

        heading.textContent =
            (index + 1) + ". " + place.name;

        card.appendChild(heading);

        const distanceText = document.createElement("p");

        distanceText.textContent =
            "📍 Distance: " +
            place.distance.toFixed(2) +
            " km";

        card.appendChild(distanceText);

        const phoneText = document.createElement("p");

        if (place.phone) {

            phoneText.textContent =
                "📞 Contact: " + place.phone;

        } else {

            phoneText.textContent =
                "📞 Contact number: Not available in map data.";

        }

        card.appendChild(phoneText);

        if (place.phone) {

            const callLink = document.createElement("a");

            callLink.href = "tel:" + place.phone;

            callLink.textContent = "Call";

            callLink.className = "primary-btn";

            card.appendChild(callLink);

        } else {

            const searchLink = document.createElement("a");

            searchLink.href =
                "https://www.google.com/search?q=" +
                encodeURIComponent(place.name + " phone number");

            searchLink.textContent =
                "Search Contact Details";

            searchLink.target = "_blank";

            searchLink.rel = "noopener noreferrer";

            searchLink.className = "primary-btn";

            card.appendChild(searchLink);

        }

        const directionLink = document.createElement("a");

        directionLink.href =
            "https://www.google.com/maps/dir/?api=1&destination=" +
            place.latitude + "," + place.longitude;

        directionLink.textContent = "Get Directions";

        directionLink.target = "_blank";

        directionLink.rel = "noopener noreferrer";

        directionLink.className = "primary-btn";

        card.appendChild(directionLink);

        const viewButton = document.createElement("button");

        viewButton.type = "button";

        viewButton.textContent = "View on Map";

        viewButton.className = "map-btn";

        viewButton.addEventListener("click", function () {

            map.setView(
                [place.latitude, place.longitude],
                16
            );

            const matchingMarker = nearbyMarkers.find(
                function (marker) {
                    return marker.placeId === place.id;
                }
            );

            if (matchingMarker) {
                matchingMarker.openPopup();
            }

        });

        card.appendChild(viewButton);

        resultsContainer.appendChild(card);

        const markerIcon =
            type === "police" ? "🚔" : "🏥";

        const marker = L.marker([

            place.latitude,
            place.longitude

        ]).addTo(map);

        marker.bindPopup(
            "<b>" + markerIcon + " " +
            escapeHTML(place.name) +
            "</b><br>Distance: " +
            place.distance.toFixed(2) +
            " km"
        );

        marker.placeId = place.id;

        nearbyMarkers.push(marker);

    });

}


// ==========================================
// 14. SAFE HTML TEXT ESCAPING
// ==========================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function (character) {

        const replacements = {

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        };

        return replacements[character];

    });

}


// ==========================================
// 15. GET SAVED EMERGENCY CONTACTS
// ==========================================

function getEmergencyContacts() {

    try {

        const savedContacts = localStorage.getItem(
            CONTACT_STORAGE_KEY
        );

        if (!savedContacts) return [];

        const contacts = JSON.parse(savedContacts);

        return Array.isArray(contacts) ? contacts : [];

    } catch (error) {

        console.error("Contact storage error:", error);

        return [];

    }

}


// ==========================================
// 16. SAVE EMERGENCY CONTACTS
// ==========================================

function saveEmergencyContacts(contacts) {

    try {

        localStorage.setItem(
            CONTACT_STORAGE_KEY,
            JSON.stringify(contacts)
        );

        return true;

    } catch (error) {

        console.error("Unable to save contacts:", error);

        return false;

    }

}


// ==========================================
// 17. ADD EMERGENCY CONTACT
// ==========================================

function addEmergencyContact(event) {

    event.preventDefault();

    const nameInput =
        document.getElementById("contact-name");

    const phoneInput =
        document.getElementById("contact-phone");

    const relationInput =
        document.getElementById("contact-relation");

    const status =
        document.getElementById("contact-status");

    if (
        !nameInput ||
        !phoneInput ||
        !relationInput ||
        !status
    ) return;

    const name = nameInput.value.trim();

    const phone = phoneInput.value.trim();

    const relation = relationInput.value;

    const normalizedPhone = phone.replace(/[\s()-]/g, "");

    if (!name) {

        status.textContent =
            "Please enter a contact name.";

        return;

    }

    if (!/^\+?[0-9]{7,15}$/.test(normalizedPhone)) {

        status.textContent =
            "Please enter a valid phone number containing 7 to 15 digits.";

        return;

    }

    if (!relation) {

        status.textContent =
            "Please select a relationship.";

        return;

    }

    const contacts = getEmergencyContacts();

    const contact = {

        id: (
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
        )
            ? crypto.randomUUID()
            : String(Date.now()),

        name: name,
        phone: phone,
        relation: relation

    };

    contacts.push(contact);

    if (!saveEmergencyContacts(contacts)) {

        status.textContent =
            "Unable to save contact. Check your browser storage settings.";

        return;

    }

    status.textContent =
        "Emergency contact added successfully!";

    document.getElementById("contact-form").reset();

    renderEmergencyContacts();

}


// ==========================================
// 18. DISPLAY EMERGENCY CONTACTS
// ==========================================

function renderEmergencyContacts() {

    const contactList =
        document.getElementById("contact-list");

    if (!contactList) return;

    contactList.replaceChildren();

    const contacts = getEmergencyContacts();

    if (contacts.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.textContent =
            "No emergency contacts added yet.";

        contactList.appendChild(emptyMessage);

        return;

    }

    contacts.forEach(function (contact) {

        const card = document.createElement("div");

        card.className = "contact-card";

        const heading = document.createElement("h3");

        heading.textContent =
            contact.name || "Emergency Contact";

        card.appendChild(heading);

        const phoneText = document.createElement("p");

        phoneText.textContent =
            "📞 " + (contact.phone || "");

        card.appendChild(phoneText);

        const relationText = document.createElement("p");

        relationText.textContent =
            "Relationship: " +
            (contact.relation || "Other");

        card.appendChild(relationText);

        const callLink = document.createElement("a");

        callLink.href =
            "tel:" +
            String(contact.phone || "").replace(/[^0-9+]/g, "");

        callLink.textContent = "Call Contact";

        callLink.className = "primary-btn";

        card.appendChild(callLink);

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.textContent = "Delete";

        deleteButton.className = "delete-btn";

        deleteButton.dataset.contactId =
            String(contact.id);

        card.appendChild(deleteButton);

        contactList.appendChild(card);

    });

}


// ==========================================
// 19. DELETE EMERGENCY CONTACT
// ==========================================

function deleteEmergencyContact(contactId) {

    const status =
        document.getElementById("contact-status");

    const contacts = getEmergencyContacts();

    const updatedContacts = contacts.filter(
        function (contact) {

            return String(contact.id) !== String(contactId);

        }
    );

    if (updatedContacts.length === contacts.length) {

        if (status) {

            status.textContent =
                "Contact could not be found.";

        }

        return;

    }

    if (!saveEmergencyContacts(updatedContacts)) {

        if (status) {

            status.textContent =
                "Unable to delete contact.";

        }

        return;

    }

    renderEmergencyContacts();

    if (status) {

        status.textContent =
            "Contact deleted successfully.";

    }

}


// ==========================================
// 20. INITIALIZE CONTACT FORM EVENTS
// ==========================================

function initializeContacts() {

    const contactForm =
        document.getElementById("contact-form");

    const contactList =
        document.getElementById("contact-list");

    if (contactForm) {

        contactForm.addEventListener(
            "submit",
            addEmergencyContact
        );

    }

    if (contactList) {

        contactList.addEventListener(
            "click",
            function (event) {

                const target = event.target;

                if (!(target instanceof Element)) return;

                const deleteButton =
                    target.closest(".delete-btn");

                if (!deleteButton) return;

                const contactId =
                    deleteButton.dataset.contactId;

                if (contactId !== undefined) {

                    deleteEmergencyContact(contactId);

                }

            }
        );

    }

    renderEmergencyContacts();

}


// ==========================================
// 21. INITIALIZE WEBSITE
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    initializeMap();

    initializeContacts();

    initializeSOSModal();

    console.log(
        "AbhayaPath AI initialized successfully."
    );

});
