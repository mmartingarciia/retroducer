#pragma once

#include "App.h"

/** Stands in for the screen and the menu until they exist: shows and receives everything over the serial port. */
class SerialMenu {
public:
    explicit SerialMenu(App& app) : app(app) {}

    void begin();
    void update();

private:
    void run(char command, int number);
    void showAlbums();
    void showFound();
    void showChanges();

    App& app;
    String line;
    uint32_t shownAt = 0;
    size_t shownFound = 0;
    std::string shownTrack;
    int shownVolume = -1;
    Player::State shownPlayer = Player::State::Stopped;
    Headphones::State shownHeadphones = Headphones::State::Off;
    HomeNetwork::State shownNetwork = HomeNetwork::State::Off;
};
