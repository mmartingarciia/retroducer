#include "HomeNetwork.h"

#include <Preferences.h>
#include <WiFi.h>

namespace {
constexpr uint32_t CONNECT_TIMEOUT_MS = 15000;
constexpr char STORAGE[] = "wifi";

WifiCredentials readSaved() {
    Preferences storage;
    if (!storage.begin(STORAGE, true)) return {};  // nothing saved yet
    return {storage.getString("network", "").c_str(), storage.getString("password", "").c_str()};
}

void save(const WifiCredentials& credentials) {
    Preferences storage;
    storage.begin(STORAGE, false);
    storage.putString("network", credentials.network.c_str());
    storage.putString("password", credentials.password.c_str());
}

std::string randomDigits(size_t count) {
    std::string digits;
    while (digits.size() < count) digits += static_cast<char>('0' + esp_random() % 10);
    return digits;
}
}  // namespace

void HomeNetwork::start(bool change) {
    if (current != State::Off) return;
    WiFi.persistent(false);  // it is saved here, and only once it is known to work
    credentials = readSaved();
    isSaved = !credentials.network.empty();
    if (isSaved && !change) connect();
    else openSetup("");
}

void HomeNetwork::stop() {
    if (current == State::Setup) portal.end();
    WiFi.disconnect(true);
    WiFi.mode(WIFI_OFF);
    current = State::Off;
}

void HomeNetwork::update() {
    switch (current) {
        case State::Off:
            break;
        case State::Connecting:
            if (WiFi.status() == WL_CONNECTED) {
                if (!isSaved) save(credentials);
                isSaved = true;
                current = State::Connected;
            } else if (millis() - connectingSince >= CONNECT_TIMEOUT_MS) {
                WiFi.disconnect(true);
                openSetup("No me pude conectar a " + credentials.network +
                          ". Fijate la contraseña y que el router esté cerca.");
            }
            break;
        case State::Setup:
            if (portal.update(credentials)) {
                portal.end();
                isSaved = false;
                connect();
            }
            break;
        case State::Connected:
            // The chip tries again by itself: this gives it the same time as the first connection
            if (WiFi.status() != WL_CONNECTED) {
                current = State::Connecting;
                connectingSince = millis();
            }
            break;
    }
}

void HomeNetwork::connect() {
    WiFi.mode(WIFI_STA);
    WiFi.setSleep(false);  // receives several times faster
    WiFi.begin(credentials.network.c_str(), credentials.password.c_str());
    connectingSince = millis();
    current = State::Connecting;
}

void HomeNetwork::openSetup(const std::string& error) {
    // New every time, because it is only useful while it is on the screen
    ownPassword = randomDigits(8);
    portal.begin(ownName, ownPassword, error);
    current = State::Setup;
}
