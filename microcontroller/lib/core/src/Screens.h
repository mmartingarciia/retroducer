#pragma once

#include <string>

#include "Library.h"
#include "Player.h"
#include "View.h"

/** What is playing, or the volume for a moment after changing it. */
class PlayingScreen {
public:
    PlayingScreen(Player& player, const Library& library) : player(player), library(library) {}

    void showVolume(uint32_t nowMs);
    void show(View& view, uint32_t nowMs);

private:
    static constexpr uint32_t VOLUME_MS = 1500;

    Player& player;
    const Library& library;
    uint32_t volumeAt = 0;
    bool isVolumeShown = false;
    std::string path;  // of the track that `album` belongs to
    std::string album;
};

/** How receiving music is going. */
struct ReceivingScreen {
    enum class Phase { Changing, Connecting, Setup, Ready };
    Phase phase = Phase::Changing;
    std::string network;
    std::string password;
    bool isReceiving = false;
    std::string lastAlbum;

    void show(View& view) const;
};
