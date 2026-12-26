#include "SerialMenu.h"

#include <Arduino.h>
#include <WiFi.h>

namespace {
constexpr uint32_t SHOW_EVERY_MS = 100;
}

void SerialMenu::begin() {
    showAlbums();
    Serial.println("a: albums   p 3: play album 3   r: all mixed   b: look for headphones   c 1: connect to the first   m: memory");
}

void SerialMenu::update() {
    while (Serial.available()) {
        const char c = Serial.read();
        if (c != '\n' && c != '\r') {
            line += c;
        } else if (line.length()) {
            run(line[0], line.substring(1).toInt());
            line = "";
        }
    }
    if (millis() - shownAt < SHOW_EVERY_MS) return;
    shownAt = millis();
    showChanges();
}

void SerialMenu::run(char command, int number) {
    if (command == 'a') return showAlbums();
    if (command == 'm') {
        Serial.printf("Free: %lu, biggest piece: %lu, lowest so far: %lu\n", ESP.getFreeHeap(), ESP.getMaxAllocHeap(),
                      ESP.getMinFreeHeap());
        return;
    }
    if (app.isReceiving()) {
        Serial.println("Receiving music: hold the wheel to go back");
        return;
    }
    const auto& albums = app.music().albums();
    const auto found = app.bluetooth().found();
    if (command == 'p' && number >= 1 && number <= static_cast<int>(albums.size())) {
        app.sound().playAlbum(albums[number - 1]);
    } else if (command == 'r') {
        app.sound().playEverything();
    } else if (command == 'b') {
        shownFound = 0;
        app.bluetooth().search();
    } else if (command == 'c' && number >= 1 && number <= static_cast<int>(found.size())) {
        app.bluetooth().connect(found[number - 1]);
    } else {
        Serial.println("?");
    }
}

void SerialMenu::showAlbums() {
    int number = 1;
    for (const Album& album : app.music().albums()) {
        Serial.printf("%d. %s - %s (%u)\n", number++, album.artist.c_str(), album.title.c_str(), album.trackCount);
    }
}

void SerialMenu::showFound() {
    const auto found = app.bluetooth().found();
    for (; shownFound < found.size(); shownFound++) {
        Serial.printf("Found %u. %s\n", shownFound + 1, found[shownFound].name.c_str());
    }
}

void SerialMenu::showChanges() {
    static const char* const PLAYER[] = {"Stopped", "Paused", "Waiting for headphones", "Playing"};
    static const char* const HEADPHONES[] = {"off", "not connected", "looking for new ones", "connecting", "connected"};

    showFound();
    Player& player = app.sound();
    const Player::State playing = player.state();
    const Track track = player.track();
    if (playing != shownPlayer || track.path != shownTrack) {
        shownPlayer = playing;
        shownTrack = track.path;
        Serial.printf("%s: %s - %s (%lu s)\n", PLAYER[static_cast<int>(playing)], track.artist.c_str(), track.title.c_str(),
                      static_cast<unsigned long>(player.second()));
    }
    if (player.volume().get() != shownVolume) {
        shownVolume = player.volume().get();
        Serial.printf("Volume %d\n", shownVolume);
    }
    const Headphones::State headphones = app.bluetooth().state();
    if (headphones != shownHeadphones) {
        shownHeadphones = headphones;
        Serial.printf("Headphones %s: %s\n", HEADPHONES[static_cast<int>(headphones)], app.bluetooth().device().name.c_str());
    }
    const HomeNetwork& network = app.wifi();
    if (network.state() == shownNetwork) return;
    shownNetwork = network.state();
    switch (shownNetwork) {
        case HomeNetwork::State::Off: Serial.println("WiFi off"); break;
        case HomeNetwork::State::Connecting: Serial.println("WiFi connecting"); break;
        case HomeNetwork::State::Setup:
            Serial.printf("Join %s, password %s\n", network.setupName().c_str(), network.setupPassword().c_str());
            break;
        case HomeNetwork::State::Connected:
            Serial.printf("Ready at http://%s\n", WiFi.localIP().toString().c_str());
            break;
    }
}
