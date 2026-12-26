#include "App.h"

#include <Arduino.h>

#include "DeviceId.h"
#include "SdCard.h"

namespace {
// 32 KB, almost 0.2 seconds: what the card can take to answer without being heard
constexpr size_t BUFFER_FRAMES = 8192;
constexpr uint32_t SOUND_STACK = 8192;
constexpr UBaseType_t SOUND_PRIORITY = 3;  // above the main loop
constexpr BaseType_t SOUND_CORE = 1;       // Bluetooth uses the other one
constexpr uint32_t SOUND_WAIT_MS = 10;
constexpr uint32_t CLOSE_SOUND_MS = 1000;  // lets the headphones finish what they already received

uint32_t randomBelow(uint32_t n) { return esp_random() % n; }
}  // namespace

App* App::instance = nullptr;

App::App()
    : library(SdCard::ROOT),
      player(library, BUFFER_FRAMES, randomBelow),
      headphones(render),
      savedVolume(player.volume()),
      api(library, deviceId(), SdCard::space),
      server(api),
      network(deviceId()) {
    instance = this;
}

void App::begin() {
    encoder.begin();
    savedVolume.begin();
    if (!SdCard::begin()) Serial.println("No SD card");
    library.load();
    xTaskCreatePinnedToCore(soundTask, "sound", SOUND_STACK, this, SOUND_PRIORITY, nullptr, SOUND_CORE);
    startBluetooth();
}

void App::update() {
    readControls();
    headphones.update();
    joinSoundAndHeadphones();
    updateNetwork();
    savedVolume.update();
}

void App::toggleReceiving() {
    if (isReceiving()) {
        server.end();
        network.stop();
        player.reopenCard();
        startBluetooth();
    } else {
        player.closeCard();
        headphones.end();
        network.start();
    }
}

void App::startBluetooth() {
    if (!headphones.begin()) Serial.println("Bluetooth did not start");
    headphones.connectLast();
}

void App::readControls() {
    const int turn = encoder.readTurn();
    const Gesture gesture = encoder.readGesture();
    const Headphones::Button button = headphones.readButton();
    if (gesture == Gesture::Hold) return toggleReceiving();
    if (isReceiving()) return;

    if (turn) player.volume().change(turn);
    if (gesture == Gesture::Click) player.toggle();
    if (gesture == Gesture::DoubleClick || button == Headphones::Button::Next) player.next();
    if (gesture == Gesture::TripleClick || button == Headphones::Button::Previous) player.previous();
    if (button == Headphones::Button::Play) player.play();
    if (button == Headphones::Button::Pause) player.pause();
}

void App::joinSoundAndHeadphones() {
    const Headphones::State state = headphones.state();
    player.setOutputReady(state == Headphones::State::Connected);

    if (player.state() == Player::State::Playing) {
        playedAt = millis();
        headphones.setPlaying(true);
    } else if (millis() - playedAt >= CLOSE_SOUND_MS) {
        headphones.setPlaying(false);
    }

    // Play without headphones: looks for the last ones once, and if they do not appear it stays paused
    if (player.state() != Player::State::Waiting) {
        hasLookedForHeadphones = false;
    } else if (state != Headphones::State::Connecting && state != Headphones::State::Connected) {
        if (hasLookedForHeadphones || !headphones.connectLast()) {
            player.pause();
            Serial.println("No headphones");
        }
        hasLookedForHeadphones = true;
    }
}

void App::updateNetwork() {
    network.update();
    if (network.state() == HomeNetwork::State::Connected) server.begin();
    else server.end();
}

void App::render(AudioFrame* target, size_t count) { instance->player.render(target, count); }

void App::soundTask(void* app) {
    Player& player = static_cast<App*>(app)->player;
    for (;;) {
        if (!player.fill()) delay(SOUND_WAIT_MS);
    }
}
