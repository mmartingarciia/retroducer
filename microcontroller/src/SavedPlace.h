#pragma once

#include <Player.h>

#include <cstdint>
#include <string>

/** Remembers what was playing when the device is off. */
class SavedPlace {
public:
    explicit SavedPlace(Player& player) : player(player) {}

    static Bookmark read();

    /** Call on every loop. Saves when it pauses, and now and then in case the battery runs out. */
    void update();
    void save();

private:
    Player& player;
    std::string saved;
    bool wasPlaying = false;
    uint32_t savedAt = 0;
};
