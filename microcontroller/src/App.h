#pragma once

#include <DeviceApi.h>
#include <Library.h>
#include <Player.h>

#include "DeviceServer.h"
#include "Encoder.h"
#include "Headphones.h"
#include "HomeNetwork.h"
#include "SavedVolume.h"

/** Joins the parts: decides what each gesture does and that WiFi and music are never on at once. */
class App {
public:
    App();

    void begin();
    void update();

    const Library& music() const { return library; }
    Player& sound() { return player; }
    Headphones& bluetooth() { return headphones; }
    const HomeNetwork& wifi() const { return network; }

    bool isReceiving() const { return network.state() != HomeNetwork::State::Off; }
    void toggleReceiving();

private:
    static void render(AudioFrame* target, size_t count);
    static void soundTask(void* app);

    void startBluetooth();
    void readControls();
    void joinSoundAndHeadphones();
    void updateNetwork();

    static App* instance;

    Library library;
    Player player;
    Headphones headphones;
    Encoder encoder;
    SavedVolume savedVolume;
    DeviceApi api;
    DeviceServer server;
    HomeNetwork network;

    uint32_t playedAt = 0;
    bool hasLookedForHeadphones = false;
};
