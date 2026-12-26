#pragma once

#include <DeviceApi.h>
#include <Library.h>
#include <Menu.h>
#include <Player.h>
#include <Screens.h>

#include "DeviceServer.h"
#include "Display.h"
#include "Encoder.h"
#include "Headphones.h"
#include "HomeNetwork.h"
#include "Power.h"
#include "SavedPlace.h"
#include "SavedVolume.h"

/** Joins the parts: decides what each gesture does and that WiFi and music are never on at once. */
class App {
public:
    App();

    /** `isPressed`: the wheel is still held from turning the device on. */
    void begin(bool isPressed);
    void update();

private:
    static void render(AudioFrame* target, size_t count);
    static void soundTask(void* app);

    // What the user does
    void readControls();
    void useWheel(int turn, Gesture gesture);
    void run(Menu::Action action);
    void play(Menu::Action action);

    // Sound
    void startBluetooth();
    void joinSoundAndHeadphones();
    void connectTo(const Headphones::Device& device);
    void watchHeadphones();

    // Receiving music
    void startReceiving();
    void stopReceiving();
    void updateNetwork();

    // Power
    void updatePower();
    [[noreturn]] void turnOff(const std::string& message);

    // Screen
    void updateScreen();
    void notify(const std::string& text);
    View view();
    void showReceiving(View& view);
    Menu::HeadphoneList headphoneList() const;

    static App* instance;

    Library library;
    Player player;
    Headphones headphones;
    Encoder encoder;
    SavedVolume savedVolume;
    SavedPlace savedPlace;
    Power power;
    DeviceApi api;
    DeviceServer server;
    HomeNetwork network;
    Menu menu;
    PlayingScreen playing;
    Display display;

    bool hasCard = false;
    uint32_t playedAt = 0;

    std::vector<Headphones::Device> offered;  // the headphones as they were listed when the user chose
    Headphones::State lastHeadphones = Headphones::State::Off;
    bool isAwaitingHeadphones = false;  // the user asked for them, so it has to tell how it went

    // Turning WiFi or Bluetooth on or off stops everything for a while: first the screen has to say so
    Menu::Action pending = Menu::Action::None;
    HomeNetwork::State lastNetwork = HomeNetwork::State::Off;
    DeviceApi::News news;
    uint32_t newsAt = 0;

    uint32_t usedAt = 0;  // the last time there was a reason to stay on
    bool hasWarnedBattery = false;

    uint32_t viewedAt = 0;
    std::string notice;
    uint32_t noticeAt = 0;
};
