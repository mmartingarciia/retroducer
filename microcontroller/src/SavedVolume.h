#pragma once

#include <Volume.h>

#include <cstdint>

/** Remembers the volume when the device is off. */
class SavedVolume {
public:
    explicit SavedVolume(Volume& volume) : volume(volume) {}

    void begin();
    /** Call on every loop. Waits until the wheel is still, since the memory wears out with each write. */
    void update();
    void save();

private:
    Volume& volume;
    int saved = 0;
    int seen = 0;
    uint32_t seenAt = 0;
};
